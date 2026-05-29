import { Badge } from "@/components/ui/badge";
import { Podcast, X } from "lucide-react";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
  memo,
} from "react";
import { useNetworkQuality } from "../../hooks/useNetworkQuality";
import debounce, { debounceWithCancel } from "../../helper/debounce";
import { DialogContext } from "../../providers/ModalContext";
import { StageBroadcastContext } from "../../providers/StageBroadcastContext";
import { StageContext } from "../../providers/StageContext";
import { StageLayoutContext } from "../../providers/StageLayoutContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { NavigationBlockContext } from "../../utils-hooks/useNavigationBlocker";

import { useLocation, useNavigate, useParams } from "react-router-dom";
import { sendChatEvent } from "../../api/channel";
import { apiBaseUrl } from "../../api/utils";
import {
  disableStageBroadcast,
  enableStageBroadcast,
  endSession,
} from "../../api/session";

import {
  deleteStage,
  disconnectStage,
} from "../../api/stage";
import { LocalMediaContext } from "../../providers/LocalMediaContext";

import ConfirmDialog from "../ConfirmButtons";

import { useAspectRatioByHeight } from "../../utils-hooks/useAspectRatio";
import ParticipantsListView from "./ParticipantsListView";
import ParticipantsGridView from "./ParticipantsGridView";
import ScreenSharingView from "./ScreenSharingView";
import StageControls from "./StageControls";
import { backgrounds, DEFAULT_ASPECT_RATIO } from "../../constants";
import { AnnotationContext } from "../../providers/AnnotationContext";
import { updateScheduledMeeting } from "../../api/scheduledMeetings";
import { VirtualBackgroundContext } from "../../providers/VirtualBackgroundContext";
import useDeviceType from "../../hooks/useDeviceType";
import { useAuth } from "../../providers/AuthTokenProvider";
import TitleBar from "../TitleBar";
import { cn } from "@/lib/utils";
import { Button } from "@/componentsv2/ui/button";
import { RightSidebar } from "../RightSidebar";
import { getScheduledMeetingBySessionId } from "src/api/recordings";
import { PollNotification } from "@/componentsv2/molecules/PollNotification";
import DisplayPoll from "../Chat/DisplayPoll";
import { PollContext } from "src/providers/PollContext";
import PipVideo from "../StageVideo/pipVideo";
import { extractPrefix, formatElapsedTime } from "src/utils/Helpers";
import { extractSessionIdFromUrl } from "src/utils/Helpers";
import Loader from "src/components/ui/Loader";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/componentsv2/ui/tooltip";
import { createScreenShareStageStream } from "src/utils/StageStrategy";
import { Toaster, toast } from "sonner";
import {
  isOnlineMessage,
  MIN_RELOAD_INTERVAL,
  offlineMessage,
} from "src/utils/constants";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import duration from "dayjs/plugin/duration";
import HostPipParticipantsToggle from "../HostPipParticipantsToggle";
import TeacherMainView from "./TeacherMainView";

// Extend dayjs with the needed plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(duration);

export default function StageComponent({ getSessionInfo }) {
  const {
    containerRef: pContainerRef,
    width: rawPWidth,
    height: rawPHeight,
  } = useAspectRatioByHeight(DEFAULT_ASPECT_RATIO, 1);

  const {
    containerRef: sContainerRef,
    width: rawSWidth,
    height: rawSHeight,
  } = useAspectRatioByHeight(DEFAULT_ASPECT_RATIO, 1);

  let navigate = useNavigate();
  const location = useLocation();
  const {
    localAudioDeviceError,
    localVideoDeviceError,
    localStageAudioStreamRef,
    localStageVideoStreamRef,
    localVideoStreamRef,
    localVirtualVideoStreamRef,
    localVirtualVideoStageStreamRef,
  } = useContext(LocalMediaContext);
  const { micMuted, cameraActive, vbgIndex, role, setCameraActive } =
    useContext(UserSettingsContext);
  const { moderatorsListRef, stageOwner } =
    useContext(StageContext);

  const { pollData, updatePollData } = useContext(PollContext);
  const {
    joinStage,
    stageJoined,
    participants,
    isInitializeComplete,
    stageRef,
    strategyRef,
    leaveStage,
    localParticipant,
    setLocalParticipant,
    recodingEnabled,
    setRecordingEnabled,
    activePublishersRef,
  } = useContext(StageContext);
  const { network, networkQuality, hasSignificantChange, shouldUseAudioOnly } =
    useNetworkQuality();

  const {
    participantToken,
    stageJoinedRef,
    configRef,
    streamKey,
    ingestEndpoint,
    setParticipantToken,
    setIsStageOwner,
    setSessionId,
    setSessionStartTime,
    sessionId,
    stageGroupId,
    participantId,
    setParticipantId,
    isStageOwner,
    stageInfo,
    activeScreenSharerId,
    setActiveScreenSharerId,
    setRaiseHandSettings,
  } = useContext(UserSettingsContext);
  const { user } = useAuth();
  const { authToken } = useAuth();
  const username = user?.name;
  const {
    broadcastClientRef,
    createBroadcastClient,
    startBroadcast,
    stopBroadcast,
    isBroadcasting,
  } = useContext(StageBroadcastContext);
  const {
    isBlocking,
    setIsBlocking,
    isAttemptingToNavigate,
    attemptNavigation,
    confirmNavigation,
    cancelNavigation,
  } = useContext(NavigationBlockContext);

  const { annotationStream } = useContext(AnnotationContext);

  const {
    screenShareActive,
    whiteboardActive,
    noteboardActive,
    setWhiteboardActive,
    handleMicMute,
    handleCameraMute,
    toggleScreenSharing,
    toggleWhiteboarding,
    screenShareAnnotationActive,
    setScreenShareAnnotationActive,
  } = useContext(StageLayoutContext);

  const { openDialog, closeDialog } = useContext(DialogContext);

  const {
    enableVirtualBg,
    disableVirtualBg,
    virtualBgEnabled,
    virtualBgStream,
  } = useContext(VirtualBackgroundContext);

  const [leavingStage, setLeavingStage] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [noticeData, setNoticeData] = useState(null);

  const { isMobile } = useDeviceType();
  const [chatPanelOpen, setChatPanelOpen] = useState(false);
  // Layout & UI state
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [activeTitleTab, setActiveTitleTab] = useState("stream");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("participants");
  const [showPollNotification, setShowPollNotification] = useState(false);
  const [isPipVisible, setIsPipVisible] = useState(true);
  const [chatRoom, setChatRoom] = useState([]);
  const [isModerator, setIsModerator] = useState(false);
  const [chatSessionDetails, setChatSessionDetails] = useState(null);
  // Add this near your other state declarations
  const [isRecordingInProgress, setIsRecordingInProgress] = useState(false);
  const [recordStream, setRecordStream] = useState(
    location?.state?.recordStream ? true : false
  );
  const videoContainerRef = useRef(null);
  const isRecordingOperationInProgress = useRef(false);
  const params = useParams();
  const parentId = params?.parentId || "";
  const sessionIdFromUrl = params?.sessionId || "";
  const effectiveSessionId = sessionIdFromUrl || sessionId;

  const [sessionInfo, setSessionInfo] = useState(null);
  const [isSessionInfoLoading, setIsSessionInfoLoading] = useState(true);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");
  const wasOffline = useRef(false);
  const remoteParticipants = useMemo(() => {
    return participants?.filter(
      (participant) => participant.id !== activeScreenSharerId
    );
  }, [participants, activeScreenSharerId]);

  const activeScreenSharer = useMemo(() => {
    // Filter all participants with SCREEN_SHARE role
    const screenShareParticipants = participants?.filter(
      (participant) => participant.attributes.role === "SCREEN_SHARE"
    ) || [];

    // Find the one with active streams (streams.length > 0)
    const activeScreenShareParticipant = screenShareParticipants.find(
      (participant) => participant.streams?.length > 0
    );

    // Only return if found and has streams, otherwise null
    return activeScreenShareParticipant || null;
  }, [participants, activeScreenSharerId]);

  const handleStartBroadcast = useCallback(async () => {
    if (!broadcastClientRef || !broadcastClientRef.current) {
      await createBroadcastClient({
        config: configRef.current,
      });
    }

    await startBroadcast({ streamKey, ingestEndpoint });
    if (!stageInfo?.current?.isStageBroadcast) {
      await enableStageBroadcast(stageInfo?.current?.id);
      stageInfo.current = { ...stageInfo?.current, isStageBroadcast: true };
    }
  }, [stageInfo]);

  const handleStopBroadcast = async () => {
    stopBroadcast();
    await disableStageBroadcast(stageInfo?.current?.id);
    stageInfo.current = { ...stageInfo?.current, isStageBroadcast: false };
  };

  const joinAttemptedRef = useRef(false);

  const debouncedJoinStage = useCallback(
    debounce(() => {
      if (!joinAttemptedRef.current && participantToken) {
        joinAttemptedRef.current = true;
        joinStage(participantToken);
      }
    }, 500),
    [joinStage, participantToken]
  );

  const debouncedStartBroadcast = useCallback(
    debounce(handleStartBroadcast, 600),
    [handleStartBroadcast]
  );

  const previousNetworkStateRef = useRef({
    online: network.online,
    effectiveType: network.effectiveType,
    downlink: network.downlink,
  });

  // Function to refresh stage strategy with enhanced quality monitoring
  const refreshStageStrategy = useCallback(async () => {
    try {
      if (!stageRef.current || !strategyRef.current || typeof stageRef.current.refreshStrategy !== 'function') {
        return;
      }

      // Always update strategy's network state (including 'unknown')
      strategyRef.current.updateNetworkQuality(networkQuality);

      // Update participants list for student video selection
      strategyRef.current.updateParticipants(participants);

      // Refresh the stage's strategy to adjust to new network conditions
      stageRef.current.refreshStrategy();
    } catch (error) {
      console.error("Failed to refresh stage strategy:", error);
    }
  }, [network, networkQuality, stageRef, strategyRef, participants]);

  // Debounced refresh strategy to prevent rapid updates
  const debouncedRefreshStrategy = useMemo(
    () => debounce(refreshStageStrategy, 1000),
    [refreshStageStrategy]
  );

  useEffect(() => {
    const prevState = previousNetworkStateRef.current;
    const significantChange = hasSignificantChange(prevState);

    if (significantChange) {
      // Use debounced refresh to prevent rapid updates
      debouncedRefreshStrategy();
    }

    // Update the previous network state
    previousNetworkStateRef.current = {
      online: network.online,
      effectiveType: network.effectiveType,
      downlink: network.downlink,
    };
  }, [network, networkQuality, hasSignificantChange, debouncedRefreshStrategy]);

  // Handle video muting based on network quality
  useEffect(() => {
    if (!stageJoinedRef.current || !localStageVideoStreamRef.current) return;

    if (shouldUseAudioOnly) {
      localStageVideoStreamRef.current.setMuted(true);
      // Reflect in user settings so UI can show placeholder image
      if (cameraActive !== false) {
        setCameraActive(false);
      }
      if (stageRef.current && typeof stageRef.current.refreshStrategy === 'function') {
        stageRef.current.refreshStrategy();
      }
    } else {
      if (stageRef.current && typeof stageRef.current.refreshStrategy === 'function') {
        stageRef.current.refreshStrategy();
      }
    }
  }, [shouldUseAudioOnly, networkQuality, stageJoinedRef.current]);

  useEffect(() => {
    if (!isInitializeComplete || !stageJoined) return;

    const lParticipant = participants?.find(
      (participant) => participant.isLocal
    );

    if (!!lParticipant) {
      setLocalParticipant(lParticipant);
    }

    if (stageJoined) {
      setIsBlocking(true);

      // Initialize network quality in strategy when stage joins
      if (strategyRef.current) {
        strategyRef.current.updateNetworkQuality(networkQuality);
      }
    }
  }, [
    stageJoined,
    isInitializeComplete,
    participants,
    networkQuality,
    strategyRef,
  ]);

  // Reset join attempt flag when participant token changes
  useEffect(() => {
    joinAttemptedRef.current = false;
  }, [participantToken]);

  useEffect(() => {
    if (!isInitializeComplete) return;

    if (isInitializeComplete && participantToken && !stageJoinedRef.current) {
      debouncedJoinStage();
      if (stageInfo?.current?.isStageBroadcast && isStageOwner) {
        debouncedStartBroadcast();
      }
    }
  }, [participantToken, isInitializeComplete, stageJoinedRef, stageInfo]);

  useEffect(() => {
    if (stageJoinedRef.current) {
      if (micMuted === true) {
        localStageAudioStreamRef.current?.setMuted(true);
      }
      if (cameraActive !== true) {
        localStageVideoStreamRef.current?.setMuted(true);
      }
    }
  }, [
    stageJoinedRef.current,
    micMuted,
    cameraActive,
    localStageAudioStreamRef,
    localStageVideoStreamRef,
  ]);

  useEffect(() => {
    let intervalId;
    if (sessionInfo?.startTime) {
      const startTimestamp = dayjs(sessionInfo.startTime).valueOf();
      intervalId = setInterval(() => {
        const now = dayjs().valueOf();
        const diff = now - startTimestamp;
        setElapsedTime(formatElapsedTime(diff));
      }, 1000);
      // Set initial value immediately
      setElapsedTime(formatElapsedTime(dayjs().valueOf() - startTimestamp));
    } else {
      setElapsedTime("00:00");
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [sessionInfo?.startTime]);

  const startRecordingHandler = useCallback(async () => {
    if (isRecordingOperationInProgress.current || !sessionId) {
      return;
    }
    try {
      isRecordingOperationInProgress.current = true;

      if (recordStream) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        setRecordStream(false);
      }
    } catch (error) {
      console.error("Start recording failed:", error);
    } finally {
      isRecordingOperationInProgress.current = false;
    }
  }, [recordStream, sessionId, setRecordingEnabled]);

  // Update the useEffect to be more precise
  useEffect(() => {
    if (sessionId && stageJoined) {
      startRecordingHandler();
    }
  }, [
    recodingEnabled,
    sessionId,
    stageJoined,
    recordStream,
    startRecordingHandler,
  ]);

  const sendRecordingStatusEvent = async (isRecording) => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: "app:RECORDING_STATUS_CHANGED",
      eventAttributes: {
        userId: username,
        isRecording: String(isRecording),
      },
    };
    setIsRecordingInProgress(isRecording);
    await sendChatEvent(eventPayload);
  };

  // Ref that always holds the latest handleReload so the beforeunload
  // listener (registered once with []) never uses stale closure values.
  const handleReloadRef = useRef(null);

  const handleReload = () => {
    // stage.leave() uses stageRef (always current); call it first for a
    // clean SDK close.  disconnectStage uses keepalive:true so it
    // survives page teardown and notifies the backend.
    leaveStage(username, participantId);
    if (isBroadcasting) {
      stopBroadcast();
    }
    setParticipantToken("");
    setParticipantId("");
    setIsBlocking(false);

    // Both-error users are invisible to the IVS SDK (zero published
    // streams), so STAGE_PARTICIPANT_LEFT never fires on other clients.
    // Send USER_LEAVE via the chat API with keepalive so the request
    // survives page teardown and other participants clean up this user.
    if (!isStageOwner && localAudioDeviceError && localVideoDeviceError
      && stageInfo?.current?.chatRoomArn) {
      const authToken = localStorage.getItem('authToken');
      if (authToken) {
        fetch(`${apiBaseUrl}/channel/event/send`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roomId: stageInfo.current.chatRoomArn,
            eventName: "app:USER_LEAVE",
            eventAttributes: { leftUsername: username },
          }),
          keepalive: true,
        }).catch(() => { });
      }
    }

    disconnectStage({
      groupId: stageGroupId,
      userId: username,
      participantId: participantId,
      reason: "Exit",
    }).catch(err => console.error('[Stage] Error in disconnectStage:', err));

    joinAttemptedRef.current = false;
  };

  // Keep the ref pointing at the latest function on every render
  handleReloadRef.current = handleReload;

  useEffect(() => {
    if (!sessionInfo) {
      fetchScheduledMeeting();
    }
    // Use a wrapper that reads from the ref so the handler always has
    // the latest closure values (username, participantId, stageGroupId).
    const handler = () => handleReloadRef.current?.();
    window.addEventListener("beforeunload", handler);
    // pagehide fires more reliably than beforeunload on mobile browsers
    // and when the tab is closed via browser UI.
    window.addEventListener("pagehide", handler);

    return () => {
      window.removeEventListener("beforeunload", handler);
      window.removeEventListener("pagehide", handler);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (stageRef.current && strategyRef.current) {
        stageRef.current = undefined;
        strategyRef.current = undefined;
      }
    };
  }, [stageRef, strategyRef]);

  const handleReconnection = useCallback(async () => {
    try {
      if (isBroadcasting) {
        stopBroadcast();
      }
      setParticipantToken("");
      setParticipantId("");
      await leaveStage();
      await disconnectStage({
        groupId: stageGroupId,
        userId: username,
        participantId,
        reason: "Reconnection",
      });
      joinAttemptedRef.current = false; // Reset join attempt flag for reconnection
      getSessionInfo(
        effectiveSessionId ? effectiveSessionId : extractSessionIdFromUrl()
      );
    } catch (err) {
      console.error("Reconnection error:", err);
    }
  }, [
    leaveStage,
    disconnectStage,
    getSessionInfo,
    effectiveSessionId,
    isBroadcasting,
  ]);

  // debounce the reconnection handler to avoid multiple calls in quick succession
  const debouncedReconnection = useCallback(
    debounceWithCancel(handleReconnection, MIN_RELOAD_INTERVAL),
    [handleReconnection]
  );

  useEffect(() => {
    if (network.online === false) {
      wasOffline.current = true;
      toast.error(offlineMessage);
      // If the user goes offline, we can schedule a reconnection attempt.
      // If the user goes offline, cancel any scheduled reconnection.
      if (
        debouncedReconnection &&
        typeof debouncedReconnection.cancel === "function"
      ) {
        debouncedReconnection.cancel();
      }
    } else if (network.online === true && wasOffline.current) {
      toast.success(isOnlineMessage);
      wasOffline.current = false;
      // If the user comes back online, trigger a reconnection.
      // Cancel any pending reconnection before starting a new one.
      if (
        debouncedReconnection &&
        typeof debouncedReconnection.cancel === "function"
      ) {
        debouncedReconnection.cancel();
      }
      debouncedReconnection();
    }
  }, [network.online, debouncedReconnection]);
  async function fetchScheduledMeeting() {
    setIsSessionInfoLoading(true);
    try {
      const { result: scheduledMeeting } = await getScheduledMeetingBySessionId(
        effectiveSessionId || sessionInfo?.sessionId,
        authToken
      );
      if (scheduledMeeting) {
        setSessionInfo(scheduledMeeting);
      }
    } catch (error) {
      console.error("Error fetching scheduled meeting:", error);
    } finally {
      setIsSessionInfoLoading(false);
    }
  }

  const onShowNoticeEvent = (attributes) => {
    const { message, title } = attributes;
    setNoticeData({ message, title });
    setTimeout(() => {
      setNoticeData(null);
    }, 20000);
  };

  const handleMetadataInBroadcast = (eventData) => {
    const { eventName, attributes } = eventData;
    if (!isStageOwner && eventName === "app:NOTICE") {
      onShowNoticeEvent(attributes);
    } else if (!isStageOwner && eventName === "app:QUIZ") {
      const quizData = {
        ...attributes,
        correctAnswerIndex: parseInt(attributes.correctAnswerIndex),
        duration: parseInt(attributes.duration),
        answers: JSON.parse(attributes.answers),
        startTime: Date.now(),
      };

      setQuizData(quizData);
      // openDialog({
      //   header: "Show a quiz",
      //   description: `Quiz `,
      //   content: <QuizCard {...quizData} />,
      // });
    }
  };

  const handleSendStartScreenShareEvent = useCallback(async () => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: "app:SCREENSHARE_STARTED",
      eventAttributes: {
        userId: username,
        screenSharer: activeScreenSharer,
      },
    };
    try {
      await sendChatEvent(eventPayload);
    } catch (error) {
      console.log("sendChatEventError", error);
    }
  }, [localParticipant, username]);

  const handleSendStopScreenShareEvent = useCallback(async () => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: "app:SCREENSHARE_STOPPED",
      eventAttributes: { userId: username },
    };
    try {
      await sendChatEvent(eventPayload);
    } catch (error) {
      console.log("sendChatEventError", error);
    }
  }, [username]);

  const handleSendStartAnnotationEvent = useCallback(async () => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: "app:SCREENSHARE_WITH_ANNOTATION_STARTED",
      eventAttributes: {
        userId: username,
        screenSharer: activeScreenSharer?.id || activeScreenSharer,
      },
    };
    try {
      await sendChatEvent(eventPayload);
    } catch (error) {
      console.log("sendChatEventError", error);
    }
  }, [username, activeScreenSharer, stageInfo]);

  const handleSendStopAnnotationEvent = useCallback(async () => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: "app:SCREENSHARE_WITH_ANNOTATION_STOPPED",
      eventAttributes: { userId: username },
    };
    try {
      await sendChatEvent(eventPayload);
    } catch (error) {
      console.log("sendChatEventError", error);
    }
  }, [username]);

  const statusBadge = stageJoined ? (
    <Badge variant="destructive">
      <Podcast className="text-inherit h-3 w-3 mr-1" />
      LIVE
    </Badge>
  ) : (
    <Badge variant="outline">OFFLINE</Badge>
  );

  const handleRemoveUser = useCallback(
    async (removedUsername) => {
      try {
        const eventPayload = {
          roomId: stageInfo?.current?.chatRoomArn,
          eventName: "app:REMOVE_USER_FROM_STAGE",
          eventAttributes: { userId: username, removedUsername, sessionId },
        };

        if (isStageOwner) {
          await Promise.all([sendChatEvent(eventPayload)]);
        }
      } catch (error) {
        console.error("Failed to remove user:", error);
      }
    },
    [stageJoined, isStageOwner, setParticipantToken, isBroadcasting]
  );

  const handleLeaveStage = useCallback(async () => {
    setLeavingStage(true);
    setRaiseHandSettings((prevSettings) => ({
      ...prevSettings,
      handRaise: false,
      raisedHands: [],
    }));
    setIsBlocking(false);
    if (isBroadcasting) {
      stopBroadcast();
    }

    try {
      const eventPayload = {
        roomId: stageInfo?.current?.chatRoomArn,
        eventName: "app:CLASS_ENDED",
        eventAttributes: { userId: username },
      };

      // ── Host: send CLASS_ENDED BEFORE disconnecting / deleting the stage ──
      // The chat event must reach non-owners while they are still connected.
      // Previously CLASS_ENDED was sent in parallel with deleteStage(), so the
      // stage could be torn down before the event was delivered, leaving
      // participants stranded without a redirect to the dashboard.
      if (isStageOwner) {
        // 1. Notify all non-owners that the class has ended
        try {
          await sendChatEvent(eventPayload);
        } catch (err) {
          console.error("Failed to send CLASS_ENDED event:", err);
        }

        // Small delay so the chat event propagates to connected clients
        await new Promise((r) => setTimeout(r, 500));

        // 2. Stop recording / screen share while stage is still alive
        if (recodingEnabled) {
          setRecordingEnabled(false);
        }
        if (screenShareActive) {
          toggleScreenSharing();
        }
      }

      // Non-owner participants with BOTH audio and video errors are
      // invisible to the IVS SDK on the host (zero published streams →
      // STAGE_PARTICIPANT_LEFT never fires).  Only in this case must the
      // participant explicitly send USER_LEAVE via chat.  When at least
      // one device works, the host detects the leave through the SDK.
      if (!isStageOwner && localAudioDeviceError && localVideoDeviceError
        && stageInfo?.current?.chatRoomArn) {
        try {
          await sendChatEvent({
            roomId: stageInfo.current.chatRoomArn,
            eventName: "app:USER_LEAVE",
            eventAttributes: { leftUsername: username },
          });
        } catch (err) {
          console.error("Failed to send USER_LEAVE before disconnect:", err);
        }
      }

      // 3. Disconnect & leave — order depends on role.
      //
      //    HOST: disconnectStage FIRST so the backend forcibly removes the
      //    host from AWS before the SDK leave.  This ensures all remaining
      //    participants get proper disconnect signals and route to the
      //    dashboard before deleteStage tears down the infrastructure.
      //
      //    NON-HOST: leaveStage FIRST so the SDK cleanly closes the
      //    WebRTC session.  If disconnectStage runs first, AWS removes the
      //    participant server-side but the token stays valid — the SDK
      //    auto-reconnects before stage.leave() executes, creating a ghost
      //    that persists in other participants' lists.
      if (isStageOwner) {
        await disconnectStage({
          groupId: stageGroupId,
          userId: username,
          participantId: participantId,
          reason: "Exit",
        });
        await leaveStage(username, participantId);
      } else {
        await leaveStage(username, participantId);
        await disconnectStage({
          groupId: stageGroupId,
          userId: username,
          participantId: participantId,
          reason: "Exit",
        });
      }

      // 4. Host-only: clean up backend resources (stage, session, meeting)
      if (isStageOwner) {
        await Promise.all([
          endSession(sessionId),
          deleteStage({ groupId: stageGroupId }),
          updateScheduledMeeting({
            sessionId,
            status: "ended",
          }),
        ]);
      }

      setParticipantToken("");
      setParticipantId("");
      setIsStageOwner(false);

      setSessionId("");
      setSessionStartTime("");
      localStorage.removeItem(
        sessionId
          ? `${sessionId}_raiseHandSettings`
          : `${extractSessionIdFromUrl()}_raiseHandSettings`
      );

      isAttemptingToNavigate ? confirmNavigation() : navigate("/");

      setIsBlocking(false);
    } catch (error) {
      console.error("Failed to leave stage:", error);
    } finally {
      setLeavingStage(false);
      setIsBlocking(false);
    }
  }, [
    stageJoined,
    isStageOwner,
    setParticipantToken,
    sessionId,
    isBroadcasting,
    isAttemptingToNavigate,
    recodingEnabled,
    screenShareActive,
  ]);

  useEffect(() => {
    if (isBlocking && isAttemptingToNavigate) {
      openDialog({
        header: "Are you absolutely sure?",
        description: `Your class is currently active. Exiting now will ${isStageOwner
            ? " terminate the class for everyone."
            : " remove you from the class session."
          }`,
        content: (
          <ConfirmDialog
            onConfirm={handleLeaveStage}
            onCancel={cancelNavigation}
          />
        ),
      });
      return;
    }
  }, [isBlocking, isAttemptingToNavigate]);

  // Handle screen share events - send only one event based on annotation mode
  const previousScreenShareState = useRef({ active: false, annotated: false });

  useEffect(() => {
    const currentState = {
      active: screenShareActive,
      annotated: screenShareAnnotationActive
    };

    const prevState = previousScreenShareState.current;

    // Screen share just started
    if (currentState.active && !prevState.active && !activeScreenSharer) {
      if (currentState.annotated) {
        // Send annotation event only
        handleSendStartAnnotationEvent();
      } else {
        // Send regular screen share event
        handleSendStartScreenShareEvent();
      }
    }
    // Screen share stopped
    else if (!currentState.active && prevState.active && activeScreenSharer) {
      if (prevState.annotated) {
        // Send stop annotation event only
        handleSendStopAnnotationEvent();
      } else {
        // Send stop regular screen share event
        handleSendStopScreenShareEvent();
      }
    }
    // Annotation mode toggled while screen sharing
    else if (currentState.active && prevState.active && currentState.annotated !== prevState.annotated) {
      if (currentState.annotated) {
        // Switched to annotation mode
        handleSendStopScreenShareEvent();
        handleSendStartAnnotationEvent();
      } else {
        // Switched from annotation to regular
        handleSendStopAnnotationEvent();
        handleSendStartScreenShareEvent();
      }
    }

    // Update previous state
    previousScreenShareState.current = currentState;
  }, [screenShareActive, screenShareAnnotationActive, activeScreenSharer, handleSendStartScreenShareEvent, handleSendStopScreenShareEvent, handleSendStartAnnotationEvent, handleSendStopAnnotationEvent]);

  // Reset annotation mode when screen sharing stops
  useEffect(() => {
    if (!activeScreenSharer && screenShareAnnotationActive) {
      setScreenShareAnnotationActive(false);
      previousScreenShareState.current = { active: false, annotated: false };
    }
  }, [activeScreenSharer, screenShareAnnotationActive, setScreenShareAnnotationActive]);


  useEffect(() => {
    if (!cameraActive) return;
    parseInt(vbgIndex) > -1
      ? enableVirtualBg(
        Object.values(backgrounds)[vbgIndex === 999 ? 1 : vbgIndex],
        vbgIndex === 999,
        "full"
      )
      : disableVirtualBg();
  }, [vbgIndex]);

  const handleScreenShareParticipant = useCallback((id) => {
    setActiveScreenSharerId(id || null);
  }, []);

  const toggleChatPanel = useCallback(() => {
    setChatPanelOpen((prev) => !prev);
  }, []);

  // Handlers
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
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
          <Button variant="outline" onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              closeDialog();
              handleLeaveStage();
            }}
          >
            {isStageOwner ? "Yes, End Stream" : "Yes, Leave Stream"}
          </Button>
        </>
      ),
    });
    return;
  };

  // Handle fullscreen toggle
  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      // Enter fullscreen
      if (
        videoContainerRef.current &&
        videoContainerRef.current.requestFullscreen
      ) {
        videoContainerRef.current
          .requestFullscreen()
          .then(() => setIsFullScreen(true))
          .catch((err) =>
            console.error("Error attempting to enable fullscreen:", err)
          );
      }
    } else {
      // Exit fullscreen
      document
        .exitFullscreen()
        .then(() => setIsFullScreen(false))
        .catch((err) =>
          console.error("Error attempting to exit fullscreen:", err)
        );
    }
  };

  // Add fullscreen change event listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    localVirtualVideoStreamRef.current = virtualBgEnabled
      ? virtualBgStream
      : null;

    if (virtualBgEnabled && virtualBgStream) {
      const [screenTrack] = virtualBgStream.getVideoTracks();
      localVirtualVideoStageStreamRef.current =
        createScreenShareStageStream(screenTrack);
    }
  }, [virtualBgStream, virtualBgEnabled, localVideoStreamRef.current]);

  // Debounce ref for device error event — audio and video errors may be set at
  // different times (separate async calls), so we wait 500ms for both to settle
  // before sending a single consolidated event. This prevents the host from
  // receiving a partial event (e.g. hasAudioError=true, hasVideoError=false)
  // followed immediately by the correct one.
  const deviceErrorTimerRef = useRef(null);

  useEffect(() => {
    const hasDeviceError = localAudioDeviceError || localVideoDeviceError;

    if (!hasDeviceError) return;

    // Clear any pending timer so we always send with the latest state
    if (deviceErrorTimerRef.current) {
      clearTimeout(deviceErrorTimerRef.current);
    }

    deviceErrorTimerRef.current = setTimeout(() => {
      if (stageInfo?.current?.chatRoomArn) {
        unableToAccessAudioVideo(username, localAudioDeviceError, localVideoDeviceError);
      }

      if (isInitializeComplete) {
        if (localAudioDeviceError && localVideoDeviceError) {
          toast.warning("Camera and microphone access denied. Both devices have been disabled.", {
            duration: 5000,
            position: "top-center"
          });
          if (!micMuted) handleMicMute(true);
          if (cameraActive) handleCameraMute(true);
        } else if (localVideoDeviceError) {
          toast.warning("Camera access denied. Camera has been disabled. You can still participate with audio.", {
            duration: 5000,
            position: "top-center"
          });
          if (cameraActive) handleCameraMute(true);
        } else if (localAudioDeviceError) {
          toast.warning("Microphone access denied. Microphone has been disabled. You can still participate with video.", {
            duration: 5000,
            position: "top-center"
          });
          if (!micMuted) handleMicMute(true);
        }
      }
    }, 500);

    return () => {
      if (deviceErrorTimerRef.current) {
        clearTimeout(deviceErrorTimerRef.current);
      }
    };
  }, [isInitializeComplete, stageInfo?.current?.chatRoomArn, localAudioDeviceError, localVideoDeviceError, username]);

  const unableToAccessAudioVideo = async (userId, hasAudioError = false, hasVideoError = false) => {
    const eventPayload = {
      eventName: "app:AUDIO_VIDEO_CONNECTION_ISSUE",
      eventAttributes: {
        userId: userId,
        hasAudioError: String(hasAudioError),
        hasVideoError: String(hasVideoError),
      },
      roomId: stageInfo?.current?.chatRoomArn,
    };
    try {
      const response = await sendChatEvent(eventPayload);
      return response;
    } catch (error) {
      console.error("Error sending audio video connection issue event", error);
    }
  };

  const handleTitleTabChange = (tab) => {
    setActiveTitleTab(tab);
    setIsSidebarOpen(tab !== "poll" && tab !== "whiteboard");
  };

  const handleActivePoll = (poll) => {
    setShowPollNotification(true);
  };

  const handleShowPollQuiz = () => {
    setActiveTitleTab("poll");
    setIsSidebarOpen(false);
  };

  const getDisplayedParticipants = () => {
    if (activeScreenSharer || whiteboardActive) {
      return remoteParticipants?.filter(
        (participant) =>
          participant.userId === extractPrefix(activeScreenSharer.userId)
      );
    } else {
      return participants?.filter(
        (participant) => participant.userId === username
      );
    }
  };

  // if (isInitializeComplete && (localAudioDeviceError || localVideoDeviceError))
  //   return <CameraMicAccessError />;

  const localActiveScreenSharer = participants.find(
    (each) =>
      each.attributes.role === "SCREEN_SHARE" && each.streams?.length > 0
  );
  // Filter out SCREEN_SHARE participants and deduplicate by username (keep most recent by created_timestamp)
  const remoteParticipantsData = participants
    .filter((each) => each.attributes.role !== "SCREEN_SHARE")
    .reduce((acc, participant) => {
      const username = participant.username || participant.userId;
      if (!username) {
        acc.push(participant);
        return acc;
      }

      const existingIndex = acc.findIndex((p) => (p.username || p.userId) === username);
      if (existingIndex === -1) {
        acc.push(participant);
      } else {
        const existing = acc[existingIndex];
        const existingTimestamp = existing.attributes?.created_timestamp
          ? new Date(existing.attributes.created_timestamp).getTime()
          : 0;
        const currentTimestamp = participant.attributes?.created_timestamp
          ? new Date(participant.attributes.created_timestamp).getTime()
          : 0;

        // Keep the participant with the most recent created_timestamp
        if (currentTimestamp > existingTimestamp) {
          acc[existingIndex] = participant;
        }
      }
      return acc;
    }, []);

  // Find teacher participant using sessionInfo.host
  // If multiple participants match the host ID, select the one with the most recent created_timestamp
  const teacherParticipant = useMemo(() => {
    if (!sessionInfo?.host || !participants?.length) {
      return null;
    }

    // Find all participants that match the host ID (could be userId or username)
    const hostMatches = participants.filter((participant) => {
      return (
        participant.userId === sessionInfo.host ||
        participant.username === sessionInfo.host ||
        participant.id === sessionInfo.host
      );
    });

    if (hostMatches.length === 0) {
      return null;
    }

    // If multiple matches, select the one with the most recent created_timestamp
    if (hostMatches.length > 1) {
      return hostMatches.reduce((latest, current) => {
        const latestTimestamp = latest.attributes?.created_timestamp
          ? new Date(latest.attributes.created_timestamp).getTime()
          : 0;
        const currentTimestamp = current.attributes?.created_timestamp
          ? new Date(current.attributes.created_timestamp).getTime()
          : 0;
        return currentTimestamp > latestTimestamp ? current : latest;
      }, hostMatches[0]);
    }

    return hostMatches[0];
  }, [sessionInfo?.host, participants]);

  // Host is ALWAYS the primary participant (center main view) for everyone
  const primaryParticipant = teacherParticipant ? [teacherParticipant] : [];

  // Ensure participantInfo is unique and does not include the host
  const hostId = primaryParticipant[0]?.id;
  const participantInfo = participants.filter((participant, index, self) => {
    // Skip if participant is already used as host
    if (participant.id === hostId) {
      return false;
    }
    // Ensure unique entries based on userId
    const isUnique = self.findIndex((p) => p.userId === participant.userId) === index;
    return isUnique;
  });

  // Calculate unique participants for pagination (same logic as ParticipantsGridView)
  const uniqueParticipants = useMemo(() => {
    return (
      participants?.filter(
        (participant, index, array) =>
          index ===
          array.findIndex(
            (p) =>
              p.participant?.id === participant.participant?.id &&
              p.userId === participant.userId && p.attributes.role.toLowerCase() !== "screen_share"
          )
      ) || []
    );
  }, [participants]);

  const isUserModerator = (userId) => {
    return (
      moderatorsListRef?.current?.includes(userId) || userId === stageOwner
    );
  };

  if (isSessionInfoLoading) {
    return <Loader text="Loading session details..." />;
  }

  return (
    <>
      <div className="h-screen w-screen flex flex-col bg-gradient-to-b from-zinc-400 to-orange-300/50 overflow-hidden">
         <TitleBar
            isFullScreen={isFullScreen}
            streamTitle={sessionInfo?.topic || "Stage"}
            onEndStream={!parentId ? handleEndStreamClick : () => { }}
            activeTitleTab={activeTitleTab}
            setActiveTitleTab={handleTitleTabChange}
            setIsSidebarOpen={setIsSidebarOpen}
            // organizer={{ name: stageInfo?.current?.ownerName || organizer.name, role: stageInfo?.current?.ownerRole || organizer.role }}
            participants={participants}
            handleCopyLink={handleCopyLink}
            isCopied={isCopied}
            toggleFullScreen={toggleFullScreen}
            isSidebarOpen={isSidebarOpen}
            isScreenShareActive={!!activeScreenSharer || screenShareActive}
            elapsedTime={elapsedTime}
          />
           {/* Recording Indicator */}
          {isRecordingInProgress && (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="absolute top-19 left-10 z-50 bg-red-400 rounded-full shadow-lg flex items-center justify-center cursor-pointer">
                  <div className="w-3 h-3 rounded-full bg-red-500 animate-ping"></div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>Recording in progress</p>
              </TooltipContent>
            </Tooltip>
          )}
           {/* Poll Notification */}
          {showPollNotification && (
            <PollNotification
              title="Poll Available"
              message={
                isModerator
                  ? "The poll is now live for participants. You can view the results in the poll tab."
                  : "Based on the discussion, we've generated a poll for you. Please take a moment to answer it."
              }
              onClose={() => setShowPollNotification(false)}
              onAction={handleShowPollQuiz}
              actionText={isModerator ? "View Poll Results" : "Take Poll Now"}
              autoClose={15000} // 15 seconds
            />
          )}
           <div className={cn("flex-1 flex min-h-0 mx-4")}>
             {/* Video Area */}
            <div
              ref={videoContainerRef}
              className={cn(
                "flex-1 h-[calc(100vh-65px)] relative overflow-hidden bg-black",
                isFullScreen && "rounded-none",
                activeTitleTab === "poll" ? "hidden" : ""
              )}
            >
               <Toaster />
               {!!activeScreenSharer || !!whiteboardActive ? (
                <>
              <ParticipantsListView
                participants={remoteParticipants}
                rawPWidth={rawPWidth}
                rawPHeight={rawPHeight}
                isInitializeComplete={isInitializeComplete}
                containerRef={pContainerRef}
              />
              <ScreenSharingView
                activeScreenSharer={localActiveScreenSharer ?? activeScreenSharer}
                rawSWidth={rawSWidth}
                rawSHeight={rawSHeight}
                isInitializeComplete={isInitializeComplete}
                containerRef={sContainerRef}
                whiteboarding={whiteboardActive}
                noteboarding={noteboardActive}
              />
            </>
               ) : (
                    <ParticipantsGridView
                      stageJoined={stageJoined}
                      uniqueParticipants={uniqueParticipants}
                      isInitializeComplete={isInitializeComplete}
                      activeTitleTab={activeTitleTab}
                    />
                  )
                } 
                 {isFullScreen && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-4 right-4 h-8 w-8 bg-black/20 hover:bg-black/40 text-white"
                  onClick={toggleFullScreen}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}       
            </div>
            <div
              className={cn(
                "bg-background backdrop-blur-sm flex-1 flex min-h-0 h-[calc(100vh-65px)] overflow-y-auto",
                activeTitleTab === "poll" ? "" : "hidden"
              )}
            >
              <DisplayPoll
                setActivePoll={handleActivePoll}
                setActiveTitleTab={(tab) => {
                  setActiveTitleTab(tab);
                  setIsSidebarOpen(true);
                }}
                chatRoom={chatRoom}
                sessionDetails={chatSessionDetails}
                moderator={isModerator}
              />
              {/* Host Video PIP - Always visible in Poll tab */}
              {isPipVisible && (
                <PipVideo
                  participants={getDisplayedParticipants()}
                  onClose={() => setIsPipVisible(false)}
                />
              )}
            </div>
            {/* Right Sidebar - Hidden in fullscreen or when Content tab is active */}
            <div
              data-testid="right-sidebar-container"
              className={cn(
                "transition-opacity duration-300", // Smooth transition
                isSidebarOpen && !isFullScreen
                  ? "opacity-100 visible"
                  : "opacity-0 invisible pointer-events-none"
              )}
            >
              <RightSidebar
                isSidebarOpen={isSidebarOpen}
                setIsSidebarOpen={setIsSidebarOpen}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                participants={participants}
                stageInfo={stageInfo}
                handleLeaveStage={handleLeaveStage}
                handleRemoveUser={handleRemoveUser}
                isStageOwner={isStageOwner}
                stageJoined={stageJoined}
                handleMetadataInBroadcast={handleMetadataInBroadcast}
                handleScreenShareParticipant={handleScreenShareParticipant}
                setWhiteboardActive={setWhiteboardActive}
                chatPanelOpen={chatPanelOpen}
                toggleChatPanel={toggleChatPanel}
                mode={
                  stageInfo?.current?.isStageBroadcast === true
                    ? "HYBRID"
                    : "CLASS"
                }
                handleCopyLink={handleCopyLink}
                setChatRoomData={setChatRoom}
                setIsModerator={setIsModerator}
                setChatSessionDetails={setChatSessionDetails}
                setIsRecordingInProgress={setIsRecordingInProgress}
                setActiveTitleTab={setActiveTitleTab}
                activeTitleTab={activeTitleTab}
                setScreenShareAnnotationActive={setScreenShareAnnotationActive}
              />
          </div>
            </div>
        {activeTitleTab === "stream" && (
            <StageControls
              leavingStage={leavingStage}
              handleLeaveStage={handleLeaveStage}
              shouldUseAudioOnly={shouldUseAudioOnly}
              networkQuality={networkQuality}
              isBroadcasting={isBroadcasting}
              handleStartBroadcast={handleStartBroadcast}
              handleStopBroadcast={handleStopBroadcast}
              activeScreenSharer={activeScreenSharer}
              toggleChatPanel={toggleChatPanel}
              setActiveTab={(e) => {
                setActiveTab(e);
                setIsSidebarOpen(true);
              }}
              handleFullScreen={toggleFullScreen}
              setActiveTitleTab={setActiveTitleTab}
              stageJoined={stageJoined}
              participants={uniqueParticipants}
              localAudioDeviceError={localAudioDeviceError}
              localVideoDeviceError={localVideoDeviceError}
            />
          )}
      </div>
    </>
  );
}
