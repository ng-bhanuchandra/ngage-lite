import { useState, useEffect, useContext } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/componentsv2/ui/select"
import { Label } from "@/componentsv2/ui/label"
import { CircleX, Mic } from "lucide-react"
import { LocalMediaContext } from "src/providers/LocalMediaContext";

export function AudioSettings({ showSettings = false, setShowSettings }: { showSettings?: boolean, setShowSettings?: (show: boolean) => void }) {
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
    const { localAudioDeviceId, updateLocalAudio, permissions } = useContext(LocalMediaContext);

    useEffect(() => {
        // Get available audio input devices
        navigator.mediaDevices.enumerateDevices()
            .then(devices => {
                const audioDevices = devices.filter(device => device.kind === "audioinput" && device.deviceId)
                setDevices(audioDevices)
            })
            .catch(err => console.error("Error getting audio devices:", err))
    }, [permissions])

    return (
        <div className="space-y-4 p-4 border rounded-lg bg-background/50 dark:bg-zinc-900/50 pb-8">
            {showSettings &&
                <>
                    <div className="float-right cursor-pointer" onClick={() => setShowSettings?.(false)}>
                        <CircleX className="h-4 w-4 text-red-600" />
                    </div>
                </>
            }


            <div className="flex items-center gap-2 mb-4">
                <Mic className="h-4 w-4" />
                <h3 className="text-base">Audio Settings</h3>
            </div>

            <div className="space-y-2">
                <Label htmlFor="microphone">Microphone</Label>
                <Select value={localAudioDeviceId} onValueChange={updateLocalAudio}>
                    <SelectTrigger id="microphone">
                        <SelectValue placeholder="Select microphone" />
                    </SelectTrigger>
                    <SelectContent>
                        {devices.map((device) => (
                            <SelectItem
                                key={device.deviceId}
                                value={device.deviceId || `default-${device.kind}`}
                            >
                                {device.label || `Microphone ${device.deviceId.slice(0, 5)}`}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
} 