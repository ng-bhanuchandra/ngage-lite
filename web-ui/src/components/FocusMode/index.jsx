
import { useCallback, useState, useContext, useRef, useEffect } from "react";
import TitleBar from "../../components/TitleBar";
import { RightSidebar } from "../../components/RightSidebar";
import LiveControls from "../../components/FocusMode/LiveControls";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { DialogContext } from "../../providers/ModalContext";
import CameraMicAccessError from "../CameraMicAccessError";
import { BroadcastContext } from "../../providers/BroadcastContext";
import { BroadcastLayoutContext } from "../../providers/BroadcastLayoutContext";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import VideoPlayer from "../Player";
import { useToast } from "@/components/ui/use-toast";
import StreamPreview from "../StreamPreview";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { Button } from "@/componentsv2/ui/button";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionDetails } from "../../api/session";

export default function FocusMode() {
    const { toast } = useToast();
    const [sessionInfo, setSessionInfo] = useState(null);
    const [isInitializeComplete, setIsInitializeComplete] = useState(false);
    const [recordingEnabled, setRecordingEnabled] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [activeTitleTab, setActiveTitleTab] = useState('stream');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isCopied, setIsCopied] = useState(false);
    const [activeTab, setActiveTab] = useState("participants");
    const [chatPanelOpen, setChatPanelOpen] = useState(false);
    const [chatRoom, setChatRoom] = useState([]);
    const [isModerator, setIsModerator] = useState(false);
    const [chatSessionDetails, setChatSessionDetails] = useState(null);
    const [leavingStage, setLeavingStage] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [preFullscreenState, setPreFullscreenState] = useState({
        sidebarOpen: true,
        titleTab: 'stream'
    });

    const previewRef = useRef(undefined);
    const sdkIsStarting = useRef(false);
    const broadcastStarted = useRef(false);

    const studentPlayerRef = useRef(null);

    const navigate = useNavigate();
    const params = useParams();


    const { openDialog, closeDialog } = useContext(DialogContext);
    const { showFullScreenCam, refreshCurrentScene } = useContext(BroadcastLayoutContext);
    const {
        isLive,
        isSupported,
        broadcastClientRef,
        createBroadcastClient,
        destroyBroadcastClient,
        broadcastClientMounted,
        connectionState,
        startStream,
        stopStream,
    } = useContext(BroadcastContext);
    const {
        configRef,
        micMuted,
        setMicMuted,
        cameraActive,
        setCameraActive,
        sessionId,
        role,
        isStageOwner,
        stageInfo,
        setSessionId,
        streamKey,
        ingestEndpoint,
        setStreamKey,
        setIngestEndpoint
    } = useContext(UserSettingsContext);
    const {
        setInitialDevices,
        cleanUpDevices,
        refreshSceneRef,
        localAudioDeviceError,
        localVideoDeviceError,
        localAudioStreamRef,
        localVideoStreamRef,
        localAudioDeviceId,
        localVideoDeviceId
    } = useContext(LocalMediaContext);

    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            // Entering fullscreen - save current state
            setPreFullscreenState({
                sidebarOpen: isSidebarOpen,
                titleTab: activeTitleTab
            });

            const elementToFullscreen = role === "TEACHER"
                ? previewRef.current
                : studentPlayerRef.current;

            if (elementToFullscreen && elementToFullscreen.requestFullscreen) {
                elementToFullscreen
                    .requestFullscreen()
                    .then(() => {
                        setIsFullScreen(true);
                    })
                    .catch((err) =>
                        console.error("Error attempting to enable fullscreen:", err)
                    );
            }
        } else {
            // Exiting fullscreen - restore previous state
            document
                .exitFullscreen()
                .then(() => {
                    setIsFullScreen(false);
                    setIsSidebarOpen(preFullscreenState.sidebarOpen);
                    setActiveTitleTab(preFullscreenState.titleTab);
                })
                .catch((err) =>
                    console.error("Error attempting to exit fullscreen:", err)
                );
        }
    }

    const handleEndStream = async () => {
        if (role === "STUDENT") {
            navigate("/");
            return;
        }
        setLeavingStage(true)
        try {
            await stopStream(broadcastClientRef.current);
            setSessionId("");
            setStreamKey("");
            setIngestEndpoint("");
            navigate("/");
        } catch (error) {
            console.error('Error ending stream:', error);
        }
    };

    const handleEndStreamClick = () => {
        openDialog({
            header: isStageOwner ? "End Stream?" : "Leave Stream?",
            description: isStageOwner
                ? "Are you sure you want to end the stream? This will remove all participants and close the session for everyone."
                : "Are you sure you want to leave the stream? You will exit the session.",
            content: null,
            footer: (
                <>
                    <Button variant="outline" onClick={closeDialog}>Cancel</Button>
                    <Button
                        variant="destructive"
                        onClick={() => {
                            closeDialog();
                            handleEndStream();
                        }}
                    >
                        {isStageOwner ? "Yes, End Stream" : "Yes, Leave Stream"}
                    </Button>
                </>
            ),
        });
        return
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };


    const toggleChatPanel = useCallback(() => {
        setChatPanelOpen((prev) => !prev);
    }, []);

    const addLocalMediaToBroadcast = async (client) => {
        try {
            // Add audio stream
            if (localAudioStreamRef.current) {
                const audioTracks = localAudioStreamRef.current.getAudioTracks();
                if (audioTracks.length > 0) {
                    const audioDeviceName = `microphone-${Date.now()}`;
                    await client.addAudioInputDevice(audioTracks[0], audioDeviceName);
                    console.log('Audio stream added to broadcast');
                }
            }

            // Add video stream
            if (localVideoStreamRef.current) {
                const videoTracks = localVideoStreamRef.current.getVideoTracks();
                if (videoTracks.length > 0) {
                    const videoDeviceName = `camera-${Date.now()}`
                    await client.addVideoInputDevice(videoTracks[0], videoDeviceName);
                    console.log('Video stream added to broadcast');
                }
            }
        } catch (error) {
            console.error('Error adding local media to broadcast:', error);
            toast({
                variant: "destructive",
                title: "Media Error",
                description: "Failed to add camera/microphone to broadcast. Please check your devices.",
            });
        }
    };

    // Function to start broadcasting with local media
    const startBroadcastWithLocalMedia = async () => {
        if (broadcastClientRef.current && streamKey && ingestEndpoint && !isLive && !broadcastStarted.current) {
            try {
                console.log('Starting broadcast with local media...');
                broadcastStarted.current = true;
                await addLocalMediaToBroadcast(broadcastClientRef.current);

                await startStream({
                    client: broadcastClientRef.current,
                    streamKey,
                    ingestEndpoint
                });
            } catch (error) {
                console.error('Failed to start broadcast with local media:', error);
                broadcastStarted.current = false;
                toast({
                    variant: "destructive",
                    title: "Broadcast Error",
                    description: "Failed to start broadcast. Please try again.",
                });

            }
        }
    };


    useEffect(() => {
        if (role !== 'TEACHER') {
            if (role === 'STUDENT') {
                setIsInitializeComplete(true);
            }
            return;
        }

        const initialize = async () => {
            if (sdkIsStarting.current) return;
            sdkIsStarting.current = true;

            try {
                const { audioDeviceId, audioStream, videoDeviceId, videoStream } = await setInitialDevices();

                if (!broadcastClientRef.current) {
                    await createBroadcastClient({
                        config: configRef.current,
                    });

                    refreshSceneRef.current = refreshCurrentScene;
                    showFullScreenCam({
                        cameraStream: videoStream,
                        cameraId: videoDeviceId,
                        cameraIsCanvas: false,
                        micStream: audioStream,
                        micId: audioDeviceId,
                        showMuteIcon: micMuted,
                    });
                }

                setIsInitializeComplete(true);

            } catch (error) {
                console.error('Error during initialization:', error);
                sdkIsStarting.current = false;
            }
        };
        initialize();

        return () => {
            if (broadcastClientRef.current)
                destroyBroadcastClient(broadcastClientRef.current);
            cleanUpDevices();
        };
    }, [role]);

    useEffect(() => {
        if (role === "TEACHER" &&
            broadcastClientMounted &&
            !localVideoDeviceError &&
            !localAudioDeviceError &&
            localAudioStreamRef.current &&
            localVideoStreamRef.current &&
            streamKey &&
            ingestEndpoint &&
            !isLive &&
            !broadcastStarted.current
        ) {
            startBroadcastWithLocalMedia();
        }
    }, [
        role,
        broadcastClientMounted,
        localVideoDeviceError,
        localAudioDeviceError,
        localAudioStreamRef.current,
        localVideoStreamRef.current,
        streamKey,
        ingestEndpoint,
        isLive
    ]);

    useEffect(() => {
        if (role !== "TEACHER") return;

        if (
            broadcastClientMounted &&
            !localVideoDeviceError &&
            !localAudioDeviceError &&
            previewRef.current &&
            broadcastClientRef.current
        ) {
            broadcastClientRef.current.attachPreview(previewRef.current);
        }
        return () => {
            if (broadcastClientRef.current)
                broadcastClientRef.current.detachPreview();
        };
    }, [broadcastClientMounted, localVideoDeviceError, localAudioDeviceError, role]);

    useEffect(() => {
        if (!sessionId) {
            if (micMuted === true) {
                setMicMuted(false);
            }
            if (cameraActive !== true) {
                setCameraActive(true);
            }
        }
    }, []);

    useEffect(() => {
        if (!isSupported) {
            toast({
                variant: "default",
                title: "Error:",
                description:
                    "This browser is not fully supported. Certain features may not work as expected.",
            });
        }
    }, [isSupported]);

    const getSessionInfo = useCallback(async (targetSessionId) => {
        setIsLoading(true);
        try {
            let { result } = await getSessionDetails(targetSessionId);
            setSessionInfo(result);
        } catch (error) {
            console.log("Error", error);
        } finally {
            setIsLoading(false);
        }
    }, [sessionId]);

    useEffect(() => {
        const currentSessionId = sessionId || params?.sessionId;
        console.log(params?.sessionId, 'params sessionId');
        console.log(currentSessionId, 'currentSessionId');

        if (currentSessionId) {
            console.log('Fetching session info for:', currentSessionId);
            getSessionInfo(currentSessionId);
        }
    }, [sessionId, params?.sessionId]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            const isCurrentlyFullscreen = !!document.fullscreenElement;
            setIsFullScreen(isCurrentlyFullscreen);

            // If exiting fullscreen (not through our toggle function)
            if (!isCurrentlyFullscreen && isFullScreen) {
                // Restore previous state
                setIsSidebarOpen(preFullscreenState.sidebarOpen);
                setActiveTitleTab(preFullscreenState.titleTab);
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, [isFullScreen, preFullscreenState]);


    if (isInitializeComplete && (localAudioDeviceError || localVideoDeviceError))
        return <CameraMicAccessError />;


    return (
        <div className="h-screen w-screen flex flex-col bg-gradient-to-b from-zinc-400 to-orange-300/50 overflow-hidden">
            <TitleBar
                isFullScreen={isFullScreen}
                streamTitle={sessionInfo?.topic || 'Broadcast'}
                onEndStream={handleEndStreamClick}
                activeTitleTab={activeTitleTab}
                setActiveTitleTab={(tab) => {
                    setActiveTitleTab(tab);
                    setIsSidebarOpen(tab !== 'poll' && tab !== 'whiteboard');
                }}
                setIsSidebarOpen={setIsSidebarOpen}
                participants={[]}
                handleCopyLink={handleCopyLink}
                isCopied={isCopied}
                toggleFullScreen={toggleFullScreen}
                isSidebarOpen={isSidebarOpen}
                mode={"LIVE"}
            />

            <div className="flex-1 flex min-h-0 mx-4">
                {/* Video Area */}
                <div
                    className={cn(
                        "flex-1 h-[calc(100vh-65px)] relative overflow-hidden bg-black pt-4",
                        isFullScreen && "rounded-none",
                    )}
                >
                    {role === "TEACHER" && <StreamPreview previewRef={previewRef} />}
                    {role === "STUDENT" && <VideoPlayer playbackUrl={sessionInfo?.channel?.playbackUrl} playerContainerRef={studentPlayerRef} />}

                    {isFullScreen && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-4 right-4 h-8 w-8 bg-black/20 hover:bg-black/40 text-white"
                            onClick={(e) => {
                                e.stopPropagation(); // Prevent event bubbling
                                toggleFullScreen();
                            }}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
                {/* Right Sidebar - Hidden in fullscreen or when Content tab is active */}
                <div data-testid="right-sidebar-container" className={cn(
                    "transition-opacity duration-300", // Smooth transition
                    isSidebarOpen && !isFullScreen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
                )}>
                    <RightSidebar
                        isSidebarOpen={isSidebarOpen}
                        setIsSidebarOpen={setIsSidebarOpen}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        participants={[]}
                        stageInfo={stageInfo}
                        handleLeaveStage={handleEndStream}
                        handleRemoveUser={() => { }}
                        isStageOwner={isStageOwner}
                        stageJoined={true} //check later
                        handleMetadataInBroadcast={() => { }}
                        handleScreenShareParticipant={() => { }}
                        setWhiteboardActive={() => { }}
                        chatPanelOpen={chatPanelOpen}
                        toggleChatPanel={toggleChatPanel}
                        handleCopyLink={handleCopyLink}
                        setChatRoomData={setChatRoom}
                        setIsModerator={setIsModerator}
                        setChatSessionDetails={setChatSessionDetails}
                        mode={"LIVE"}
                    />
                </div>
            </div>

            {activeTitleTab === 'stream' && broadcastClientRef?.current && <LiveControls
                setActiveTab={(e) => { setActiveTab(e); setIsSidebarOpen(true) }}
            />}
        </div >
    );

}