import { RotateCw, Volume2, VolumeX, Play, Pause } from "lucide-react";
import { memo, useCallback, useState, useRef, useEffect } from "react";
import usePlayer from "../../hooks/usePlayer";
import QuizCard from "../Quiz/QuizCard";
import { useViewerStreamActions } from "../../providers/ViewerStreamActions";
import NoticeCard from "./NoticeCard";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";

const VideoPlayerComponent = ({ playbackUrl, playerContainerRef }) => {
  const [metadata, setMetadata] = useState({});
  const [isQuizLive, setIsQuizLive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // const playerContainerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const { setCurrentViewerAction } = useViewerStreamActions();

  const onTimedMetadataHandler = useCallback((metadata) => {
    setMetadata(metadata);
    setIsQuizLive(true);

    setTimeout(() => {
      setMetadata({});
    }, 20000);
  }, []);

  const { loading, videoRef } = usePlayer({
    playbackUrl,
    onTimedMetadataHandler
  });

  // Auto-hide controls
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isHovering) {
        setShowControls(false);
      }
    }, 3000);
  }, [isHovering]);

  // Mouse movement handler
  const handleMouseMove = useCallback(() => {
    resetControlsTimeout();
  }, [resetControlsTimeout]);

  // Audio control functions
  const toggleMute = useCallback(() => {
    if (videoRef.current) {
      const newMutedState = !isMuted;
      videoRef.current.muted = newMutedState;
      setIsMuted(newMutedState);
    }
  }, [isMuted, videoRef]);

  const handleVolumeChange = useCallback((newVolume) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      if (newVolume === 0) {
        setIsMuted(true);
      } else if (isMuted) {
        setIsMuted(false);
      }
    }
  }, [videoRef, isMuted]);

  // Play/Pause (for VOD content)
  const togglePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  }, [videoRef]);

  // Event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleVolumeChange = () => {
      setVolume(video.volume);
      setIsMuted(video.muted);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('volumechange', handleVolumeChange);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('volumechange', handleVolumeChange);
    };
  }, [videoRef.current]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Initialize controls timeout
  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [resetControlsTimeout]);

  const onCloseAlertClick = () => {
    setMetadata({});
  };

  const { name, data } = metadata;
  const quizData = { ...metadata.data, startTime: metadata.startTime, setCurrentViewerAction: setCurrentViewerAction };
  const noticeData = { title: data?.title, message: data?.message };

  return (
    <div
      ref={playerContainerRef}
      className={cn(
        "relative w-full h-full bg-black overflow-hidden group pb-4",
        isFullscreen ? "fixed inset-0 z-50" : "rounded-lg shadow-2xl"
      )}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        playsInline
        autoPlay
        muted={isMuted}
        controls={false}
        preload="metadata"
        onClick={togglePlayPause}
      >
        Your browser does not support the video tag.
      </video>

      <div className={cn(
        "absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black flex flex-col justify-center items-center transition-opacity duration-300",
        loading || !playbackUrl ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="text-center space-y-4">
          {loading && (
            <>
              <RotateCw size={48} className="text-blue-400 animate-spin mx-auto" />
              <div className="space-y-2">
                <p className="text-white text-2xl font-semibold">Connecting to Stream</p>
                <p className="text-gray-300 text-sm">Please wait while we load the content...</p>
              </div>
            </>
          )}
        </div>

        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-4 -left-4 w-24 h-24 bg-blue-500/10 rounded-full animate-pulse"></div>
          <div className="absolute top-1/3 -right-8 w-32 h-32 bg-purple-500/10 rounded-full animate-pulse delay-1000"></div>
          <div className="absolute -bottom-8 left-1/3 w-20 h-20 bg-pink-500/10 rounded-full animate-pulse delay-500"></div>
        </div>
      </div>

      {/* Controls Overlay */}
      <div className={cn(
        "absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent transition-opacity duration-300",
        showControls && !loading ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        {/* Top Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent ml-4">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-white font-medium">LIVE</span>
            </div>
          </div>
        </div>

        {/* Center Play Button (for paused state) */}
        {!isPlaying && !loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              onClick={togglePlayPause}
              className="bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-all duration-200 rounded-full p-6 group"
            >
              <Play size={32} className="text-white ml-1 group-hover:scale-110 transition-transform" />
            </button>
          </div>
        )}

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="flex items-center justify-between">
            {/* Left side - Play/Pause */}
            <div className="flex items-center space-x-3">
              {isPlaying && <button
                onClick={togglePlayPause}
                className="text-white hover:text-gray-300 transition-colors p-2 rounded-lg hover:bg-white/10"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying && <Pause size={20} />}
              </button>
              }
            </div>

            {/* Right side - Volume and Fullscreen */}
            <div className="flex items-center space-x-3">
              {/* Volume Controls */}
              <div className="flex items-center space-x-2 bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2">
                <button
                  onClick={toggleMute}
                  className="text-white hover:text-gray-300 transition-colors"
                  aria-label={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>

                <div className="w-20">
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    onValueChange={handleVolumeChange}
                    max={1}
                    min={0}
                    step={0.1}
                    className="cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metadata Overlays */}
      <div className="absolute top-20 left-4 right-4 z-30">
        {name === "notice" && (
          <NoticeCard {...noticeData} onCloseAlertClick={onCloseAlertClick} />
        )}
      </div>

      {name === "quiz" && isQuizLive && (
        <div className="absolute bottom-20 left-4 right-4 z-30">
          <QuizCard {...quizData} setIsQuizLive={setIsQuizLive} />
        </div>
      )}
    </div>
  );
};

const VideoPlayer = memo(VideoPlayerComponent, (prevProps, nextProps) => {
  return (prevProps.playbackUrl === nextProps.playbackUrl &&
    prevProps.playerContainerRef === nextProps.playerContainerRef
  )

});

export default VideoPlayer;
