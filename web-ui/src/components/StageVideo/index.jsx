import { Mic, MicOff, Crown } from "lucide-react";
import { useEffect, useRef, useState, useContext } from "react";
import {
  Stage,
  StageConnectionState,
  StageEvents,
  StreamType,
} from "amazon-ivs-web-broadcast";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import useDeviceType from "../../hooks/useDeviceType";
import ProfilePictureWithGlow from "../ProfilePictureWithGlow";
import { sendChatEvent } from "../../api/channel";
import { StageContext } from "../../providers/StageContext";
import { useAuth } from "src/providers/AuthTokenProvider";

const Video = ({
  className,
  participant,
  streamsToDisplay,
  username,
  participantSize,
  isHost = false,
  mainDivClassName = "",
  subDivClassName = "",
  localParticipant = false,
  participantGlowSize = 27,
}) => {
  const { micMuted, cameraActive, localVideoMirror, isStageOwner, sessionId } =
    useContext(UserSettingsContext);
  const { localStageAudioStreamRef } = useContext(LocalMediaContext);
  const { stageInfo, chatRoomArn } = useContext(StageContext);
  const pendingSpeakRef = useRef(false); // track if we tried to send before ARN available
  const { user } = useAuth();

  const videoStream = streamsToDisplay.find(
    (stream) => stream.streamType === StreamType.VIDEO
  );
  const audioStream = streamsToDisplay.find(
    (stream) => stream.streamType === StreamType.AUDIO
  );

  const { audioMuted, videoStopped, isLocal } = participant;
  const [isTalking, setisTalking] = useState(false);
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  useEffect(() => {
    
    if (videoRef.current && videoStream) {
      const stream = new MediaStream([videoStream.mediaStreamTrack]);
      videoRef.current.srcObject = stream;
      
    }
  }, [videoRef, videoStream]);

  // Simple per-participant SPEAK timing state (continuous talking >= threshold)
  const SPEAK_THRESHOLD_MS = 200; // continuous talking duration required
  // No reset behavior: after first SPEAK we keep hasSentSpeak true for remainder of session.
  const talkingStateRef = useRef({
    startTs: null,
    hasSentSpeak: false,
    lastTalking: false,
    lastChangeTs: performance.now(),
    lastPeriodicSpeakTs: null // track last time we sent a periodic SPEAK refresh
  });
  // Debug throttling refs
  const vadTraceRef = useRef({ lastTraceTs: 0 });
  const talkingNoSendRef = useRef({ lastLogTs: 0, lastReason: null });

  // Track VAD instance to ensure proper cleanup
  const vadInstanceRef = useRef(null);

  // Track the actual audio track ID to prevent unnecessary recreations
  const lastAudioTrackIdRef = useRef(null);

  const sendSpeakEvent = async () => {
    const st = talkingStateRef.current;
    if(isStageOwner){
      return;
    }
    const roomId = chatRoomArn || stageInfo?.current?.chatRoomArn;
    if (!roomId) {
      console.warn("[SPEAK] Skipping send: chatRoomArn unavailable", { username, participantId: participant?.userId });
      // mark pending so we can retry once ARN appears
      pendingSpeakRef.current = true;
      return;
    }
    try {
    } catch (err) {
      console.error("❌ Failed to send SPEAK event", err);
    }
  };

  // Retry a pending SPEAK once chatRoomArn becomes available and user is still talking
  useEffect(() => {
    const currentAudioTrackId = audioStream?.mediaStreamTrack?.id;
    const instanceId = Math.random().toString(36).substr(2, 9);
    const isCurrentUser = participant?.userId === user?.name || username === user?.name;

    if (audioRef.current && audioStream) {
      audioRef.current.srcObject = new MediaStream([
        audioStream.mediaStreamTrack,
      ]);

    }
    const shouldCreateNewInstance = !vadInstanceRef.current || 
      (currentAudioTrackId && currentAudioTrackId !== lastAudioTrackIdRef.current);

    if (!shouldCreateNewInstance) {
      return;
    }

    if (vadInstanceRef.current) {
      vadInstanceRef.current.cleanup();
      vadInstanceRef.current = null;
    }

    lastAudioTrackIdRef.current = currentAudioTrackId;

    const startAudioProcessing = async () => {
      let audioStreamToUse = audioStream;
      let vadSource = 'stage_stream';

      if (localParticipant && isCurrentUser && !audioStream && localStageAudioStreamRef?.current) {
        audioStreamToUse = localStageAudioStreamRef.current;
        vadSource = 'local_microphone';
      }
      if (!audioRef.current || !audioStreamToUse) {
        return;
      }

      try {
        const audioContext = new window.AudioContext();
        await audioContext.audioWorklet.addModule(
          new URL("../../../public/vad-processor.js", import.meta.url)
        );

        const microphone = audioContext.createMediaStreamSource(
          new MediaStream([audioStreamToUse.mediaStreamTrack])
        );
        const vadNode = new AudioWorkletNode(audioContext, "vad-processor");

        vadNode.port.postMessage({
          type: 'setParticipantId',
          participantId: participant?.userId || username
        });

        vadInstanceRef.current = {
          instanceId,
          audioContext,
          microphone,
          vadNode,
          audioTrackId: currentAudioTrackId,
          cleanup: () => {
            if (vadNode) {
              vadNode.port.onmessage = null;
              vadNode.disconnect();
            }
            if (microphone) {
              microphone.disconnect();
            }
            if (audioContext && audioContext.state !== 'closed') {
              audioContext.close().catch(err => 
                  console.warn("Error closing audio context:", err)
                );
            }
          }
        };


        vadNode.port.onmessage = (event) => {
          const { isTalking } = event.data;
          const stBefore = { ...talkingStateRef.current };
          setisTalking(isTalking);
          const st = talkingStateRef.current;
          const now = performance.now();
          if (isTalking) {
            if (!st.lastTalking) {
              st.startTs = now;
              st.hasSentSpeak = false;
              st.lastChangeTs = now;
              st.lastPeriodicSpeakTs = null;

            } else if (!isStageOwner && !st.hasSentSpeak && st.startTs && (now - st.startTs >= SPEAK_THRESHOLD_MS) && isCurrentUser) {
              // continuous talking reached threshold (NON-HOST, CURRENT-USER ONLY)
              console.log("🗣️ [VAD_STATE] ThresholdReached -> sendSpeak", {
                elapsedFromStart: now - st.startTs,
                isStageOwner,
                username,
                threshold: SPEAK_THRESHOLD_MS,
                localParticipant,
                isCurrentUser,
                vadSource: audioStreamToUse === localStageAudioStreamRef?.current ? 'local_microphone' : 'stage_stream',
                willSendEvent: localParticipant && isCurrentUser,
                chatRoomAvailable: !!(chatRoomArn || stageInfo?.current?.chatRoomArn)
              });
              // Only send SPEAK event from localParticipant component of current user
              if (localParticipant && isCurrentUser) {
                console.log("📤 [SPEAK_EVENT] Sending SPEAK event to host", {
                  participantId: participant?.userId,
                  username,
                  vadSource: audioStreamToUse === localStageAudioStreamRef?.current ? 'local_microphone' : 'stage_stream',
                  elapsedFromStart: now - st.startTs,
                  chatRoomArn: chatRoomArn || stageInfo?.current?.chatRoomArn
                });
                sendSpeakEvent();
              } else {
                console.log("❌ [SPEAK_EVENT] NOT sending SPEAK event", {
                  participantId: participant?.userId,
                  username,
                  localParticipant,
                  isCurrentUser,
                  reason: !localParticipant ? 'not_local_participant' : 'not_current_user'
                });
              }
              st.hasSentSpeak = true;
              st.lastPeriodicSpeakTs = now; // initialize periodic timer after first SPEAK
              console.log("✅ [VAD_STATE] InitialSpeakSent", {
                lastPeriodicSpeakTs: st.lastPeriodicSpeakTs,
                eventSent: localParticipant && isCurrentUser,
                vadSource: audioStreamToUse === localStageAudioStreamRef?.current ? 'local_microphone' : 'stage_stream'
              });
            } else if (!isStageOwner && st.hasSentSpeak && st.lastPeriodicSpeakTs && (now - st.lastPeriodicSpeakTs >= 2000) && isTalking && isCurrentUser) {
              // periodic refresh every 2s ONLY while ACTIVELY speaking (NON-HOST, CURRENT-USER ONLY)
              if (localParticipant && isCurrentUser) {
                sendSpeakEvent();
              }
              st.lastPeriodicSpeakTs = now;
              console.log("✅ [VAD_STATE] PeriodicSpeakSent", { nextRefreshInMs: 2000, eventSent: localParticipant });
            } else {
              let reason;
              if (isStageOwner) {
                reason = 'host_never_sends';
              } else if (!st.hasSentSpeak) {
                reason = 'threshold_not_met';
              } else if (st.lastPeriodicSpeakTs && (now - st.lastPeriodicSpeakTs >= 2000) && !isTalking) {
                reason = 'periodic_interval_elapsed_but_not_currently_talking';
              } else {
                reason = 'periodic_interval_not_elapsed';
              }

              if (now - talkingNoSendRef.current.lastLogTs > 1000 || talkingNoSendRef.current.lastReason !== reason) {
                talkingNoSendRef.current.lastLogTs = now;
                talkingNoSendRef.current.lastReason = reason;
              }
            }
          } else {
            if (st.lastTalking) {
              st.lastChangeTs = now; // mark time of transition to silence
              // Fallback: if segment ended before threshold branch ran but duration exceeded threshold send SPEAK once.
              if (!isStageOwner && !st.hasSentSpeak && st.startTs && (now - st.startTs >= SPEAK_THRESHOLD_MS) && isCurrentUser) {
                // Only send SPEAK event from localParticipant component of current user
                if (localParticipant && isCurrentUser) {
                  sendSpeakEvent();
                }
                st.hasSentSpeak = true;
                st.lastPeriodicSpeakTs = now;
                console.log("✅ [VAD_STATE] InitialSpeakSent", { lastPeriodicSpeakTs: st.lastPeriodicSpeakTs, lateEmission: true, eventSent: localParticipant && isCurrentUser });
              }
            }
          }
          st.lastTalking = isTalking;
        };
        microphone.connect(vadNode).connect(audioContext.destination);
      } catch (err) {
        console.error("Error accessing the microphone", err);
      }
    };

    startAudioProcessing();
    return () => {
      if (vadInstanceRef.current) {
        vadInstanceRef.current.cleanup();
        vadInstanceRef.current = null;
      }
    };
  }, [audioStream?.mediaStreamTrack?.id, participant?.userId, localParticipant, localStageAudioStreamRef?.current?.mediaStreamTrack?.id]);

  const { isMobile, isTab } = useDeviceType();

  // For local participant, use stream ref (most accurate), fallback to SDK audioMuted, then context
  const isMicMute = () => {
    if (isLocal) {
      if (localStageAudioStreamRef?.current && typeof localStageAudioStreamRef.current.isMuted === 'boolean') {
        return localStageAudioStreamRef.current.isMuted;
      }
      return audioMuted ?? micMuted;
    }
    return audioMuted ?? false;
  };
  const localCamActive = () => {
    if (isLocal) {
      // cameraActive from UserSettingsContext is the authoritative source
      // for the local user.  The VB pipeline may keep the underlying
      // stream un-muted even when the user's camera is logically OFF,
      // so we must NOT rely on the stream ref here.
      return cameraActive;
    }
    return videoStopped !== undefined ? !videoStopped : false;
  };
  return (
    <div className={`relative ${mainDivClassName ? mainDivClassName : ""}`}>
      {/* <div className={`w-full aspect-video ${subDivClassName ? subDivClassName : ""} ${videoStopped ? "hidden" : ""} ${localVideoMirror && "scale-x-[-1]"}`}> */}
      <div
        className={`w-full aspect-video ${
          subDivClassName ? subDivClassName : ""
        } ${!localCamActive() ? "hidden" : ""}`}
      >
        <video
          key={participant?.id}
          muted
          autoPlay
          playsInline
          className={className}
          ref={videoRef}
        />
        <audio
          ref={(element) => {
            audioRef.current = element;
            if (element && !isLocal) {
              element.volume = 1.0;
            }
          }}
          autoPlay
          muted={isLocal}
        />
      </div>
      {!localCamActive(participant) && (
        <div className="w-full relative h-full aspect-video flex items-center justify-center bg-zinc-800">
          <div className="flex flex-col items-center">
            <ProfilePictureWithGlow
              isMicMute={isMicMute}
              isTalking={isTalking}
              username={username}
              size={participantGlowSize}
            />
          </div>
        </div>
      )}

      {/* Host Badge */}
      {isHost && (
        <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-2 py-1 rounded-full">
          <Crown className="h-3 w-3 text-amber-400" />
          <span className="text-xs font-medium text-amber-100">Host</span>
        </div>
      )}

      {/* Audio Indicator with Name */}
      <div
        className={`absolute bottom-1 left-1 flex items-center gap-1 bg-black/40 backdrop-blur-sm px-1.5 py-0.5 rounded-full ${
          username?.includes("-screen") && "bottom-4"
        }`}
      >
        {!username?.includes("-screen") && (
          <>
            {!isMicMute() ? (
              <Mic
                className="h-2.5 w-2.5"
                color={isTalking ? "green" : "white"}
              />
            ) : (
              <MicOff className="h-2.5 w-2.5 text-red-400" />
            )}
          </>
        )}
        <span className="text-[10px] font-medium text-white">
          {" "}
          {username
            ? username.length > (isTab || isMobile ? 8 : 16)
              ? `${username.slice(0, isTab || isMobile ? 8 : 16)}...`
              : username
            : `User${!isLocal ? "-" + participantSize : ""}`}
        </span>
      </div>
    </div>
  );
};

export default Video;
