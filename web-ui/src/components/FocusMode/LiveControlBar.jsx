import { useCallback, useContext, useState, useRef, useEffect } from "react";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { DialogContext } from "../../providers/ModalContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { BroadcastMixerContext } from "../../providers/BroadcastMixerContext";
import { BroadcastLayoutContext } from "../../providers/BroadcastLayoutContext";
import { BroadcastContext } from "../../providers/BroadcastContext";
import { NavigationBlockContext } from "../../utils-hooks/useNavigationBlocker";
import { useNavigate } from "react-router-dom";
import useDeviceType from "../../hooks/useDeviceType";
import { StreamButton } from "../../components/ControlBar/StreamButton";
import { ScreenShareButton } from "../../components/ControlBar/ScreenShareButton";
import VirtualBackground from "../VirtualBackground";
import { FEATURES, hasAccess } from "../../constants";
import ShareOptionsDropdown from '../ShareOptionsDropdown';




import {
    Tooltip,
    TooltipProvider
} from "../../componentsv2/ui/tooltip";

import {
    Video,
    Mic,
    MicOff,
    VideoOff,
    MessageSquare,
    Users,
} from "lucide-react"
import TooltipButton from '../TooltipButton';
import { CHAT_ACTIVE_TAB, PARTICIPANT_ACTIVE_TAB } from "src/utils/constants";
import {
    endSession,
} from "../../api/session";



export default function LiveControlBar({
    setActiveTab,
}) {
    const navigate = useNavigate()
    const { isMobile, isTab } = useDeviceType();

    const [isInitialized, setIsInitialized] = useState(false);
    const [loading, setLoading] = useState(false);

    const {
        isBlocking,
        setIsBlocking,
        isAttemptingToNavigate,
        cancelNavigation,
    } = useContext(NavigationBlockContext);
    const {
        isLive,
        streamPending,
        toggleStream,
        broadcastClientRef,
        stopStream
    } = useContext(BroadcastContext);

    const { toggleMute } = useContext(BroadcastMixerContext);
    const { permissions, localVideoDeviceId, localAudioDeviceId } =
        useContext(LocalMediaContext);

    const {
        screenShareActive,
        toggleCamVisiblity,
        toggleScreenSharing,
    } = useContext(BroadcastLayoutContext);
    const {
        setSessionId,
        setSessionStartTime,
        sessionId,
        ingestEndpoint,
        streamKey,
        micMuted,
        cameraActive,
        role,
        setStreamKey,
        setIngestEndpoint
    } = useContext(UserSettingsContext);

    const { openDialog, closeDialog } = useContext(DialogContext);
    const manualStreamToggleRef = useRef(null);
    const retryIntervalRef = useRef(null);

    const hasScreenShareAccess = hasAccess(
        role,
        "features",
        FEATURES.START_SCREENSHARE
    );



    const handleMicMute = useCallback(() => {
        toggleMute(localAudioDeviceId);
    }, [localAudioDeviceId, toggleMute]);

    const handleCameraMute = useCallback(() => {
        toggleCamVisiblity(localVideoDeviceId);
    }, [localVideoDeviceId, toggleCamVisiblity]);

    const handleScreenShare = useCallback(async () => {
        if (broadcastClientRef.current && localVideoDeviceId) {
            const cam = broadcastClientRef.current.getVideoInputDevice(localVideoDeviceId).source;
            toggleScreenSharing(cam);
        }
    }, [localVideoDeviceId, toggleScreenSharing, broadcastClientRef]);

    const clearRetryInterval = () => {
        if (retryIntervalRef.current) {
            clearInterval(retryIntervalRef.current);
            retryIntervalRef.current = null;
        }
    };

    const stopLiveSession = useCallback(async () => {
        try {
            console.log('Stopping live session...');
            setLoading(true);

            // Clear any retry intervals
            clearRetryInterval();

            // Stop the broadcast stream
            if (broadcastClientRef.current) {
                await stopStream(broadcastClientRef.current);
                console.log('Broadcast stream stopped');
            }

            // End the session on the backend
            if (sessionId) {
                await endSession(sessionId);
                console.log('Session ended on backend');
            }

            // Clear session data
            setSessionId("");
            setStreamKey("");
            setIngestEndpoint("");
            setSessionStartTime("");

            // Reset blocking state
            setIsBlocking(false);

            console.log('Live session stopped successfully');

        } catch (error) {
            console.error('Error stopping live session:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    }, [sessionId, broadcastClientRef, stopStream, endSession, setSessionId, setStreamKey, setIngestEndpoint, setSessionStartTime, setIsBlocking]);

    const handleStreamToggle = useCallback(async () => {
        try {
            if (isLive) {
                manualStreamToggleRef.current = "stop";

                await stopLiveSession();

                if (micMuted) {
                    handleMicMute();
                }
                if (!cameraActive) {
                    handleCameraMute();
                }
                navigate("/");

            } else {
                manualStreamToggleRef.current = null;
            }
        } catch (error) {
            console.error('Error toggling stream:', error);
            manualStreamToggleRef.current = null;
        }
    }, [isLive, stopLiveSession, micMuted, cameraActive, handleMicMute, handleCameraMute, navigate]);

    const checkAndToggleStream = useCallback((retryCount = 0) => {
        if (ingestEndpoint && streamKey && broadcastClientRef.current) {
            console.log(`Retry attempt ${retryCount}: Restarting stream...`);
            toggleStream();
            clearRetryInterval();
            setIsBlocking(true);
        } else if (retryCount >= 3) {
            console.log('Max retries reached, stopping session...');
            stopLiveSession();
            clearRetryInterval();
        }
        setIsInitialized(true);
    }, [ingestEndpoint, streamKey, broadcastClientRef, toggleStream, setIsBlocking, stopLiveSession]);

    const onShowChat = () => {
        setActiveTab(CHAT_ACTIVE_TAB)
    }

    const onShowParticipants = () => {
        setActiveTab(PARTICIPANT_ACTIVE_TAB)
    }

    useEffect(() => {
        const handleRetryLogic = async () => {
            // Only handle auto-retry when stream disconnects unexpectedly
            if (!isLive && sessionId && !manualStreamToggleRef.current) {
                console.log('Stream disconnected unexpectedly - starting retry logic');
                clearRetryInterval();
                let retryCount = 0;
                retryIntervalRef.current = setInterval(() => {
                    checkAndToggleStream(retryCount++);
                }, 1000);
            } else if (!sessionId && !isLive) {
                // No session, just set initialized
                setIsInitialized(true);
            } else if (isLive) {
                // If live, clear any retry intervals and set initialized
                clearRetryInterval();
                setIsInitialized(true);
            }
        };

        handleRetryLogic();

        return () => clearRetryInterval();
    }, [isLive, sessionId, checkAndToggleStream]);

    useEffect(() => {
        if (isBlocking && isAttemptingToNavigate) {
            openDialog({
                header: "Are you absolutely sure?",
                description: "Your live broadcast is currently active. Exiting now will terminate the broadcast.",
                content: null,
                footer: (
                    <>
                        <button onClick={cancelNavigation}>Cancel</button>
                        <button onClick={() => {
                            closeDialog();
                            handleStreamToggle();
                        }}>
                            Yes, End Stream
                        </button>
                    </>
                ),
            });
        }
    }, [isBlocking, isAttemptingToNavigate, openDialog, closeDialog, cancelNavigation, handleStreamToggle]);

    useEffect(() => {
        return () => {
            clearRetryInterval();
        };
    }, []);

    return (
        <>
            <TooltipProvider>
                <div className="flex items-center justify-center gap-2">
                    {
                        role !== "STUDENT" && <>
                            <TooltipButton
                                variant={!micMuted ? "outline" : "destructive"}
                                size="icon"
                                className="rounded-full h-10 w-10"
                                onClick={handleMicMute}
                                ariaLabel="Toggle microphone"
                                disabled={!permissions}
                                icon={!micMuted ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                                tooltipText={!micMuted ? "Mute Audio" : "Unmute Audio"}
                            />
                            <TooltipButton
                                variant={cameraActive ? "outline" : "destructive"}
                                size="icon"
                                className="rounded-full h-10 w-10"
                                onClick={handleCameraMute}
                                ariaLabel="Toggle camera"
                                disabled={!permissions}
                                icon={cameraActive ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                                tooltipText={cameraActive ? "Turn Off Camera" : "Turn On Camera"}
                            />
                        </>
                    }
                    <ShareOptionsDropdown
                        screenShareActive={screenShareActive}
                        whiteboardActive={false}
                        noteboardActive={false}
                        handleScreenShare={handleScreenShare}
                        handleFileShare={() => { }}
                        hasScreenShareAccess={hasScreenShareAccess && !isMobile}
                        permissions={permissions}
                        activeScreenSharer={{ userId: 'host-screen' }}
                        username={'host'}
                    />
                    <Tooltip content="Select a Virtual Background">
                        <span>
                            <VirtualBackground />
                        </span>
                    </Tooltip>
                    <TooltipButton
                        variant="outline"
                        size="icon"
                        className="rounded-full h-10 w-10"
                        onClick={onShowParticipants}
                        ariaLabel="Show participants"
                        icon={<Users className="h-5 w-5" />}
                        tooltipText="Show Participants"
                    />
                    <TooltipButton
                        variant="outline"
                        size="icon"
                        className="rounded-full h-10 w-10"
                        onClick={onShowChat}
                        ariaLabel="Show chat"
                        icon={<MessageSquare className="h-5 w-5" />}
                        tooltipText="Show Chat"
                    />
                    <Tooltip>
                        <span>
                            <StreamButton
                                isLive={isLive}
                                handleStream={handleStreamToggle}
                                loading={loading || streamPending}
                                className="w-full"
                                disabled={!isInitialized}
                            />
                        </span>
                    </Tooltip>
                </div>
            </TooltipProvider>
        </>
    );
}
