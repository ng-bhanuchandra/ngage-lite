import { Button } from "@/components/ui/button";
import { useCallback, useContext, useState } from "react";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { DialogContext } from "../../providers/ModalContext";
import { StageBroadcastContext } from "../../providers/StageBroadcastContext";
import { StageContext } from "../../providers/StageContext";
import { StageLayoutContext } from "../../providers/StageLayoutContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { CamButton } from "./CamButton";
import { MuteButton } from "./MuteButton";
import { ScreenShareButton } from "./ScreenShareButton";
import { NoteBoardShareButton } from "./NoteBoardShareButton";
import { SettingsButton } from "./SettingsButton";
import { StreamButton as LeaveButton } from "./StreamButton";
import ShowPoll from "../../ShowPoll";
import { AnnotationContext } from "../../providers/AnnotationContext";
import Settings from "../Settings";
// import Tooltip from "../Tooltip";
import ShowNotice from "../Notice/ShowNotice";
import VirtualBackground from "../VirtualBackground";
import { useParams } from "react-router-dom";
import { cn } from "@/lib/utils"

// import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import ShowQuiz from "../../ShowQuiz";
import WhiteBoard from "../WhiteBoardPagination";
import { WhiteBoardShareButton } from "./WhiteBoardShareButton";
import { FEATURES, hasAccess } from "../../constants";
import useDeviceType from "../../hooks/useDeviceType";
import { useAuth } from "../../providers/AuthTokenProvider";
import { RecordingButton } from "./RecordingButton";
import useSubscriptionCheck from "../../hooks/useSubscriptionCheck";
import { Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider } from "../../componentsv2/ui/tooltip";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "../../componentsv2/ui/dropdown-menu"
  import { 
    Video, 
    Mic, 
    MicOff, 
    VideoOff,
    MessageSquare,
    Users,
    Hand,
    Pencil,
    PhoneOff,
    EllipsisVertical, 
    ImagePlus,
    WifiOff
  } from "lucide-react"
  import { toast } from "sonner"
import TooltipButton from '../TooltipButton';
import ShareOptionsDropdown from '../ShareOptionsDropdown';
import MoreOptionsMenu from "../MoreOptionsMenu";
import ModalsContainer from "../ModalsContainer";
import { CHAT_ACTIVE_TAB, PARTICIPANT_ACTIVE_TAB } from "src/utils/constants";
import { sendChatEvent } from "src/api/channel";
import { VideoSettingsModal } from "../Settings/VideoSettingsModal";

  export default function StageControlBar({
  leavingStage,
  handleLeaveStage,
  handleBroadcast,
  activeScreenSharer,
  toggleChatPanel,
  setActiveTab,
  handleFullScreen,
  setActiveTitleTab,
  shouldUseAudioOnly,
  networkQuality,
  localAudioDeviceError,
  localVideoDeviceError
}) {
  const { isMobile, isTab } = useDeviceType();
  const params = useParams();
  const parentId = params?.parentId || "";

  const { stageJoined, participants, recodingEnabled, setRecordingEnabled, leaveStage } = useContext(StageContext);
  const {
    permissions,
    audioPermission,
    videoPermission,
    localVideoDeviceId,
    configRef,
    streamKey,
    ingestEndpoint,
  } = useContext(LocalMediaContext);
  const { isStageOwner, micMuted, cameraActive, role, stageInfo, raiseHandSettings, setRaiseHandSettings } =
    useContext(UserSettingsContext);
    const { handRaise } = raiseHandSettings  
  const { user } = useAuth();
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [showReactions, setShowReactions] = useState(false)
  const [showWhiteboard, setShowWhiteboard] = useState(false)
  const [showDocs, setShowDocs] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [isMutedAll, setIsMutedAll] = useState(false)
  const [showPoll, setShowPoll] = useState(false)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [showQA, setShowQA] = useState(false)
  const [showVideoSettings, setShowVideoSettings] = useState(false)
  const [blurEffect, setBlurEffect] = useState("none")
  const [background, setBackground] = useState("none")
 
  const username = user?.name;
  const {
    screenShareActive,
    whiteboardActive,
    toggleScreenSharing,
    toggleWhiteboarding,
    handleMicMute,
    handleCameraMute,
    noteboardActive,
    toggleNoteBoarding,
    screenShareAnnotationActive,
  } = useContext(StageLayoutContext);
  const {
    broadcastClientRef,
    createBroadcastClient,
    startBroadcast,
    stopBroadcast,
    isBroadcasting,
  } = useContext(StageBroadcastContext);
  const { whiteboardOwner } = useContext(AnnotationContext);
  const { openDialog } = useContext(DialogContext);
  const hasAnnotationAccess = hasAccess(
    role,
    "features",
    FEATURES.START_WHITEBOARDING
  );
  const hasScreenShareAccess = hasAccess(
    role,
    "features",
    FEATURES.START_SCREENSHARE
  );
  const { checkAccess, promptSubscription, PREMIUM_FEATURES } = useSubscriptionCheck();

  const handleScreenShare = useCallback(() => {
    toggleScreenSharing();
    setShowShareMenu(false)
    toast.success(screenShareActive ? "Screen sharing stopped" : "Screen sharing started")
  }, [localVideoDeviceId, screenShareActive, participants]);

  const handleWhiteboard = useCallback(() => {
      promptSubscription("Whiteboard");
  }, [toggleWhiteboarding, checkAccess, promptSubscription, PREMIUM_FEATURES.WHITEBOARD]);

  const handleNoteboard = useCallback(() => {
    toggleNoteBoarding();
  }, [localVideoDeviceId, noteboardActive, participants]);

    // Share screen handlers
    const handleWhiteboardShare = () => {
      // if (onShowWhiteboard) {
      //   onShowWhiteboard();
      // }
      setActiveTitleTab("whiteboard");
      setShowShareMenu(false);
    }

    // Reaction quick send
    const handleSendReaction = (emoji) => {
      toast.success(`Comming Soon: ${emoji}`)
      setShowReactions(false)
    }

    const handleFileShare = () => {
      // Implement file share logic
      // toast.success("Feature coming soon: File Share")
      // setShowShareMenu(false)
    }

    const shareWhiteBoardChatEvent = async () => {
      const eventPayload = {
        eventName: "app:SHARE_WHITEBOARD",
        eventAttributes: {
          userId: username,
        },
        roomId: stageInfo?.current?.chatRoomArn
      };
      try {
        const response = await sendChatEvent(eventPayload);
        return response;
      } catch (error) {
        console.error("Error sending raise hand event", error);
      }
    };

    const raiseHand = async (userId) => {
      setRaiseHandSettings({ ...raiseHandSettings, handRaise: true });
      const eventPayload = {
        eventName: "app:RAISE_HAND",
        eventAttributes: {
          userId: userId,
        },
        roomId: stageInfo?.current?.chatRoomArn
      };
      try {
        const response = await sendChatEvent(eventPayload);
        return response;
      } catch (error) {
        console.error("Error sending raise hand event", error);
      }
    };

    const lowerHand = async (userId) => {
      setRaiseHandSettings({ ...raiseHandSettings, handRaise: false });
      const eventPayload = {
        eventName: "app:LOWER_HAND",
        eventAttributes: {
          userId: userId, // sending the username as part of event attribute
        },
        roomId: stageInfo?.current?.chatRoomArn
      };
      try {
        const response = await sendChatEvent(eventPayload);
        return response;
      } catch (error) {
        console.error("Error sending raise hand event", error);
      }
    };

    // need to move this to stage control bar
    const onShowChat = () => {
      setActiveTab(CHAT_ACTIVE_TAB)
    }
    
    const onShowParticipants = () => {
      setActiveTab(PARTICIPANT_ACTIVE_TAB)
    }

    // Mute all toggle
    const handleMuteAll = () => {
      setIsMutedAll((prev) => !prev)
      toast.success(isMutedAll ? "Unmuted all" : "All participants muted")
    }

    // Recording toggle
    const handleRecording = () => {
      setRecordingEnabled(!recodingEnabled)
      // toast.success(recodingEnabled ? "Recording stopped" : "Recording started")
    }

    // Handler for fullscreen
    // const handleFullScreen = () => {
    //   if (!document.fullscreenElement) {
    //     document.documentElement.requestFullscreen()
    //     // setIsFullScreen(true)
    //   } else {
    //     document.exitFullscreen()
    //     // setIsFullScreen(false)
    //   }
    // }

    // Handler for locking meeting
    const handleLockMeeting = () => {
      // setIsLocked(!isLocked)
      // toast.success(isLocked ? "Meeting unlocked" : "Meeting locked")
    }
    
  const handleSettings = useCallback(() => {
    openDialog({
      header: "Stage Setting",
      description:
        "Adjust your device settings and save your changes in the Stage Setting section.",
      content: <Settings />,
    });
  }, [openDialog, stageJoined]);

  const StageControlsMenu = () => {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            className="rounded-md w-[35px] h-[35px] inline-flex items-center justify-center text-violet11 bg-white"
            aria-label="Customise options"
          >
            <Tooltip content={"Options"}>
              <EllipsisVertical className="text-inherit h-4 w-4 mx-2" />
            </Tooltip>
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="z-50 min-w-[220px] bg-white rounded-md p-[5px] shadow-[0px_10px_38px_-10px_rgba(22,_23,_24,_0.35),_0px_10px_20px_-15px_rgba(22,_23,_24,_0.2)] will-change-[opacity,transform] data-[side=top]:animate-slideDownAndFade data-[side=right]:animate-slideLeftAndFade data-[side=bottom]:animate-slideUpAndFade data-[side=left]:animate-slideRightAndFade"
            sideOffset={5}
          >
            {hasAccess(role, "features", FEATURES.START_BROADCAST) &&
              !parentId && (
                <DropdownMenu.Item className="cursor-pointer group leading-none text-violet11 rounded-[3px] flex items-center px-[5px] relative py-1 select-none outline-none data-[disabled]:text-mauve8 data-[highlighted]:bg-violet9 data-[highlighted]:text-violet1 hover:bg-lightgrey">
                  <Button
                    variant={!isBroadcasting ? "default" : "destructive"}
                    onClick={handleBroadcast}
                    className="w-full"
                  >
                    {!isBroadcasting ? "Start" : "Stop"} Broadcasting
                  </Button>
                </DropdownMenu.Item>
              )}
            {hasAccess(role, "features", FEATURES.NOTICE) && (
              <DropdownMenu.Item className="cursor-pointer group leading-none text-violet11 rounded-[3px] flex items-center px-[5px] relative py-1 select-none outline-none data-[disabled]:text-mauve8 data-[highlighted]:bg-violet9 data-[highlighted]:text-violet1 hover:bg-lightgrey">
                <ShowNotice />
              </DropdownMenu.Item>
            )}
            {hasAccess(role, "features", FEATURES.QUIZ) && (
              <DropdownMenu.Item className="cursor-pointer group leading-none text-violet11 rounded-[3px] flex items-center px-[5px] relative py-1 select-none outline-none data-[disabled]:text-mauve8 data-[highlighted]:bg-violet9 data-[highlighted]:text-violet1 hover:bg-lightgrey">
                <ShowQuiz />
              </DropdownMenu.Item>
            )}
            {hasAccess(role, "features", FEATURES.POLL) && (
              <DropdownMenu.Item className="cursor-pointer group leading-none text-violet11 rounded-[3px] flex items-center px-[5px] relative py-1 select-none outline-none data-[disabled]:text-mauve8 data-[highlighted]:bg-violet9 data-[highlighted]:text-violet1 hover:bg-lightgrey">
                <ShowPoll />
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Arrow className="fill-white" />
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  };

  return (
    <>
    <TooltipProvider>
      <div className="flex items-center justify-center gap-2">
        <TooltipButton
          variant={!micMuted ? "outline" : "destructive"}
          size="icon"
          className="rounded-full h-10 w-10"
          onClick={() => handleMicMute()}
          ariaLabel="Toggle microphone"
          disabled={!audioPermission || localAudioDeviceError}
          icon={!micMuted ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          tooltipText={localAudioDeviceError ? "Microphone access denied" : (!micMuted ? "Mute Audio" : "Unmute Audio")}
        />
        <div className="relative">
          <TooltipButton
            variant={cameraActive && !shouldUseAudioOnly && !localVideoDeviceError ? "outline" : "destructive"}
            size="icon"
            className={`rounded-full h-10 w-10 ${(shouldUseAudioOnly || localVideoDeviceError) ? 'opacity-50' : ''}`}
            onClick={(shouldUseAudioOnly || localVideoDeviceError) ? undefined : () => handleCameraMute()}
            title="Click to toggle camera"
            disabled={!videoPermission || shouldUseAudioOnly || localVideoDeviceError}
            icon={cameraActive && !shouldUseAudioOnly && !localVideoDeviceError ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            tooltipText={
              localVideoDeviceError
                ? "Camera access denied"
                : shouldUseAudioOnly 
                  ? `Camera disabled due to poor network (${networkQuality})` 
                  : cameraActive 
                    ? "Turn Off Camera" 
                    : "Turn On Camera"
            }
          />
          {/* Network quality indicator */}
          {shouldUseAudioOnly && (
            <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1">
              <WifiOff className="h-3 w-3 text-white" />
            </div>
          )}
        </div>
        <ShareOptionsDropdown
          screenShareActive={screenShareActive}
          whiteboardActive={whiteboardActive}
          noteboardActive={noteboardActive}
          handleScreenShare={handleScreenShare}
          handleFileShare={handleFileShare}
          hasScreenShareAccess={hasScreenShareAccess && !isMobile}
          permissions={permissions}
          activeScreenSharer={activeScreenSharer}
          username={username}
          screenShareAnnotationActive={screenShareAnnotationActive}
        />
        <TooltipButton
          variant={handRaise ? "default" : "outline"}
          size="icon"
          className="rounded-full h-10 w-10"
          onClick={() => (handRaise ? lowerHand(username) : raiseHand(username))}
          ariaLabel="Raise hand"
          icon={<Hand className={`h-5 w-5 ${handRaise ? "text-yellow-500" : ""}`} />}
          tooltipText={handRaise ? "Lower Hand" : "Raise Hand"}
        />
        {/* <TooltipButton
          variant="outline"
          size="icon"
          className="rounded-full h-10 w-10"
          onClick={() => setShowReactions(true)}
          ariaLabel="Send reaction"
          icon={<Smile className="h-5 w-5" />}
          tooltipText="Send Reaction"
        /> */}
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
          <TooltipButton
            variant="outline"
            size="icon"
            className="rounded-full h-10 w-10"
            onClick={() => setShowVideoSettings(!showVideoSettings)}
            ariaLabel="Video settings"
            icon={<ImagePlus className="h-4 w-4" />}
            tooltipText="Video settings"
            disabled={!cameraActive || shouldUseAudioOnly}
          />
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <MoreOptionsMenu
                setShowWhiteboard={setShowWhiteboard}
                setShowDocs={setShowDocs}
                setShowCode={setShowCode}
                setShowQA={setShowQA}
                handleMuteAll={handleMuteAll}
                handleFullScreen={handleFullScreen}
                handleLockMeeting={handleLockMeeting}
                isStageOwner={isStageOwner}
                recodingEnabled={recodingEnabled}
                parentId={parentId}
              />
            </div>
          </TooltipTrigger>
          <TooltipButton
            variant="outline"
            size="icon"
            className="rounded-full h-10 w-10"
            onClick={handleWhiteboard}
            ariaLabel="Whiteboard"
            icon={<Pencil className="h-4 w-4" />}
            tooltipText="Whiteboard"
          />
          <TooltipContent side="top">
            <p>More Options</p>
          </TooltipContent>
        </Tooltip>
        {!parentId &&
        <TooltipButton
          variant="destructive"
          size="icon"
          className="rounded-full h-10 w-10 bg-red-500 hover:bg-red-600"
          onClick={handleLeaveStage}
          ariaLabel="End call"
          disabled={!stageJoined || leavingStage}
          icon={<PhoneOff className="h-5 w-5" />}
          tooltipText={isStageOwner ? "End Meeting" : "Leave Meeting"}
        />}
      </div>
      {/* Modals */}
      <ModalsContainer
        showWhiteboard={showWhiteboard}
        setShowWhiteboard={setShowWhiteboard}
        showDocs={showDocs}
        setShowDocs={setShowDocs}
        showPoll={showPoll}
        setShowPoll={setShowPoll}
        showCode={showCode}
        setShowCode={setShowCode}
        showQA={showQA}
        setShowQA={setShowQA}
        showReactions={showReactions}
        setShowReactions={setShowReactions}
        showBreakdown={showBreakdown}
        setShowBreakdown={setShowBreakdown}
        handleSendReaction={handleSendReaction}
        isStageOwner={isStageOwner}
        parentId={parentId}
      />
      </TooltipProvider>
      {showVideoSettings && (
        <VideoSettingsModal
          open={showVideoSettings}
          onOpenChange={setShowVideoSettings}
          blurEffect={blurEffect}
          setBlurEffect={setBlurEffect}
          background={background}
          setBackground={setBackground}
        />
      )}
      </>
           
//     <div className="w-full items-center justify-center shrink-0 gap-2">
//       <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-1 md:gap-2 w-full">
//         {isStageOwner && (<Tooltip
//           content={`${!recodingEnabled ? "Start Recording" : "Recording in progress"
//             }`}
//         >
//           <span>
//             <RecordingButton
//               recordingStarted={recodingEnabled}
//               handleRecordings={() => setRecordingEnabled(!recodingEnabled)}
//               disabled={isStageOwner ? false : true} />
//           </span>
//         </Tooltip>)}
//         <Tooltip content={`${micMuted ? "Unmute" : "Mute"}`}>
//           <span>
//             <MuteButton
//               muted={micMuted}
//               handleMicMute={handleMicMute}
//               disabled={!permissions}
//             />
//           </span>
//         </Tooltip>
//         <Tooltip content={`${cameraActive ? "Hide camera" : "Show camera"}`}>
//           <span>
//             <CamButton
//               muted={!cameraActive}
//               handleCameraMute={handleCameraMute}
//               disabled={!permissions}
//             />
//           </span>
//         </Tooltip>
//         {/* 
//         {isStageOwner && (
//           <Tooltip
//             content={`${
//               noteboardActive ? "Stop Noteboarding" : "Start Noteboarding"
//             }`}
//           >
//             <span>
//               <NoteBoardShareButton
//                 active={noteboardActive}
//                 handleNoteBoard={handleNoteboard}
//                 disabled={!permissions}
//               />
//             </span>
//           </Tooltip>
//         )}
//  */}
//         {hasScreenShareAccess && !isMobile && (
//           <Tooltip
//             content={`${screenShareActive && !whiteboardActive && !noteboardActive
//               ? "Stop sharing"
//               : "Share your screen"
//               }`}
//           >
//             <span>
//               <ScreenShareButton
//                 active={
//                   screenShareActive && !whiteboardActive && !noteboardActive
//                 }
//                 handleScreenShare={handleScreenShare}
//                 disabled={
//                   !permissions ||
//                   whiteboardActive ||
//                   (!!activeScreenSharer &&
//                     activeScreenSharer.userId !== username)
//                 }
//               />
//             </span>
//           </Tooltip>
//         )}
//         {hasAnnotationAccess && !isMobile && (
//           <Tooltip
//             content={`${whiteboardActive ? "Stop Whiteboarding" : "Start Whiteboarding"
//               }`}
//           >
//             <span>
//               <WhiteBoardShareButton
//                 active={whiteboardActive}
//                 handleScreenShare={handleWhiteboard}
//                 disabled={
//                   !permissions ||
//                   screenShareActive ||
//                   (whiteboardOwner && whiteboardOwner !== username) ||
//                   (!!activeScreenSharer &&
//                     activeScreenSharer.userId !== username)
//                 }
//               />
//             </span>
//           </Tooltip>
//         )}
//         <Tooltip
//           content={`${stageJoined
//             ? "Settings cannot be changed while stage is live."
//             : "Open Setting"
//             }`}
//         >
//           <span>
//             <SettingsButton
//               isLive={stageJoined}
//               handleSettings={handleSettings}
//             />
//           </span>
//         </Tooltip>
//         <Tooltip content="Select a Virtual Background">
//           <span>
//             <VirtualBackground />
//           </span>
//         </Tooltip>
//         {!parentId && (
//           <LeaveButton
//             loading={leavingStage}
//             isLive={stageJoined}
//             handleStream={handleLeaveStage}
//             className="w-[100px] md:w-[200px]"
//             disabled={!permissions || !stageJoined || leavingStage}
//             content={
//               isStageOwner
//                 ? `${leavingStage ? "Ending" : "End"}  Class`
//                 : `${leavingStage ? "Leaving" : "Leave"} Class`
//             }
//           />
//         )}
//         {(isTab || isMobile) && (
//           <>
//             <Tooltip content="Chat">
//               <span>
//                 <Button
//                   variant="outline"
//                   onClick={toggleChatPanel}
//                   disabled={!stageJoined}
//                 >
//                   <MessageSquareText style={{ height: "20px", width: "26px" }} />
//                 </Button>
//               </span>
//             </Tooltip>
//           </>
//         )}
//         {hasAccess(role, "features", FEATURES.START_BREAKOUT_ROOM) &&
//           !!parentId && (
//             <>
//               {isStageOwner ? (
//                 <ShowBreakoutRoom parentId={parentId} />
//               ) : (
//                 <LeaveBreakoutRoom
//                   parentId={parentId}
//                   handleLeaveStage={handleLeaveStage}
//                 />
//               )}
//             </>
//           )}
//         {isStageOwner && <StageControlsMenu />}
//       </div>
//     </div>
  );
}
