import { useContext, useEffect, useRef, useState, useCallback } from "react";
import { LocalMediaContext } from "../providers/LocalMediaContext";
import { StageContext } from "../providers/StageContext";
import { VirtualBackgroundContext } from "../providers/VirtualBackgroundContext";
import { createScreenShareStageStream } from "../utils/StageStrategy";
import { UserSettingsContext } from "../providers/UserSettingsContext";
import { AnnotationContext } from "../providers/AnnotationContext";
import { sendChatEvent } from "../api/channel";
import { backgrounds } from "../constants";
import { ScreenShareContext } from "../providers/ScreenshareContext";
import { useAuth } from "../providers/AuthTokenProvider";
import { toast } from "sonner"

function useStageLayout() {
  const {
    localStageAudioStreamRef,
    localStageVideoStreamRef,
    localVirtualVideoStageStreamRef,
  } = useContext(LocalMediaContext);

  const { virtualBgEnabled, virtualBgStream, disableVirtualBg, enableVirtualBg } = useContext(
    VirtualBackgroundContext
  );
  const {
    cameraActive,
    setCameraActive,
    micMuted,
    setMicMuted,
    stageInfo,
    activeScreenSharerId,
    vbgIndex,
      } = useContext(UserSettingsContext);
  const { user } = useAuth();
  const username = user?.name;
  const { stageJoined, stageRef, strategyRef, localParticipant, stageInfo: stageContextInfo } =
    useContext(StageContext);
  const { publishScreenshare, unpublishScreenshare, screenshareReady } =
    useContext(ScreenShareContext);
  const { annotationStream } = useContext(AnnotationContext);
  const [screenShareActive, setScreenShareActive] = useState(false);
  const [whiteboardActive, setWhiteboardActive] = useState(false);
  const localVideoStream = useRef();
  const [noteboardActive, setNoteboardActive] = useState(false);
  const [spotlightParticipant, setSpotlightParticipant] = useState(false);
  const [screenShareAnnotationActive, setScreenShareAnnotationActive] = useState(false);
  const { localVideoStreamRef } = useContext(LocalMediaContext);
  const screenshareAnnotationPendingRef = useRef(false);
  const pendingAnnotationEnable = useRef(false);

  useEffect(() => {
    const [screenTrack] = annotationStream?.getVideoTracks();

    localVideoStream.current = createScreenShareStageStream(screenTrack);

    if (!stageRef.current || !stageJoined) return;

    const getActiveStream = () => {
      // When camera is OFF, remove video from the strategy entirely so the
      // SDK stops publishing video frames.  This is critical when VB is
      // enabled because the canvas pipeline continues producing frames even
      // after setMuted(true), so the SDK never natively propagates
      // videoStopped to late-joining subscribers.
      if (cameraActive === false) return null;

      // if (screenShareActive) {
      //   return localStageScreenShareStreamRef.current;
      // }

      if (whiteboardActive || noteboardActive) {
        return activeScreenSharerId === localParticipant?.id
          ? localVideoStream.current
          : virtualBgEnabled
            ? localVirtualVideoStageStreamRef.current
            : localStageVideoStreamRef.current;
      }

      return virtualBgEnabled && virtualBgStream
        ? localVirtualVideoStageStreamRef.current
        : localStageVideoStreamRef.current;
    };

    const activeStream = getActiveStream();

    strategyRef.current?.updateMedia(
      localStageAudioStreamRef.current,
      activeStream
    );

    if (stageRef.current && typeof stageRef.current.refreshStrategy === 'function') {
      stageRef.current.refreshStrategy();
    }
  }, [
    stageJoined,
    screenShareActive,
    whiteboardActive,
    virtualBgEnabled,
    virtualBgStream,
    noteboardActive,
    cameraActive,
    localStageAudioStreamRef,
    localStageVideoStreamRef,
    activeScreenSharerId,
    localParticipant,
  ]);

  // Effect to handle annotation stream updates
  useEffect(() => {
    // Guard against undefined annotationStream or missing video tracks
    if (!annotationStream?.getVideoTracks) {
      return;
    }

    const videoTracks = annotationStream.getVideoTracks();
    if (!videoTracks?.length) {
      return;
    }

    const [screenTrack] = videoTracks;

    localVideoStream.current = createScreenShareStageStream(screenTrack);

    if (!stageRef.current || !stageJoined) return;

    const getActiveStream = () => {
      // Must respect cameraActive here too — otherwise this effect
      // re-enables video after the primary effect already disabled it,
      // creating an infinite enabled↔disabled loop.
      if (cameraActive === false) return null;

      if (whiteboardActive || noteboardActive) {
        return activeScreenSharerId === localParticipant?.id
          ? localVideoStream.current
          : virtualBgEnabled && localVirtualVideoStageStreamRef?.current
            ? localVirtualVideoStageStreamRef.current
            : localStageVideoStreamRef?.current;
      }

      return virtualBgEnabled && localVirtualVideoStageStreamRef?.current
        ? localVirtualVideoStageStreamRef.current
        : localStageVideoStreamRef?.current;
    };

    const activeStream = getActiveStream();

    if (strategyRef.current && activeStream) {
      strategyRef.current.updateMedia(
        localStageAudioStreamRef?.current,
        activeStream
      );
      if (stageRef.current && typeof stageRef.current.refreshStrategy === 'function') {
        stageRef.current.refreshStrategy();
      }
    }
  }, [
    stageJoined,
    screenShareActive,
    whiteboardActive,
    virtualBgEnabled,
    virtualBgStream,
    noteboardActive,
    cameraActive,
    localStageAudioStreamRef,
    localStageVideoStreamRef,
    activeScreenSharerId,
    localParticipant,
    annotationStream,
  ]);

  // useEffect(() => {
  //   whiteboardActive && startScreenSharing();
  // }, [whiteboardActive]);

  const handleMicMute = async (skipEventSending = false) => {
    if (localStageAudioStreamRef.current) {
      const newMutedState = !micMuted;
      localStageAudioStreamRef.current?.setMuted(newMutedState);
      setMicMuted(newMutedState);
      // Send chat event to notify other participants about audio toggle
      // Skip event sending when called from event handler to prevent infinite loops
      if (!skipEventSending) {
        try {
          await sendChatEvent({
            roomId: stageInfo?.current?.chatRoomArn,
            eventName: "app:USER_AUDIO_TOGGLE",
            eventAttributes: {
              userId: username,
              isMuted: String(newMutedState),
              displayName: username
            },
          });
        } catch (error) {
          console.error("Failed to send USER_AUDIO_TOGGLE event:", error?.message);
        }
      }
    }
  };

  const handleCameraMute = async (skipEventSending = false) => {
    if (localStageVideoStreamRef.current) {
      // localVideoStreamRef.current?.setMuted(cameraActive);
      virtualBgEnabled && virtualBgStream
        ? localVirtualVideoStageStreamRef?.current?.setMuted(cameraActive)
        : localStageVideoStreamRef.current?.setMuted(cameraActive);
      setCameraActive(!cameraActive);

      // Only re-enable virtual background when turning camera back ON and virtual bg was enabled
      if (!cameraActive && virtualBgEnabled && vbgIndex !== -1) {
        enableVirtualBg(
          Object.values(backgrounds)[vbgIndex === 999 ? 1 : vbgIndex],
          vbgIndex === 999,
          vbgIndex === 999 ? "full" : "none"
        );
      }
      if (!skipEventSending) {
        try {
          await sendChatEvent({
            roomId: stageInfo?.current?.chatRoomArn,
            eventName: "app:USER_VIDEO_TOGGLE",
            eventAttributes: {
              userId: username,
              isCameraOff: String(cameraActive), // previous active -> now off
            displayName: username
          }
          });
        } catch (error) {
        console.error("Failed to send USER_VIDEO_TOGGLE event:", error?.message);
        }
    }
  };
}

  const stopScreenSharing = async () => {
    setWhiteboardActive(false);
    setNoteboardActive(false);
    setScreenShareAnnotationActive(false); // Reset annotation mode when screen sharing stops
    screenshareAnnotationPendingRef.current = false;
    unpublishScreenshare()
  };

  const startScreenSharing = async () => {
    try {
      await publishScreenshare(setScreenShareActive, false);
    } catch (error) {
      toast.error("Screen Sharing Failed");
    }
  };

  const toggleScreenSharing = async () => {
    if (screenShareActive) {
      await stopScreenSharing();
    } else {
      await startScreenSharing();
    }
  };

  const toggleWhiteboarding = useCallback(async () => {
    const eventPayload = {
      roomId: stageInfo?.current?.chatRoomArn,
      eventName: whiteboardActive
        ? "app:WHITEBOARD_STOPPED"
        : "app:WHITEBOARD_STARTED",
      eventAttributes: {
        userId: username,
        screenSharer: localParticipant?.id,
      },
    };
    try {
      await sendChatEvent(eventPayload);
    } catch (error) {
      console.log("sendChatEventError", error);
    }
    setWhiteboardActive(!whiteboardActive);
  }, [localParticipant, username, whiteboardActive]);

  const toggleNoteBoarding = () => {
    setNoteboardActive(!noteboardActive);
    setScreenShareActive(!screenShareActive);
  };

  // Activate annotation mode when screenshare is ready
  useEffect(() => {
    if (screenshareReady && screenshareAnnotationPendingRef.current && screenShareActive) {
      setScreenShareAnnotationActive(true);
      screenshareAnnotationPendingRef.current = false;
    }
  }, [screenshareReady, screenShareActive]);

  return {
    screenShareActive,
    toggleScreenSharing,
    whiteboardActive,
    setWhiteboardActive,
    toggleWhiteboarding,
    handleMicMute,
    handleCameraMute,
    toggleNoteBoarding,
    noteboardActive,
    screenShareAnnotationActive,
    setScreenShareAnnotationActive,
  };
}

export default useStageLayout;