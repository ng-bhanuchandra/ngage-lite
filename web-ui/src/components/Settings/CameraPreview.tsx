import { useContext, useEffect, useRef, useState } from "react"
import { Button } from "@/componentsv2/ui/button"
import { Video, VideoOff, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { VideoSettingsModal } from "./VideoSettingsModal"
import { LocalMediaContext } from "src/providers/LocalMediaContext"
import { UserSettingsContext } from "src/providers/UserSettingsContext"
import { VirtualBackgroundContext } from "src/providers/VirtualBackgroundContext"
import { StageLayoutContext } from "src/providers/StageLayoutContext"

interface CameraPreviewProps {
    onStreamReady?: (stream: MediaStream) => void
    onError?: (error: Error) => void
}

export function CameraPreview({ onStreamReady, onError }: CameraPreviewProps) {
    const { handleMicMute, handleCameraMute } = useContext(StageLayoutContext);
    const { virtualBgEnabled, virtualBgStream } = useContext(
        VirtualBackgroundContext
    );
    const videoRef = useRef<HTMLVideoElement>(null)
    // const [stream, setStream] = useState<MediaStream | null>(null)
    const [isHovered, setIsHovered] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [showVideoSettingsModal, setShowVideoSettingsModal] = useState(false)

    const { localVideoStreamRef } = useContext(LocalMediaContext);
    const { cameraActive, localVideoMirror } = useContext(UserSettingsContext);
    const [blurEffect, setBlurEffect] = useState<"none" | "standard" | "full">("none")
    const [background, setBackground] = useState<string>("none")

    // useEffect(() => {
    //     localVideoStreamRef.current = stream
    //     return () => {
    //         if (stream) {
    //             stream.getTracks().forEach(track => track.stop())
    //             localVideoStreamRef.current = null
    //         }
    //     }
    // }, [stream, localVideoStreamRef])

    // useEffect(() => {
    //   if (cameraActive) {
    //     startVideo();
    //   } else {
    //     stopVideo();
    //   }
    // }, [cameraActive]);

    useEffect(() => {
        if (videoRef.current) {
            // setStream(virtualBgStream)
            videoRef.current.srcObject = virtualBgEnabled ? virtualBgStream : localVideoStreamRef.current;
        }
    }, [virtualBgEnabled, virtualBgStream, localVideoStreamRef.current])

    const initializeVideo = async (mediaStream: MediaStream) => {
        return new Promise<void>((resolve, reject) => {
            if (!videoRef.current) {
                reject(new Error("Video element not found"))
                return
            }

            const videoElement = videoRef.current
            videoElement.srcObject = mediaStream

            let cleanedUp = false
            const cleanup = () => {
                if (cleanedUp) return
                cleanedUp = true
                clearTimeout(timeoutId)
                videoElement.removeEventListener("canplay", handleCanPlay)
                videoElement.removeEventListener("error", handleError)
            }

            const handleCanPlay = () => {
                cleanup()
                videoElement.play()
                    .then(() => resolve())
                    .catch((err) => reject(err))
            }

            const handleError = () => {
                cleanup()
                reject(new Error("Video element error"))
            }

            videoElement.addEventListener("canplay", handleCanPlay, { once: true })
            videoElement.addEventListener("error", handleError, { once: true })

            // Set a timeout for initialization
            const timeoutId = setTimeout(() => {
                cleanup()
                reject(new Error("Video initialization timeout"))
            }, 10000)
        })
    }

    const startVideo = async () => {
        if (isLoading) return
        setIsLoading(true)

        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: "user",
                }
            })

            const stream = virtualBgEnabled ? virtualBgStream : mediaStream;

            await initializeVideo(stream)
            // setStream(mediaStream)
            handleCameraMute();
            onStreamReady?.(mediaStream)
        } catch (err) {
            console.error("Camera error:", err)
            onError?.(err as Error)

            if ((err as Error).name === "NotAllowedError") {
                toast.error("Camera access denied. Please allow camera access in your browser settings.")
            } else if ((err as Error).name === "NotFoundError") {
                toast.error("No camera found. Please connect a camera and try again.")
            } else if ((err as Error).name === "NotReadableError") {
                toast.error("Camera is in use by another application. Please close other apps using the camera.")
            } else {
                toast.error("Failed to start camera. Please try again.")
            }
        } finally {
            setIsLoading(false)
        }
    }

    const stopVideo = () => {
        // if (stream) {
        //     stream.getTracks().forEach(track => track.stop())
        //     if (videoRef.current) {
        //         videoRef.current.srcObject = null
        //     }
        //     setStream(null)
        // }
        handleCameraMute();
    }

    const toggleVideo = () => {
        if (isLoading) return
        if (cameraActive) {
            stopVideo()
        } else {
            startVideo()
        }
    }

    // Cleanup on unmount
    // useEffect(() => {
    //     return () => {
    //         if (stream) {
    //             stream.getTracks().forEach(track => track.stop())
    //         }
    //     }
    // }, [stream])

    return (
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black dark:from-zinc-900 dark:to-zinc-800">
            <div className={cn(
                "absolute inset-0",
                cameraActive ? "block" : "hidden"
            )}>
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full object-cover ${localVideoMirror && "scale-x-[-1]"}`}
                />
            </div>

            {!cameraActive && (
                <div
                    className="absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-3 transition-all duration-200 ease-in-out cursor-pointer"
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    onClick={toggleVideo}
                >
                    <div className={cn(
                        "relative flex items-center justify-center transition-transform duration-300",
                        isHovered ? "scale-110" : "scale-100"
                    )}>
                        <VideoOff
                            className={cn(
                                "h-12 w-12 text-zinc-400 dark:text-zinc-500",
                                isLoading && "animate-pulse"
                            )}
                            strokeWidth={1.5}
                        />
                        <div className={cn(
                            "absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300",
                            isHovered ? "opacity-100" : "opacity-0"
                        )}>
                            <Video className="h-12 w-12 text-zinc-600 dark:text-zinc-300" strokeWidth={1.5} />
                        </div>
                    </div>
                    <p className={cn(
                        "text-sm font-medium text-zinc-500 dark:text-zinc-400 transition-opacity duration-300",
                        isHovered ? "opacity-100" : "opacity-100",
                        isLoading && "animate-pulse"
                    )}>
                        {isLoading ? "Starting camera..." : "Click to turn on camera"}
                    </p>
                </div>
            )}

            <div className="absolute bottom-3 right-3 flex gap-2">
                <Button
                    size="icon"
                    type="button"
                    variant="secondary"
                    className={cn(
                        "h-9 w-9 rounded-full bg-white/90 shadow-lg backdrop-blur-sm transition-all duration-200 dark:bg-zinc-800/90",
                        isHovered ? "scale-110" : "scale-100",
                        cameraActive ? "hover:bg-red-50 dark:hover:bg-red-950/50" : "hover:bg-emerald-50 dark:hover:bg-emerald-950/50",
                        isLoading && "opacity-50 cursor-not-allowed"
                    )}
                    onClick={toggleVideo}
                    disabled={isLoading}
                >
                    {cameraActive ? (
                        <VideoOff className="h-4 w-4 text-zinc-600 dark:text-zinc-300" strokeWidth={1.5} />
                    ) : (
                        <Video
                            className={cn(
                                "h-4 w-4 text-zinc-600 dark:text-zinc-300",
                                isLoading && "animate-spin"
                            )}
                            strokeWidth={1.5}
                        />
                    )}
                </Button>
                <Button
                    size="icon"
                    type="button"
                    variant="secondary"
                    className="h-9 w-9 rounded-full bg-white/90 shadow-lg backdrop-blur-sm transition-all duration-200 dark:bg-zinc-800/90 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                    onClick={() => setShowVideoSettingsModal(true)}
                    aria-label="Configure video settings"
                >
                    <Settings className="h-4 w-4 text-zinc-600 dark:text-zinc-300" strokeWidth={1.5} />
                </Button>
            </div>

            {showVideoSettingsModal && <VideoSettingsModal open={showVideoSettingsModal} onOpenChange={setShowVideoSettingsModal} blurEffect={blurEffect} setBlurEffect={setBlurEffect} background={background} setBackground={setBackground} />}
        </div>
    )
} 