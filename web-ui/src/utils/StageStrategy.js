import { SubscribeType, LocalStageStream, SimulcastLayerPresets, InitialLayerPreference } from "amazon-ivs-web-broadcast";
import { NetworkQuality, hasTeacherPrivileges, isScreenShareParticipant } from './constants';

export default class Strategy {
  _videoStream = undefined;
  _audioStream = undefined;
  _subscribeType = SubscribeType?.NONE;
  _networkQuality = NetworkQuality.UNKNOWN;
  _demotedParticipants = new Map(); // userId → timestamp
  static DEMOTED_TTL_MS = 5000;

  constructor(
    role,
    audioStream,
    videoStream,
    subscribeType = SubscribeType?.AUDIO_VIDEO,
    options = {}
  ) {
    this._role = role;
    this._videoStream = videoStream;
    this._audioStream = audioStream;
    this._subscribeType = subscribeType;
    this._activePublishersRef = options?.activePublishersRef;
    this._moderatorsListRef = options?.moderatorsListRef;
  }

  updateMedia(audioStream, videoStream) {
    const hadAudio = !!this._audioStream;
    const hadVideo = !!this._videoStream;

    this._audioStream = audioStream;
    this._videoStream = videoStream;

    if (hadAudio !== !!audioStream || hadVideo !== !!videoStream) {
      console.log('[StageStrategy] Media streams updated:', {
        audio: `${hadAudio ? 'enabled' : 'disabled'} → ${audioStream ? 'enabled' : 'disabled'}`,
        video: `${hadVideo ? 'enabled' : 'disabled'} → ${videoStream ? 'enabled' : 'disabled'}`
      });
    }
  }

  stageStreamsToPublish() {
    const streams = [];

    // Always publish audio (highest priority)
    if (this._audioStream) {
      streams.push(this._audioStream);
    }

    // Conditionally publish video based on network quality
    if (this._videoStream && this._networkQuality !== NetworkQuality.VERY_POOR) {
      streams.push(this._videoStream);
    }

    return streams;
  }

  shouldPublishParticipant(participantInfo) {
    // Always subscribe to moderators, teachers, and the host (isHost comes from the IVS token)
    if (this._moderatorsListRef?.current?.includes(participantInfo.userId)
        || participantInfo?.attributes?.role === 'TEACHER'
        || participantInfo?.attributes?.isHost === 'true') {
      // Promoted back — remove from demoted set
      this._demotedParticipants.delete(participantInfo.userId);
      return true;
    }
    if (this._role === 'TEACHER') {
      this._demotedParticipants.delete(participantInfo.userId);
      return true;
    }
    if (!this._activePublishersRef?.current) {
      this._demotedParticipants.delete(participantInfo.userId);
      return true;
    }
    const shouldPublish = this._activePublishersRef.current.includes(participantInfo.userId);
    if (shouldPublish) {
      // Promoted back — remove from demoted set
      this._demotedParticipants.delete(participantInfo.userId);
    } else {
      // Record demotion with timestamp
      this._demotedParticipants.set(participantInfo.userId, Date.now());
    }
    return shouldPublish;
  }

  /**
   * Check if a participant was recently demoted by strategy (not a real leave).
   * Returns true if the participant was demoted within the TTL window.
   * Automatically cleans up expired entries.
   */
  wasDemoted(userId) {
    const timestamp = this._demotedParticipants.get(userId);
    if (!timestamp) return false;
    if (Date.now() - timestamp > Strategy.DEMOTED_TTL_MS) {
      this._demotedParticipants.delete(userId);
      return false;
    }
    return true;
  }

  /**
   * Consume (acknowledge) a demotion entry so it won't be matched again.
   */
  consumeDemotion(userId) {
    this._demotedParticipants.delete(userId);
  }

  isScreenShare = (participant) => {
    return isScreenShareParticipant(participant);
  };

  isTeacher = (participant) => {
    return hasTeacherPrivileges(participant);
  };

  shouldSubscribeToParticipant(participantInfo) {
    const isScreenShare = this.isScreenShare(participantInfo);
    switch (this._networkQuality) {
      case NetworkQuality.VERY_POOR:
      case NetworkQuality.POOR:
        if (isScreenShare) {
          return SubscribeType.AUDIO_VIDEO;
        }
        return SubscribeType.AUDIO_ONLY;
      case NetworkQuality.FAIR:
      case NetworkQuality.GOOD:
      case NetworkQuality.EXCELLENT:
        return SubscribeType.AUDIO_VIDEO;

      default:
        return SubscribeType.AUDIO_VIDEO; // Enable full quality for everyone when network quality is unknown
    }
  }

  // Selects the optimal simulcast layer for a participant's stream based on network quality and role
  preferredLayerForStream(participant, stream) {
    if (!stream) {
      return null;
    }

    const isScreenShare = this.isScreenShare(participant);
    const isTeacher = this.isTeacher(participant);
    const isStudent = !isScreenShare && !isTeacher;

    try {
      const layers = stream.getLayers();
      if (!layers || layers.length === 0) {
        return null;
      }
      if (isScreenShare || isTeacher) {
        switch (this._networkQuality) {
          case NetworkQuality.VERY_POOR:
          case NetworkQuality.POOR:
            return stream.getLowestQualityLayer();
          case NetworkQuality.FAIR:
            if (layers && layers.length >= 2) {
              return layers[1];
            }
            return stream.getHighestQualityLayer();
          case NetworkQuality.GOOD:
          case NetworkQuality.EXCELLENT:
            return stream.getHighestQualityLayer();
          default:
            return stream.getLowestQualityLayer();
        }
      }

      if (isStudent && this._networkQuality === NetworkQuality.EXCELLENT) {
        return stream.getLowestQualityLayer();
      }

      return null
    } catch (error) {
      return null;
    }
  }

  updateNetworkQuality(networkQuality) {
    const prevQuality = this._networkQuality;
    this._networkQuality = networkQuality;

    if (prevQuality !== networkQuality) {
      console.log(`[StageStrategy] Network quality changed: ${prevQuality} → ${networkQuality}`);
    }
  }

  updateParticipants(participants) {
    this._allParticipants = participants || [];
  }

  subscribeConfiguration(participant) {
    return {
      simulcast: {
        initialLayerPreference:
          InitialLayerPreference.LOWEST_QUALITY,
      },
    }
  }
}

export const createAudioStageStream = (stream) =>
  {
    // Detect Firefox browser
    const isFirefox = typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);
    return new LocalStageStream(stream?.getTracks()[0] || "", {
      simulcast: { enabled: !isFirefox },
      // Optional: Update Max Audio Bitrate to 96Kbps. Default is 64Kbps
      maxAudioBitrateKbps: 96,
      // Signal stereo support. Note requires dual channel input source.
      stereo: true,
    });
  }

export const createVideoStageStream = (stream) => {
  const isFirefox = typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);
  return new LocalStageStream(stream?.getTracks()[0] || "", {
    simulcast: {
      enabled: !isFirefox,
      layers: [
        SimulcastLayerPresets.DEFAULT_360,
        SimulcastLayerPresets.DEFAULT_270,
        SimulcastLayerPresets.DEFAULT_160,
      ]
    }
  });
}

export const createScreenShareStageStream = (stream) => {
  const isFirefox = typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);
  return new LocalStageStream(stream, {
    simulcast: {
      enabled: !isFirefox,
      layers: [
        SimulcastLayerPresets.DEFAULT_480,
        SimulcastLayerPresets.DEFAULT_360,
        SimulcastLayerPresets.DEFAULT_270
      ]
    }
  });
}