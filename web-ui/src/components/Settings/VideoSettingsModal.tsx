import { useContext, useEffect, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/componentsv2/ui/dialog"
import { Label } from "@/componentsv2/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/componentsv2/ui/select"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { X, Wand2, Ban, CircleDashed, CircleDotDashed, Sun, Sparkles, FlipHorizontal } from "lucide-react"
import { backgrounds } from "../../constants"
import { Switch } from "@/componentsv2/ui/switch"
import { LocalMediaContext } from "src/providers/LocalMediaContext"
import { VirtualBackgroundContext } from "src/providers/VirtualBackgroundContext"
import { UserSettingsContext } from "src/providers/UserSettingsContext"

function ElegantShape({
    className,
    delay = 0,
    width = 400,
    height = 100,
    rotate = 0,
    gradient = "from-white/[0.08]",
}: {
    className?: string
    delay?: number
    width?: number
    height?: number
    rotate?: number
    gradient?: string
}) {
    return (
        <motion.div
            initial={{
                opacity: 0,
                y: -50,
                rotate: rotate - 15,
            }}
            animate={{
                opacity: 1,
                y: 0,
                rotate: rotate,
            }}
            transition={{
                duration: 2.4,
                delay,
                ease: [0.23, 0.86, 0.39, 0.96],
                opacity: { duration: 1.2 },
            }}
            className={cn("absolute", className)}
        >
            <motion.div
                animate={{
                    y: [0, 15, 0],
                }}
                transition={{
                    duration: 12,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                }}
                style={{
                    width,
                    height,
                }}
                className="relative"
            >
                <div
                    className={cn(
                        "absolute inset-0 rounded-full",
                        "bg-gradient-to-r to-transparent",
                        gradient,
                        "backdrop-blur-[2px] border-2 border-white/[0.15]",
                        "shadow-[0_8px_32px_0_rgba(255,255,255,0.1)]",
                        "after:absolute after:inset-0 after:rounded-full",
                        "after:bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.2),transparent_70%)]"
                    )}
                />
            </motion.div>
        </motion.div>
    )
}

// Atomic, world-class video settings modal with beautiful, responsive split layout
interface VideoSettingsModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCameraChange?: (deviceId: string) => void
    blurEffect: "none" | "standard" | "full"
    setBlurEffect: (blurEffect: "none" | "standard" | "full") => void
    background: string
    setBackground: (background: string) => void
}

export function VideoSettingsModal({ open, onOpenChange, onCameraChange, blurEffect, setBlurEffect, background, setBackground }: VideoSettingsModalProps) {
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
    const [selectedDevice, setSelectedDevice] = useState<string>("")
    const [brightness, setBrightness] = useState(false)
    const [softFocus, setSoftFocus] = useState(false)
    const { localVideoMirror: mirrorVideo, setLocalVideoMirror: setMirrorVideo, setVbgIndex } = useContext(UserSettingsContext);
    const videoRef = useRef<HTMLVideoElement>(null)
    const [stream, setStream] = useState<MediaStream | null>(null)

    const {
        localVideoStreamRef,
    } = useContext(LocalMediaContext);

    const { virtualBgEnabled, virtualBgStream, disableVirtualBg, enableVirtualBg } = useContext(
        VirtualBackgroundContext
    );

    // Fetch available cameras
    useEffect(() => {
        if (!open) return
        navigator.mediaDevices.enumerateDevices().then(devices => {
            const videoDevices = devices.filter(d => d.kind === "videoinput")
            setDevices(videoDevices)
            if (videoDevices.length > 0 && !selectedDevice) {
                setSelectedDevice(videoDevices[0].deviceId)
            }
        })
    }, [open])

    // Start video stream
    useEffect(() => {
        if (!open || !selectedDevice) return
        navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: selectedDevice } } })
            .then(mediaStream => {
                setStream(mediaStream)
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream
                    localVideoStreamRef.current = mediaStream;
                }
            })
            .catch(() => setStream(null))
        return () => {
            if (stream) stream.getTracks().forEach(track => track.stop())
        }
    }, [open, selectedDevice])

    const handleRemoveVirtualBg = () => {
        setBackground("none");
        disableVirtualBg();
        setVbgIndex(-1);
    };

    const handleEnableBg = (background) => {
        try {
            enableVirtualBg(backgrounds[background], blurEffect !== "none" ? blurEffect : null);
            setVbgIndex(Object.keys(backgrounds).indexOf(background));
        } catch (error) {
            console.error("Failed to set virtual background:", error);
        }
    };

    const handleBgBlur = (blurEffect) => {
        try {
            enableVirtualBg(backgrounds["ngenux"], true, blurEffect);
            setVbgIndex(999);
        } catch (error) {
            console.error("Failed to apply blur effect:", error);
        }
    };

    useEffect(() => {
        if (blurEffect === "none" && background === "none") {
            handleRemoveVirtualBg();
        } else if (blurEffect !== "none") {
            handleBgBlur(blurEffect);
        } else if (background !== "none") {
            handleEnableBg(background);
        }
    }, [
        blurEffect,
        background,
    ]);

    useEffect(() => {
        if (videoRef.current) {
            setStream(virtualBgStream)
            videoRef.current.srcObject = virtualBgEnabled ? virtualBgStream : localVideoStreamRef.current;
        }
    }, [virtualBgEnabled, virtualBgStream, localVideoStreamRef.current])

    const handleCameraChange = (deviceId: string) => {
        setSelectedDevice(deviceId)
        onCameraChange?.(deviceId)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn(
                "w-[65vw] p-0 rounded-xl relative",
                "max-w-none !max-w-none sm:!max-w-none lg:!max-w-none",
                "fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%]",
                "!my-0 !mt-0 !mb-0"
            )}>
                {/* Close Button - Absolute positioned on top */}
                <div className="absolute right-4 top-4 z-50">
                    <button
                        onClick={() => onOpenChange(false)}
                        className="rounded-full p-2 hover:bg-white/10 transition-colors"
                    >
                        <X className="h-5 w-5 text-white" />
                    </button>
                </div>

                <div className="flex h-[65vh] max-h-[85vh]">
                    {/* Left Section: Controls */}
                    <div className="w-[600px] min-w-[400px] p-10 overflow-y-auto bg-background rounded-2xl">
                        <DialogHeader className="mb-10">
                            <DialogTitle className="text-3xl font-semibold">Video Settings</DialogTitle>
                        </DialogHeader>

                        <div className="space-y-8">
                            {/* Camera Selection */}
                            <div className="w-full">
                                <Label htmlFor="camera" className="text-lg font-medium mb-3 block">Camera</Label>
                                <Select value={selectedDevice} onValueChange={handleCameraChange}>
                                    <SelectTrigger id="camera">
                                        <SelectValue placeholder="Select camera" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {devices.map(device => (
                                            <SelectItem key={device.deviceId} value={device.deviceId || `default-${device.kind}`}>
                                                {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Background Effects */}
                            <div className="w-full space-y-4">
                                <Label className="text-lg font-medium">Background Effects</Label>

                                {/* Effects Tabs */}
                                <div className="inline-flex items-center rounded-lg bg-muted p-1 w-full mb-4">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleRemoveVirtualBg();
                                            setBlurEffect("none");
                                        }}
                                        className={cn(
                                            "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex-1",
                                            blurEffect === "none" && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        <Ban className="h-4 w-4" />
                                        None
                                    </button>
                                    {/* <button
                                        type="button"
                                        onClick={() => {
                                            handleRemoveVirtualBg();
                                            setBlurEffect("standard");
                                        }}
                                        className={cn(
                                            "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex-1",
                                            blurEffect === "standard" && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        <CircleDashed className="h-4 w-4" />
                                        Standard Blur
                                    </button> */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleRemoveVirtualBg();
                                            setBlurEffect("full");
                                        }}
                                        className={cn(
                                            "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex-1",
                                            blurEffect === "full" && "bg-background text-foreground shadow-sm"
                                        )}
                                    >
                                        <CircleDotDashed className="h-4 w-4" />
                                        Blur Mode
                                    </button>
                                </div>

                                {/* Background Grid */}
                                <div className="grid grid-cols-4 gap-2 mt-4">
                                    {Object.entries(backgrounds).map(([key, url]) => (
                                        <button
                                            key={key}
                                            onClick={() => {
                                                setBlurEffect("none");
                                                setBackground(key);
                                            }}
                                            className={cn(
                                                "relative h-20 rounded-lg overflow-hidden border-2 transition-all",
                                                background === key ? "border-primary" : "border-transparent hover:border-primary/50"
                                            )}
                                        >
                                            {url ? (
                                                <img
                                                    src={url}
                                                    alt={key}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                                                    <Ban className="w-6 h-6 text-gray-400" />
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-black/40 flex items-end p-2">
                                                <span className="text-xs text-white font-medium capitalize">
                                                    {key}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Appearance Settings */}
                            <div className="w-full space-y-4">
                                <Label className="text-lg font-medium">Appearance</Label>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <Sun className="h-4 w-4 text-muted-foreground" />
                                            <Label className="text-sm">Adjust brightness</Label>
                                        </div>
                                        <Switch
                                            checked={brightness}
                                            onCheckedChange={setBrightness}
                                            aria-label="Toggle brightness"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <Sparkles className="h-4 w-4 text-muted-foreground" />
                                            <Label className="text-sm">Soft focus</Label>
                                        </div>
                                        <Switch
                                            checked={softFocus}
                                            onCheckedChange={setSoftFocus}
                                            aria-label="Toggle soft focus"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <FlipHorizontal className="h-4 w-4 text-muted-foreground" />
                                            <Label className="text-sm">Mirror my video</Label>
                                        </div>
                                        <Switch
                                            checked={mirrorVideo}
                                            onCheckedChange={setMirrorVideo}
                                            aria-label="Toggle video mirroring"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Section: Video Preview with Geometric Background */}
                    <div className="flex-1 relative bg-[#030303] flex items-center justify-center p-8 rounded-2xl rounded-l-none rounded-r-xl overflow-hidden">
                        {/* Geometric Background */}
                        <div className="absolute inset-0 z-0 bg-gradient-to-br from-indigo-500/[0.05] via-transparent to-rose-500/[0.05] blur-3xl" />

                        <div className="absolute inset-0 z-0">
                            <ElegantShape
                                delay={0.3}
                                width={300}
                                height={80}
                                rotate={12}
                                gradient="from-indigo-500/[0.50]"
                                className="left-[-5%] top-[10%]"
                            />
                            <ElegantShape
                                delay={0.4}
                                width={250}
                                height={60}
                                rotate={-15}
                                gradient="from-rose-500/[0.50]"
                                className="right-[0%] top-[75%]"
                            />
                            <ElegantShape
                                delay={0.5}
                                width={200}
                                height={50}
                                rotate={-8}
                                gradient="from-green-500/[0.50]"
                                className="left-[10%] bottom-[10%]"
                            />
                        </div>

                        {/* Video Preview */}
                        <div className="relative z-20 w-full aspect-video max-w-4xl mx-auto">
                            <div className="absolute inset-0 rounded-3xl overflow-hidden bg-black/20 border border-white/10">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className={cn(
                                        "w-full h-full object-cover rounded-3xl",
                                        mirrorVideo && "scale-x-[-1]"
                                    )}
                                    style={{
                                        filter: cn(
                                            brightness && "brightness(1.2)",
                                            softFocus && "saturate(1.1) contrast(0.95)"
                                        )
                                    }}
                                />
                            </div>
                        </div>

                        {/* Overlay Gradient */}
                        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#030303] via-transparent to-[#030303]/80 pointer-events-none" />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
} 