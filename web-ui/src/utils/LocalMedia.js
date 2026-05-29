// From https://codepen.io/amazon-ivs/project/editor/ZzWobn
// From https://gitlab.aws.dev/ivs-demos/amazon-ivs-real-time-tool/-/blob/main/src/contexts/DeviceManager/helpers/helpers.ts

let permissions, mediaDevices;

if (typeof window !== "undefined") {
  permissions = navigator.permissions;
  mediaDevices = navigator.mediaDevices;
}

// Detect Firefox browser
function isFirefox() {
  if (typeof window === "undefined") return false;
  return navigator.userAgent.toLowerCase().indexOf("firefox") > -1;
}

function checkMediaDevicesSupport() {
  if (!mediaDevices) {
    throw new Error(
      "Media device permissions can only be requested in a secure context (i.e. HTTPS)."
    );
  }
}

function isFulfilled(input) {
  return input.status === "fulfilled";
}

function isRejected(input) {
  return input.status === "rejected";
}

async function enumerateDevices(toast) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoDevices = devices.filter((d) => d.kind === "videoinput");
  if (!videoDevices.length) {
    toast({
      variant: "destructive",
      title: "Error:",
      description: "Could not find any webcams.",
    });
  }

  const audioDevices = devices.filter((d) => d.kind === "audioinput");
  if (!audioDevices.length) {
    toast({
      variant: "destructive",
      title: "Error:",
      description: "Could not find any microphones.",
    });
  }

  return {
    videoDevices,
    audioDevices,
  };
}

async function getPermissions({ savedAudioDeviceId, savedVideoDeviceId }) {
  let error;
  let mediaStream;
  let audioPermissionGranted = false;
  let videoPermissionGranted = false;

  try {
    checkMediaDevicesSupport();

    // Firefox doesn't support permissions.query() for camera/microphone
    // Always request getUserMedia to get permission and populate device labels
    if (isFirefox() || !permissions || !permissions.query) {
      // Request audio and video permissions separately to handle partial failures
      const audioConstraints = {
        audio: savedAudioDeviceId
          ? { deviceId: { ideal: savedAudioDeviceId } }
          : true,
      };
      const videoConstraints = {
        video: savedVideoDeviceId
          ? { deviceId: { ideal: savedVideoDeviceId } }
          : true,
      };

      const [audioResult, videoResult] = await Promise.allSettled([
        mediaDevices.getUserMedia(audioConstraints),
        mediaDevices.getUserMedia(videoConstraints),
      ]);

      // Combine tracks from successful streams
      const tracks = [];
      if (audioResult.status === 'fulfilled') {
        tracks.push(...audioResult.value.getAudioTracks());
        audioPermissionGranted = true;
      }
      if (videoResult.status === 'fulfilled') {
        tracks.push(...videoResult.value.getVideoTracks());
        videoPermissionGranted = true;
      } 

      // If at least one permission was granted, create a combined stream
      if (tracks.length > 0) {
        mediaStream = new MediaStream(tracks);
      }
    } else {
      // For other browsers, use permissions.query() if available
      const [cameraPermissionQueryResult, microphonePermissionQueryResult] =
        await Promise.allSettled(
          ["camera", "microphone"].map((permissionDescriptorName) =>
            permissions.query({
              name: permissionDescriptorName,
            })
          )
        );

      const audioConstraints = {};
      const videoConstraints = {};

      if (
        (isFulfilled(cameraPermissionQueryResult) &&
          cameraPermissionQueryResult.value.state !== "granted") ||
        isRejected(cameraPermissionQueryResult)
      ) {
        videoConstraints.video = savedVideoDeviceId
          ? { deviceId: { ideal: savedVideoDeviceId } }
          : true;
      } else {
        videoPermissionGranted = true;
      }

      if (
        (isFulfilled(microphonePermissionQueryResult) &&
          microphonePermissionQueryResult.value.state !== "granted") ||
        isRejected(microphonePermissionQueryResult)
      ) {
        audioConstraints.audio = savedAudioDeviceId
          ? { deviceId: { ideal: savedAudioDeviceId } }
          : true;
      } else {
        audioPermissionGranted = true;
      }

      // Request permissions separately to handle partial failures
      const audioRequest = Object.keys(audioConstraints).length
        ? mediaDevices.getUserMedia(audioConstraints)
        : null;
      const videoRequest = Object.keys(videoConstraints).length
        ? mediaDevices.getUserMedia(videoConstraints)
        : null;

      const requests = [];
      if (audioRequest) requests.push(audioRequest);
      if (videoRequest) requests.push(videoRequest);

      if (requests.length > 0) {
        const results = await Promise.allSettled(requests);
        const tracks = [];
        
        let resultIndex = 0;
        if (audioRequest) {
          const audioResult = results[resultIndex++];
          if (audioResult.status === 'fulfilled') {
            tracks.push(...audioResult.value.getTracks());
            audioPermissionGranted = true;
          }
        }
        if (videoRequest) {
          const videoResult = results[resultIndex++];
          if (videoResult.status === 'fulfilled') {
            tracks.push(...videoResult.value.getTracks());
            videoPermissionGranted = true;
          }
        }

        if (tracks.length > 0) {
          mediaStream = new MediaStream(tracks);
        }
      }
    }
  } catch (err) {
    error = new Error(err.name);
  }
  return { 
    permissions: audioPermissionGranted || videoPermissionGranted,
    audioPermission: audioPermissionGranted,
    videoPermission: videoPermissionGranted,
    mediaStream, 
    error 
  };
}

async function getAvailableDevices(
  { savedAudioDeviceId, savedVideoDeviceId },
  toast
) {
  // The following line prevents issues on Safari/FF WRT to device selects
  // and ensures the device labels are not blank
  const { permissions, audioPermission, videoPermission, mediaStream, error } = await getPermissions({
    savedAudioDeviceId,
    savedVideoDeviceId,
  });

  if (!permissions || error) {
    // Show specific error messages based on which permission failed
    if (!audioPermission && !videoPermission) {
      toast({
        variant: "destructive",
        title: "Error:",
        description:
          "Could not access webcam and microphone. Allow this app to access your webcams and microphones and refresh the app.",
      });
    } else if (!audioPermission) {
      toast({
        variant: "destructive",
        title: "Error:",
        description:
          "Could not access microphone. Allow this app to access your microphone and refresh the app.",
      });
    } else if (!videoPermission) {
      toast({
        variant: "destructive",
        title: "Error:",
        description:
          "Could not access webcam. Allow this app to access your webcam and refresh the app.",
      });
    }
  }

  const { videoDevices, audioDevices } = await enumerateDevices(toast);

  // After enumerating devices, the initial mediaStream must be stopped
  if (mediaStream) await stopMediaStream(mediaStream);

  return {
    videoDevices,
    audioDevices,
    permissions,
    audioPermission,
    videoPermission,
  };
}

async function stopMediaStream(mediaStream) {
  for (const track of mediaStream?.getTracks()) {
    track.stop();
  }
}

async function getCameraStream({
  deviceId,
  width,
  height,
  facingMode,
  frameRate,
  aspectRatio,
}) {
  let cameraStream = undefined;
  const videoConstraints = {
    width: {
      ideal: width,
    },
    height: {
      ideal: height,
    },
    facingMode: { ideal: facingMode },
    frameRate: { ideal: frameRate },
    aspectRatio: { ideal: aspectRatio },
  };

  // Firefox is stricter with deviceId constraints
  // Use 'ideal' instead of 'exact' for better compatibility
  // Only use 'exact' if we have a specific deviceId and it's not "default"
  if (deviceId && deviceId !== "default") {
    videoConstraints.deviceId = { ideal: deviceId };
  }

  const constraints = {
    video: videoConstraints,
    audio: false,
  };
  try {
    const media = await navigator.mediaDevices.getUserMedia(constraints);
    cameraStream = media;
  } catch (err) {
    console.error("Could not get camera stream:", err.message);
    throw new Error(err.message);
  }
  return cameraStream;
}

async function getMicrophoneStream(deviceId = "default") {
  let microphoneTrack = undefined;
  try {
    const audioConstraints = {
      autoGainControl: true,
      echoCancellation: true,
      noiseSuppression: true,
    };

    // Firefox is stricter with deviceId constraints
    // Use 'ideal' instead of 'exact' for better compatibility
    // Only use 'exact' if we have a specific deviceId and it's not "default"
    if (deviceId && deviceId !== "default") {
      audioConstraints.deviceId = { ideal: deviceId };
    }

    const media = await navigator.mediaDevices.getUserMedia({
      video: false,
      audio: audioConstraints,
    });
    microphoneTrack = media;
  } catch (err) {
    console.error("Could not get microphone stream:", err.message);
    throw new Error(err.message);
  }
  return microphoneTrack;
}

async function getScreenshareStream() {
  let captureStream = undefined;
  try {
    captureStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        cursor: "always",
        frameRate: 30,
        resizeMode: "crop-and-scale",
      },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    throw new Error(err);
  }
  return captureStream;
}

async function getCanvasStream(whiteboardCanvasRef) {
  const canvas = whiteboardCanvasRef; // document.getElementById("yourCanvasId");
  if (!canvas) {
    throw new Error("Canvas element not found");
  }

  // Capture the canvas as a media stream
  const canvasStream = canvas.toCanvas().captureStream(30);
  return canvasStream;
}

function getIdealDevice(deviceId, devices) {
  if (!devices || devices.length === 0) return undefined;
  const deviceExists = devices.reduce(
    (foundDevice, currentDevice) =>
      foundDevice || currentDevice.value == deviceId,
    false
  );
  return deviceExists ? deviceId : devices[0].value;
}

function getDisconnectedDevices(oldDeviceArr, newDeviceArr) {
  return oldDeviceArr.filter(
    (oldDevice) =>
      newDeviceArr.findIndex(
        (newDevice) => newDevice.value === oldDevice.value
      ) === -1
  );
}

function getConnectedDevices(oldDeviceArr, newDeviceArr) {
  return newDeviceArr.filter(
    (newDevice) =>
      oldDeviceArr.findIndex(
        (oldDevice) => oldDevice.value === newDevice.value
      ) === -1
  );
}

export {
  getAvailableDevices,
  getCameraStream,
  getMicrophoneStream,
  getScreenshareStream,
  getCanvasStream,
  stopMediaStream,
  getIdealDevice,
  getDisconnectedDevices,
  getConnectedDevices,
};
