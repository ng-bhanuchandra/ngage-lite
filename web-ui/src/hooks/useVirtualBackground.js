import {
  useRef,
  useState,
  useEffect,
  useCallback,
  useContext,
} from "react";
import {
  DefaultVideoTransformDevice,
  VideoFxProcessor,
  ConsoleLogger,
  LogLevel,
} from "amazon-chime-sdk-js";
import { LocalMediaContext } from "../providers/LocalMediaContext";
import useLocalStorage from "./useLocalStorage";

const useVirtualBackground = () => {
  const { localVideoStreamRef } = useContext(LocalMediaContext);
  const [virtualBgEnabled, setVirtualBackgroundEnabled] = useLocalStorage("virtualBgEnabled", false);
  const [virtualBgBlur, setVirtualBgBlur] = useLocalStorage("virtualBgBlur", false);
  const [blurEffect, setBlurEffect] = useLocalStorage("blurEffect", "none");
  const [virtualBgImageUrl, setVirtualBgImageUrl] = useLocalStorage("virtualBgImageUrl", "");
  const [virtualBgStream, setVirtualBgStream] = useState(null);
  const videoTransformDeviceRef = useRef(undefined);
  const videoFxProcessorRef = useRef(undefined);
  const loggerRef = useRef(new ConsoleLogger("VideoFx", LogLevel.INFO));
  const originalStreamRef = useRef(null); // Store original stream separately

  const videoFxConfigRef = useRef({
    backgroundBlur: {
      isEnabled: false,
      strength: "medium",
    },
    backgroundReplacement: {
      isEnabled: false,
      backgroundImageURL: virtualBgImageUrl,
      defaultColor: undefined,
    },
  });

  // Initialize and apply VideoFxProcessor when virtual background is enabled
useEffect(() => {
  const initializeAndApplyVideoFx = async () => {
    if (videoFxProcessorRef.current && videoTransformDeviceRef.current) {
      // If already initialized, just update the config
      try {
        if (virtualBgBlur) {
          videoFxConfigRef.current.backgroundReplacement.isEnabled = false;
          videoFxConfigRef.current.backgroundBlur.isEnabled = true;
          videoFxConfigRef.current.backgroundBlur.strength =
            blurEffect === "full" ? "high" : "medium";
        } else if (virtualBgImageUrl) {
          videoFxConfigRef.current.backgroundBlur.isEnabled = false;
          videoFxConfigRef.current.backgroundReplacement.isEnabled = true;
          videoFxConfigRef.current.backgroundReplacement.backgroundImageURL =
            virtualBgImageUrl;
          videoFxConfigRef.current.backgroundReplacement.defaultColor =
            undefined;
        }
        await videoFxProcessorRef.current.setEffectConfig(
          videoFxConfigRef.current
        );
      } catch (error) {
        console.error("Error updating config:", error);
      }
      return;
    }

    try {
      // Check if VideoFx is supported
      const isSupported = await VideoFxProcessor.isSupported(loggerRef.current);
      if (!isSupported) {
        console.error("VideoFx is not supported on this browser");
        return;
      }
      // Get the current video stream - wait for it if not ready (Firefox fix)
      if (!localVideoStreamRef?.current) {
        console.error("No local video stream available");
        return;
      }

      const inputStream = localVideoStreamRef.current;
      const videoTracks = inputStream.getVideoTracks();
      
      // Firefox-specific: Ensure video track is ready and active
      if (!videoTracks || videoTracks.length === 0) {
        console.error("No video tracks in stream");
        return;
      }
      
      const videoTrack = videoTracks[0];
      
      // Check if track is ready (Firefox may have track but not ready)
      if (!videoTrack || videoTrack.readyState !== 'live') {
        console.error("Video track not ready:", videoTrack?.readyState);
        return;
      }

      // Save the original stream ONCE before any processing
      if (!originalStreamRef.current) {
        // Store the ACTUAL original stream, not a clone
        originalStreamRef.current = inputStream;
      }
      // Create a CLONED stream to pass to VideoTransformDevice
      const clonedTrack = videoTrack.clone();
      const streamForProcessing = new MediaStream([clonedTrack]);
      // Update the config BEFORE creating the processor
      if (virtualBgBlur) {
        videoFxConfigRef.current.backgroundReplacement.isEnabled = false;
        videoFxConfigRef.current.backgroundBlur.isEnabled = true;
        videoFxConfigRef.current.backgroundBlur.strength =
          blurEffect === "full" ? "high" : "medium";
      } else if (virtualBgImageUrl) {
        videoFxConfigRef.current.backgroundBlur.isEnabled = false;
        videoFxConfigRef.current.backgroundReplacement.isEnabled = true;
        videoFxConfigRef.current.backgroundReplacement.backgroundImageURL =
          virtualBgImageUrl;
        videoFxConfigRef.current.backgroundReplacement.defaultColor = undefined;
      }

      // Create the VideoFxProcessor if not exists
      if (!videoFxProcessorRef.current) {
        videoFxProcessorRef.current = await VideoFxProcessor.create(
          loggerRef.current,
          videoFxConfigRef.current
        );
      }

      // Create transform device with the CLONED stream, not the original
      videoTransformDeviceRef.current = new DefaultVideoTransformDevice(
        loggerRef.current,
        streamForProcessing,
        [videoFxProcessorRef.current]
      );

      // Transform the CLONED stream - this starts the processing
      const transformedStream =
        await videoTransformDeviceRef.current.transformStream(
          streamForProcessing
        );
      if (transformedStream) {
        setVirtualBgStream(transformedStream);
      } else {
        console.error("No transformed stream received");
      }
    } catch (error) {
      console.error("Error initializing VideoFxProcessor:", error);
    }
  };

  initializeAndApplyVideoFx();
}, [
  virtualBgEnabled,
  localVideoStreamRef?.current,
  blurEffect,
  virtualBgImageUrl,
]);

  useEffect(() => {
    return () => {
      // Stop the video transform device
      if (videoTransformDeviceRef.current) {
        videoTransformDeviceRef.current.stop().catch((error) => {
          console.error(
            "Error stopping VideoTransformDevice on unmount:",
            error
          );
        });
      }

      // Stop all tracks from the virtual background stream
      if (virtualBgStream) {
        try {
          virtualBgStream.getTracks().forEach((track) => track.stop());
        } catch (error) {
          console.error(
            "Error stopping virtual background stream tracks on unmount:",
            error
          );
        }
      }

      // Stop cloned tracks that might be lingering
      if (originalStreamRef.current) {
        originalStreamRef.current = null;
      }
    };
  }, []);

  const updateVideoFxConfig = async (config, logger) => {
    try {
      if (videoFxProcessorRef.current) {
        await videoFxProcessorRef.current.setEffectConfig(config);
      }
    } catch (error) {
      (logger || loggerRef.current).error(error.toString());
    }
  };

  // Apply the virtual background effects when configuration changes
  useEffect(() => {
    const applyEffects = async () => {
      if (!virtualBgEnabled || !videoFxProcessorRef.current) {
        return;
      }
      try {
        // Update the configuration based on current settings
        if (virtualBgBlur) {
          videoFxConfigRef.current.backgroundReplacement.isEnabled = false;
          videoFxConfigRef.current.backgroundBlur.isEnabled = true;
          videoFxConfigRef.current.backgroundBlur.strength =
            blurEffect === "full" ? "high" : "medium";
        } else if (virtualBgImageUrl) {
          videoFxConfigRef.current.backgroundBlur.isEnabled = false;
          videoFxConfigRef.current.backgroundReplacement.isEnabled = true;
          videoFxConfigRef.current.backgroundReplacement.backgroundImageURL =
            virtualBgImageUrl;
          videoFxConfigRef.current.backgroundReplacement.defaultColor =
            undefined;
        }
        await updateVideoFxConfig(videoFxConfigRef.current, loggerRef.current);
      } catch (error) {
        console.error("Error applying virtual background effects:", error);
      }
    };
    applyEffects();
  }, [virtualBgBlur, blurEffect, virtualBgImageUrl]);

  const enableVirtualBg = useCallback(
     (imageUrl,enableBlur, blurEffect) => {
    try {
      setVirtualBackgroundEnabled(true);
      setVirtualBgImageUrl(imageUrl || "");
      setVirtualBgBlur(!!enableBlur);
      setBlurEffect(blurEffect);
    } catch (error) {
      console.error("Error setting virtual background:", error);
    }
    },
    [],
  );

  const disableVirtualBg = useCallback(async () => {
    try {
      // Stop all tracks from the virtual background stream before disabling
      if (virtualBgStream) {
        try {
          virtualBgStream.getTracks().forEach((track) => track.stop());
        } catch (error) {
          console.error(
            "Error stopping virtual background stream tracks:",
            error
          );
        }
      }

      // Stop the video transform device
      if (videoTransformDeviceRef.current) {
        try {
          await videoTransformDeviceRef.current.stop();
          videoTransformDeviceRef.current = undefined;
          videoFxProcessorRef.current = undefined;
        } catch (error) {
          console.error("Error stopping VideoTransformDevice:", error);
        }
      }

      setVirtualBackgroundEnabled(false);
      setVirtualBgImageUrl("");
      setVirtualBgBlur(false);
      setVirtualBgStream(null);
    } catch (error) {
      console.error("Error disabling virtual background:", error);
    }
  }, [virtualBgEnabled, virtualBgStream]);

  return {
    virtualBgEnabled,
    virtualBgStream,
    enableVirtualBg,
    disableVirtualBg,
  };
};

export default useVirtualBackground;
