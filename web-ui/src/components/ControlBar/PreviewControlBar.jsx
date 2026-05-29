import { useContext, useState, useEffect } from "react";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { StageLayoutContext } from "../../providers/StageLayoutContext";
import { Mic, MicOff, Settings, Video, VideoOff, Settings2 } from "lucide-react";
import Tooltip from "../Tooltip";
import { AudioSettings } from "@/componentsv2/atoms/AudioSettings";
import {VideoSettingsModal} from "../Settings/VideoSettingsModal"
import { VirtualBackgroundContext } from "../../providers/VirtualBackgroundContext"

export default function PreviewControlBar({videoRef}) {
  const { permissions, localVideoStreamRef } = useContext(LocalMediaContext);
  const { micMuted, cameraActive, isStageOwner } = useContext(UserSettingsContext);
  const { handleMicMute, handleCameraMute } = useContext(StageLayoutContext);
  const { virtualBgEnabled, virtualBgStream } = useContext(
    VirtualBackgroundContext
  );
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [showVideoSettings, setShowVideoSettings] = useState(false)
  const [blurEffect, setBlurEffect] = useState("none")
  const [background, setBackground] = useState("none")

  useEffect(() => {
    if (videoRef.current) {
        // setStream(virtualBgStream)
        videoRef.current.srcObject = virtualBgEnabled ? virtualBgStream: localVideoStreamRef.current;
    }
  }, [virtualBgEnabled, virtualBgStream])

  return (
    <div className="flex items-center justify-center gap-4">
      {!showAudioSettings && (
        <>
          <Tooltip content={micMuted ? "Unmute" : "Mute"}>
            <button
              className={`${
                micMuted
                  ? "bg-red-500 border-red-500"
                  : "bg-green-500 border-green-500"
              } text-white rounded-full border-2 p-2 focus:outline-none`}
              onClick={() => handleMicMute(isStageOwner)}
              disabled={!permissions}
            >
              {micMuted ? (
                <MicOff className="h-4 w-4 md:h-6 md:w-6" />
              ) : (
                <Mic className="h-4 w-4 md:h-6 md:w-6" />
              )}
            </button>
          </Tooltip>
          <Tooltip
            content={cameraActive ? "Turn off camera" : "Turn on camera"}
          >
            <button
              className={`${
                cameraActive
                  ? "bg-green-500 border-green-500"
                  : "bg-red-500 border-red-500"
              } text-white rounded-full border-2 p-2 focus:outline-none`}
              onClick={() => handleCameraMute(isStageOwner)}
              disabled={!permissions}
            >
              {cameraActive ? (
                <Video className="h-4 w-4 md:h-6 md:w-6" />
              ) : (
                <VideoOff className="h-4 w-4 md:h-6 md:w-6" />
              )}
            </button>
          </Tooltip>

          <Tooltip content={"Audio settings"}>
            <button
              variant="outline"
              size="icon"
              className="rounded-full border-2 p-2 bg-gray/20 text-white hover:bg-white/30 border-white/20 transition-all"
              onClick={() => setShowAudioSettings(!showAudioSettings)}
            >
              <Settings className="h-4 w-4 md:h-6 md:w-6" />
            </button>
          </Tooltip>

          <Tooltip content={"Video settings"}>
            <button
              variant="outline"
              size="icon"
              className="rounded-full border-2 p-2 bg-gray/20 text-white hover:bg-white/30 border-white/20 transition-all"
              onClick={() => setShowVideoSettings(!showVideoSettings)}
            >
              <Settings2 className="h-4 w-4 md:h-6 md:w-6" />
            </button>
          </Tooltip>
        </>
      )}
      {showAudioSettings && (
        <AudioSettings
          showSettings={showAudioSettings}
          setShowSettings={setShowAudioSettings}
        />
      )}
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
    </div>
  );
}
