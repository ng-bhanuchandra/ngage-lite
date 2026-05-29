import { useToast } from "@/components/ui/use-toast";
import { useContext, useEffect, useRef, useState } from "react";

import {
  Stage,
  StageConnectionState,
  StageEvents,
  StreamType,
  SubscribeType,
} from "amazon-ivs-web-broadcast";
import { LocalMediaContext } from "../providers/LocalMediaContext.jsx";
import { UserSettingsContext } from "../providers/UserSettingsContext.jsx";
import Strategy from "../utils/StageStrategy.js";
import { sendChatEvent } from "../api/channel";
import { getParticipantConnectionStatus } from "../api/stage";
import { ParticipantRole } from "../utils/constants";

function useStageSDK() {
  const { toast } = useToast();
  const {
    localVideoDeviceId,
    localAudioDeviceId,
    setInitialDevices,
    localStageAudioStreamRef,
    localStageVideoStreamRef,
  } = useContext(LocalMediaContext);
  const { stageJoinedRef, stageInfo, isStageOwner, role, stageGroupId } =
    useContext(UserSettingsContext);

  const [isInitializeComplete, setIsInitializeComplete] = useState(false);
  const [stageJoined, setStageJoined] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [localParticipant, setLocalParticipant] = useState();
  const [recodingEnabled, setRecordingEnabled] = useState(false);
  const [handRaisedParticipants, setHandRaisedParticipants] = useState([]);
  const stageRef = useRef(undefined);
  const strategyRef = useRef();
  const activePublishersRef = useRef(null);
  const moderatorsListRef = useRef([]);
  const ghostCheckIntervalRef = useRef(null);
  const participantsRef = useRef([]);
  const processedLeavesRef = useRef(new Map()); 
  const pendingJoinStatesRef = useRef(new Map());

  // Keep participantsRef in sync with participants state
  useEffect(() => {
    participantsRef.current = participants;
  }, [participants]);

  // Helper: send USER_LEAVE event and remove participant from state.
  // Skips if this userId was already processed recently (dedup).
  const removeAndNotify = async (participantInfo, source) => {
    const userId = participantInfo?.userId;
    const now = Date.now();

    // Clean up expired entries (>30s old)
    for (const [key, ts] of processedLeavesRef.current) {
      if (now - ts > 30000) processedLeavesRef.current.delete(key);
    }

    // Dedup check
    if (processedLeavesRef.current.has(userId)) {
      console.log(`[${source}] Already processed leave for ${userId}, skipping duplicate`);
      return;
    }
    processedLeavesRef.current.set(userId, now);

    setParticipants((prev) => prev.filter((p) => p.id !== participantInfo.id));

    const chatRoomArn = stageInfo?.current?.chatRoomArn;
    if (!chatRoomArn) return;
    if (participantInfo.attributes?.role === ParticipantRole.SCREEN_SHARE) return;

    try {
      await sendChatEvent({
        roomId: chatRoomArn,
        eventName: "app:USER_LEAVE",
        eventAttributes: { leftUsername: userId },
      });
    } catch (error) {
      console.error(`[${source}] sendChatEvent error:`, error);
    }
  };

  // Ghost participant detection — host polls every 15s for disconnected participants (safety net)
  useEffect(() => {
    if (!isStageOwner || !stageGroupId) return;

    const checkGhostParticipants = async () => {
      const currentParticipants = participantsRef.current;
      const remoteParticipants = currentParticipants.filter((p) => !p.isLocal);
      if (remoteParticipants.length === 0) return;

      for (const participant of remoteParticipants) {
        try {
          const status = await getParticipantConnectionStatus({
            stageArn: stageGroupId,
            participantId: participant.id,
          });
          
          if (status?.error) {
            console.warn('[GhostDetection] API error for', participant.userId, '— skipping (not removing)');
            continue;
          }

          const isConnected = status?.result?.isConnected ?? false;
          if (!isConnected) {
            console.warn('[GhostDetection] Removing ghost participant:', participant.userId);
            await removeAndNotify(participant, 'GhostDetection');
          }
        } catch (err) {
          console.error('[GhostDetection] Error checking participant:', participant.userId, err);
        }
      }
    };

    ghostCheckIntervalRef.current = setInterval(checkGhostParticipants, 15000);

    return () => {
      if (ghostCheckIntervalRef.current) {
        clearInterval(ghostCheckIntervalRef.current);
        ghostCheckIntervalRef.current = null;
      }
    };
  }, [isStageOwner, stageGroupId]);

  useEffect(() => {
    const setNewDevices = async () => {
      try {
        await setInitialDevices();
      } catch (error) {
        console.error("Failed to set new devices:", error);
      } finally {
        // Re-use the existing Strategy instance so the Stage SDK and our
        // handleParticipantLeave handler always reference the SAME object
        // (preserving demotion tracking).  Only create a new one on first
        // initialisation or if the ref was cleared.
        if (!strategyRef.current) {
          const strategy = new Strategy(
            role,
            localStageAudioStreamRef?.current,
            localStageVideoStreamRef?.current,
            SubscribeType.AUDIO_VIDEO,
            { activePublishersRef, moderatorsListRef }
          );
          strategyRef.current = strategy;
        }

        strategyRef.current.updateMedia(
          localStageAudioStreamRef?.current,
          localStageVideoStreamRef?.current
        );
      }
    };

    setNewDevices().then(() => {
      stageRef.current?.refreshStrategy();
      setIsInitializeComplete(true);
    });
  }, [localVideoDeviceId, localAudioDeviceId]);

  const handleParticipantJoin = (participantInfo) => {
    if (processedLeavesRef?.current) {
      processedLeavesRef.current.delete(participantInfo.userId);
    }

    const participant = createParticipant(participantInfo, role);

    setParticipants((participants) => {
      const existing = participants.find(
        (p) => p.id === participant.id || p.userId === participant.userId
      );

      // Check pending join state from chat USER_JOIN / NOTIFY_ALL_USERS.
      // This is critical when there is NO existing entry (e.g. the
      // participant was ghost-detected & removed, then re-joined) because
      // the SDK's raw audioMuted/videoStopped may not reflect the app-
      // level mic/cam state the user joined with.
      const pendingState = pendingJoinStatesRef.current.get(participantInfo.userId);
      const pendingValid = pendingState && (Date.now() - pendingState.ts < 10000);

      const merged = existing
        ? {
            ...participant,
            // Preserve any explicitly-set mute/stop flags so re-subscriptions
            // (pagination / demotion recovery) don't reset cam/mic state.
            // Chat events (USER_JOIN, NOTIFY_ALL_USERS, USER_VIDEO_TOGGLE)
            // set these to true OR false; preserve both rather than letting
            // the SDK's potentially-undefined value overwrite them.
            ...(existing.audioMuted !== undefined ? { audioMuted: existing.audioMuted } : {}),
            ...(existing.videoStopped !== undefined ? { videoStopped: existing.videoStopped } : {}),
          }
        : {
            ...participant,
            // No existing entry: apply pending join state so the correct
            // mic/cam state is set from the very first render, preventing
            // handleMediaAdded / handleParticipantMuteChange from locking
            // in the SDK's raw (and potentially wrong) value.
            ...(pendingValid && pendingState.audioMuted !== undefined
              ? { audioMuted: pendingState.audioMuted } : {}),
            ...(pendingValid && pendingState.videoStopped !== undefined
              ? { videoStopped: pendingState.videoStopped } : {}),
          };

      // Consume the pending state after applying
      if (pendingValid) {
        pendingJoinStatesRef.current.delete(participantInfo.userId);
      }

      return [
        ...participants.filter(
          (p) => p.id !== participant.id && p.userId !== participant.userId
        ),
        merged,
      ];
    });
  };

  const handleParticipantLeave = async (participantInfo) => {
    if (participantInfo.isLocal) {      
      setParticipants((participants) =>
        participants.filter((p) => p.id !== participantInfo.id)
      );
      return;
    }

    if (!isStageOwner) {
      return;
    }

    const userId = participantInfo?.userId;

    const now = Date.now();
    const lastProcessed = processedLeavesRef.current.get(userId);
    if (lastProcessed && now - lastProcessed < 30000) {
      console.log("[handleParticipantLeave] USER_LEAVE already sent for", userId, "— skipping");
      // Already confirmed disconnected earlier — safe to remove from state
      setParticipants((prev) => prev.filter((p) => p.id !== participantInfo.id));
      return;
    }

    console.log("[handleParticipantLeave] Deferring leave verification (3 s):", userId);

    // Verify connection status after 3 s
    setTimeout(async () => {
      // Re-check dedup (ghost detection or a concurrent timer may have handled it)
      if (processedLeavesRef.current.has(userId)) {
        console.log("[handleParticipantLeave] Already handled by another path:", userId);
        setParticipants((prev) => prev.filter((p) => p.id !== participantInfo.id));
        return;
      }

      try {
        const status = await getParticipantConnectionStatus({
          stageArn: stageGroupId,
          participantId: participantInfo?.id,
        });
        if (status?.result?.isConnected) {
          console.log("[handleParticipantLeave] Still connected (demotion), keeping in participant list & pagination:", userId);
          return; // <-- Do NOT remove, do NOT send USER_LEAVE
        }
      } catch (err) {
        console.warn("[handleParticipantLeave] API check failed, assuming disconnected:", userId, err);
      }

      // Final dedup check after async API call
      if (processedLeavesRef.current.has(userId)) {
        return;
      }

      // ── Confirmed disconnected → real leave ──

      // Remove from stageParticipants (pagination tiles)
      setParticipants((prev) => prev.filter((p) => p.id !== participantInfo.id));

      // Skip chat event for screen-share pseudo-participants
      if (participantInfo.attributes?.role === ParticipantRole.SCREEN_SHARE) {
        return;
      }

      console.log("[handleParticipantLeave] Confirmed disconnected, sending USER_LEAVE:", userId);

      // Mark as processed
      processedLeavesRef.current.set(userId, Date.now());
      for (const [key, ts] of processedLeavesRef.current.entries()) {
        if (Date.now() - ts > 30000) processedLeavesRef.current.delete(key);
      }

      const chatRoomArn = stageInfo?.current?.chatRoomArn;
      if (chatRoomArn && userId) {
        try {
          await sendChatEvent({
            roomId: chatRoomArn,
            eventName: "app:USER_LEAVE",
            eventAttributes: { leftUsername: userId },
          });
        } catch (err) {
          console.error("[handleParticipantLeave] Failed to send USER_LEAVE:", err);
        }
      }
    }, );
  };
  const handleMediaAdded = (participantInfo, streams) => {
    const { id } = participantInfo;
    const streamTypes = streams.map(s => s.streamType);
    console.log('[StageSDK] STAGE_PARTICIPANT_STREAMS_ADDED:', participantInfo.userId,
      'streams:', streamTypes.join(','), 'isLocal:', participantInfo.isLocal);

    // For local participant, skip audio streams only (prevents echo), but keep video
    const filteredStreams = participantInfo.isLocal
      ? streams.filter((stream) => stream.streamType !== 'audio')
      : streams;

    if (filteredStreams.length === 0) {
      return;
    }

    // Check if an UNMUTED video stream is being added.  The IVS SDK adds a
    // video stream even when the camera is OFF (the stream is just muted).
    // Only override videoStopped=false when the stream is actively unmuted,
    // meaning the camera is truly producing frames.  A muted video stream
    // should preserve the existing videoStopped state.
    const videoStreamActivelyOn = !participantInfo.isLocal &&
      filteredStreams.some((s) =>
        (s.streamType === StreamType.VIDEO || s.streamType === 'video') && !s.isMuted
      );

    setParticipants((participants) =>
      participants.map((participant) => {
        if (participant.id === id) {
          // Check pending join state from chat USER_JOIN (cam/mic OFF at join time)
          const pendingState = pendingJoinStatesRef.current.get(participantInfo.userId);
          // If within 10s the pending state is still valid
          const pendingValid = pendingState && (Date.now() - pendingState.ts < 10000);

          const updatedParticipant = {
            ...participant,
            ...participantInfo,
            ...(!participantInfo.isLocal ? {
              audioMuted: pendingValid && pendingState.audioMuted !== undefined ? pendingState.audioMuted
                : (participant.audioMuted !== undefined ? participant.audioMuted
                : participantInfo.audioMuted),
              // Only override videoStopped when an unmuted video stream is
              // added (camera truly ON).  A muted video stream (camera OFF)
              // preserves the existing state from chat events / pending join.
              videoStopped: videoStreamActivelyOn ? false
                : (pendingValid && pendingState.videoStopped !== undefined ? pendingState.videoStopped
                : (participant.videoStopped !== undefined ? participant.videoStopped
                : participantInfo.videoStopped)),
            } : {}),
            streams: [...participant.streams, ...filteredStreams],
          };

          // Consume the pending state after applying
          if (pendingValid) {
            pendingJoinStatesRef.current.delete(participantInfo.userId);
          }

          return updatedParticipant;
        }
        return participant;
      })
    );
  };

  const handleMediaRemoved = (participantInfo, streams) => {
    const { id } = participantInfo;

    // If a video stream was removed, the remote's camera stopped
    // producing → set videoStopped=true so the UI hides the tile.
    const videoStreamRemoved = !participantInfo.isLocal &&
      streams.some((s) => s.streamType === StreamType.VIDEO || s.streamType === 'video');

    setParticipants((participants) =>
      participants.map((participant) => {
        if (participant.id === id) {
          const newStreams = participant.streams.filter(
            (existingStream) =>
              !streams.some(
                (removedStream) => existingStream.id === removedStream.id
              )
          );

          return {
            ...participant,
            streams: newStreams,
            ...(videoStreamRemoved ? { videoStopped: true } : {}),
          };
        }
        return participant;
      })
    );
  };

  const handleParticipantMuteChange = (participantInfo, stream) => {
    const { id } = participantInfo;

    setParticipants((participants) =>
      participants.map((participant) => {
        if (participant.id === id) {
          // Check pending join state from chat USER_JOIN
          const pendingState = pendingJoinStatesRef.current.get(participantInfo.userId);
          const pendingValid = pendingState && (Date.now() - pendingState.ts < 10000);

          // ── Derive mute state from the stream parameter (most reliable) ──
          // STAGE_STREAM_MUTE_CHANGED provides the *specific* stream whose
          // mute state changed.  stream.isMuted is the definitive value for
          // that stream type.  participantInfo.audioMuted / videoStopped may
          // be undefined for strategy-based toggles (refreshStrategy), so
          // relying only on participantInfo can leave stale values.
          let effectiveAudioMuted = participantInfo.audioMuted;
          let effectiveVideoStopped = participantInfo.videoStopped;

          if (stream && !participantInfo.isLocal) {
            const sType = stream.streamType;
            if (sType === StreamType.VIDEO || sType === 'video') {
              effectiveVideoStopped = stream.isMuted;
            }
            if (sType === StreamType.AUDIO || sType === 'audio') {
              effectiveAudioMuted = stream.isMuted;
            }
          }

          return {
            ...participant,
            ...participantInfo,
            // For remote participants: use the effective mute state derived
            // from the stream parameter first, then SDK participantInfo,
            // then existing, then pending join state.
            ...(!participantInfo.isLocal ? {
              audioMuted: effectiveAudioMuted !== undefined ? effectiveAudioMuted
                : (participant.audioMuted !== undefined ? participant.audioMuted
                : (pendingValid && pendingState.audioMuted !== undefined ? pendingState.audioMuted
                : undefined)),
              videoStopped: effectiveVideoStopped !== undefined ? effectiveVideoStopped
                : (participant.videoStopped !== undefined ? participant.videoStopped
                : (pendingValid && pendingState.videoStopped !== undefined ? pendingState.videoStopped
                : undefined)),
            } : {}),
            // Preserve existing attributes if new ones don't have role
            attributes: {
              ...participant.attributes,
              ...participantInfo.attributes
            }
          };
        }
        return participant;
      })
    );
  };

  const handleConnectionStateChange = (state) => {
    if (state === StageConnectionState.CONNECTED) {
      setStageJoined(true);
    } else if (state === StageConnectionState.DISCONNECTED) {
      setStageJoined(false);
    }
  };

  function leaveStage(username, participantId) {
    if (stageRef.current) {
      stageRef.current.leave();
      stageJoinedRef.current = false;
      stageRef.current = undefined;
      strategyRef.current = undefined;
    }
  }

  async function joinStage(token) {
    if (!token) {
      toast.error("Token Error: Please enter a token to join a Stage.");
      return;
    }
    try {
      const stage = new Stage(token, strategyRef.current);
      stage.on(
        StageEvents.STAGE_CONNECTION_STATE_CHANGED,
        handleConnectionStateChange
      );
      stage.on(StageEvents.STAGE_PARTICIPANT_JOINED, handleParticipantJoin);
      stage.on(StageEvents.STAGE_PARTICIPANT_LEFT, handleParticipantLeave);
      stage.on(StageEvents.STAGE_PARTICIPANT_STREAMS_ADDED, handleMediaAdded);
      stage.on(
        StageEvents.STAGE_PARTICIPANT_STREAMS_REMOVED,
        handleMediaRemoved
      );
      stage.on(
        StageEvents.STAGE_STREAM_MUTE_CHANGED,
        handleParticipantMuteChange
      );

      stageRef.current = stage;
      await stageRef.current.join();

      stageJoinedRef.current = true;
    } catch (err) {
      console.error("Error joining stage", err);
      toast({
        variant: "default",
        title: "Stage Join Error",
        description: `Error joining stage: ${err.message}`,
      });
    }
  }

  return {
    joinStage,
    stageJoined,
    leaveStage,
    participants,
    localParticipant,
    setLocalParticipant,
    setParticipants,
    stageRef,
    strategyRef,
    activePublishersRef,
    moderatorsListRef,
    pendingJoinStatesRef,
    isInitializeComplete,
    recodingEnabled,
    setRecordingEnabled,
    handRaisedParticipants,
    setHandRaisedParticipants,
  };
}

function createParticipant(participantInfo, currentUserRole) {
  // Add role attribute if it doesn't exist
  const attributes = participantInfo.attributes || {};
  if (!attributes.role) {
    // For local participant, use current user's role
    if (participantInfo.isLocal) {
      attributes.role = currentUserRole === ParticipantRole.TEACHER ? ParticipantRole.TEACHER : ParticipantRole.STUDENT;
    } else {
      // For remote participants, default to STUDENT if no role is set
      attributes.role = ParticipantRole.STUDENT;
    }
  }

  return {
    ...participantInfo,
    attributes: {
      ...attributes,
      created_timestamp: new Date().toISOString()
    },
    streams: [],
  };
}

function isLocalParticipant(info) {
  return info.isLocal;
}

export default useStageSDK;
