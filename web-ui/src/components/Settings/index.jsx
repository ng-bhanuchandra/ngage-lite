import { Button } from "@/components/ui/button";
import { useContext, useState } from "react";
import { BroadcastLayoutContext } from "../../providers/BroadcastLayoutContext";
import { BroadcastMixerContext } from "../../providers/BroadcastMixerContext";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { DialogContext } from "../../providers/ModalContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import Select from "../Select";
import Switch from "../Switch";

export default function Settings() {
  const {
    setSavedVideoDeviceId,
    setSavedAudioDeviceId,
    localVideoMirror,
    setLocalVideoMirror,
    saveSettings,
    setSaveSettings,
    clearSavedSettings,
    micMuted,
    setMicMuted,
    setCameraActive,
  } = useContext(UserSettingsContext);

  const {
    audioDevices,
    videoDevices,
    localVideoDeviceId,
    localAudioStreamRef,
    localAudioDeviceId,
    updateLocalAudio,
    updateLocalVideo,
  } = useContext(LocalMediaContext);

  // const { micMuted, setMicMuted } = useContext(BroadcastMixerContext);
  const { refreshCurrentScene } = useContext(BroadcastLayoutContext);
  const { closeDialog } = useContext(DialogContext);

  const [_videoDevice, _setVideoDevice] = useState(localVideoDeviceId);
  const [_audioDevice, _setAudioDevice] = useState(localAudioDeviceId);

  const [_localVideoMirror, _setLocalVideoMirror] = useState(localVideoMirror);

  const [savingSettings, setSavingSettings] = useState(false);

  const handleLocalModalSave = async (e) => {
    setSavingSettings(true);

    let sceneRefreshRequired = false;
    let _videoStream = undefined;

    if (_videoDevice !== localVideoDeviceId) {
      _videoStream = await updateLocalVideo(_videoDevice);
      setCameraActive(true);
      sceneRefreshRequired = true;
    }

    if (_audioDevice !== localAudioDeviceId) {
      await updateLocalAudio(_audioDevice);
      setMicMuted(false);
      sceneRefreshRequired = true;
    }

    if (_localVideoMirror !== localVideoMirror) {
      setLocalVideoMirror(_localVideoMirror);
    }

    if (sceneRefreshRequired) {
      await refreshCurrentScene({
        cameraContent: _videoStream,
        cameraId: _videoDevice,
        micContent: localAudioStreamRef.current,
        micId: _audioDevice,
        showMuteIcon: micMuted,
      });
    }

    if (saveSettings) {
      setSavedVideoDeviceId(_videoDevice);
      setSavedAudioDeviceId(_audioDevice);
      setSavingSettings(true);
    }

    closeDialog();
  };

  return (
    <div className="flex flex-col gap-2">
      <Select
        items={videoDevices}
        name={"Webcam"}
        id={"webcam-select"}
        onChange={(option) => {
          _setVideoDevice(option.value);
        }}
        defaultValue={_videoDevice}
      />
      <Switch
        label="Mirror webcam preview"
        onChange={(checked) => {
          _setLocalVideoMirror(checked);
        }}
        defaultValue={_localVideoMirror}
      />

      <Select
        items={audioDevices}
        name={"Mic"}
        id={"mic-select"}
        onChange={_setAudioDevice}
        defaultValue={_audioDevice}
      />

      <Switch
        label="Remember my settings on this browser"
        onChange={(checked) => {
          console.log("Checked", checked);
          setSaveSettings(checked);
        }}
        defaultValue={saveSettings}
      />

      <Button
        type="primary"
        variant="default"
        fullWidth={true}
        onClick={handleLocalModalSave}
        loading={savingSettings}
      >
        Save
      </Button>
    </div>
  );
}
