import { useState, useRef, useContext, useEffect } from "react";
import Strategy, {
  createScreenShareStageStream,
  createAudioStageStream,
} from "../utils/StageStrategy.js";
import {
  Stage,
  StageConnectionState,
  StageEvents,
  SubscribeType,
} from "amazon-ivs-web-broadcast";
import { UserSettingsContext } from "../providers/UserSettingsContext";
import { createParticipantToken } from "../api/stage";
import { useAuth } from "src/providers/AuthTokenProvider.js";

export async function getScreenshare() {
  return navigator.mediaDevices.getDisplayMedia({
    video: { width: { max: 1280 }, height: { max: 720 } },
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
}

export default function useScreenshareStage() {
  const [screenshareStageJoined, setScreenshareStageJoined] = useState(false);
  const [screenshare, setScreenshare] = useState(undefined);
  const [screenshareReady, setScreenshareReady] = useState(false);
  const [screenshareAudio, setScreenshareAudio] = useState(undefined);
  const { stageGroupId } = useContext(UserSettingsContext);
  const { user } = useAuth();
  const username = user?.name;
  const setScreenShareActiveFnRef = useRef(null);
  const screenshareAnnotationModeRef = useRef(false);

  const stageRef = useRef(undefined);
  const strategyRef = useRef(
    new Strategy(undefined, undefined, SubscribeType.AUDIO_VIDEO)
  );

  useEffect(() => {
    if (screenshare) {
      const screenShareStageStream = createScreenShareStageStream(screenshare);
      if(screenshareAudio) {
        const audioMediaStream = new MediaStream([screenshareAudio]);
        const screenShareAudioStageStream = createAudioStageStream(audioMediaStream);
        strategyRef.current.updateMedia(screenShareAudioStageStream, screenShareStageStream);
      } else {
        strategyRef.current.updateMedia(undefined, screenShareStageStream);
      }
      if (stageRef.current && typeof stageRef.current.refreshStrategy === 'function' && screenshareStageJoined) {
        stageRef.current.refreshStrategy();
        screenshare.onended = unpublishScreenshare;

        if(screenshareAudio) {
          screenshareAudio.onended = unpublishScreenshare;
        }
        
        // Wait for track to be ready before allowing annotation
        if (screenshare.readyState === 'live') {
          setScreenshareReady(true);
        } else {
          screenshare.addEventListener('unmute', () => {
            setScreenshareReady(true);
          }, { once: true });
        }
      }
    } else {
      setScreenshareReady(false);
    }
  }, [screenshare, screenshareStageJoined, screenshareAudio]);

  const handleConnectionStateChange = (state) => {
    if (state === StageConnectionState.CONNECTED) {
      setScreenshareStageJoined(true);
    } else if (state === StageConnectionState.DISCONNECTED) {
      setScreenshareStageJoined(false);
    }
  };

  async function createTokenFn() {
    const { result } = await createParticipantToken({
      stageId: stageGroupId,
      userId: `${username}-screen`,
      attributes: {
        role: "SCREEN_SHARE",
      },
    });
    return result.token.token;
  }

  function unpublishScreenshare() {
    if (stageRef.current) {
      stageRef.current.leave();
      screenshare?.stop();
      screenshareAudio?.stop();
      setScreenshare(undefined);
      setScreenshareReady(false);
      screenshareAnnotationModeRef.current = false;
      setScreenshareAudio(undefined);
      if (setScreenShareActiveFnRef.current) {
        setScreenShareActiveFnRef.current(false);
      }
    }
  }

  async function publishScreenshare(setScreenShareActive, isAnnotationMode = false) {
    const token = await createTokenFn();
    if (!token) {
      alert("Please enter a token to join a stage");
      return null;
    }
    setScreenShareActiveFnRef.current = setScreenShareActive;
    screenshareAnnotationModeRef.current = isAnnotationMode;
    
    try {
      const getScreenshare2 = await getScreenshare();
      const getScreenshareAudio = getScreenshare2.getAudioTracks()[0];
      const screenshareVideo = getScreenshare2.getVideoTracks()[0];
      setScreenshare(screenshareVideo);
      setScreenshareAudio(getScreenshareAudio);
      const stage = new Stage(token, strategyRef.current);
      stage.on(
        StageEvents.STAGE_CONNECTION_STATE_CHANGED,
        handleConnectionStateChange
      );
      stageRef.current = stage;
      await stageRef.current.join();
      setScreenShareActive(true);
      screenshareVideo.onended = unpublishScreenshare;
      if(getScreenshareAudio) {
        getScreenshareAudio.onended = unpublishScreenshare;
      }
      
      return { track: screenshareVideo, isAnnotationMode };
    } catch (err) {
      console.error(`Error joining screenshare stage: ${err.message}`);
      return null;
    }
  }

  return { 
    publishScreenshare, 
    screenshareStageJoined, 
    unpublishScreenshare,
    screenshareReady,
    screenshareAnnotationModeRef
  };
}