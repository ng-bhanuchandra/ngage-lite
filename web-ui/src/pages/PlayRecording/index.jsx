import ReactPlayer from 'react-player';
import { useSearchParams } from 'react-router-dom';
import { SESSION_TYPE_MEETING } from '../../utils/constants';
import { useState, useRef, useEffect } from "react"
import { TranscriptViewer } from '../../components/TranscriptViewer/transcript-viewer';
import { ScrollArea } from '../../shadcn/components/ui/scroll-area';
import VideoChat from '../../components/VideoChat';
import { MessageSquare, MessageSquareX } from 'lucide-react';
import { generatePresignedUrl, getScheduledMeetingBySessionId } from '../../api/recordings';
import { fetchAsText, isValuePresent, parseS3Url } from '../../utils/Helpers';
import { useAuth0 } from '@auth0/auth0-react';
import { useAuth } from '../../providers/AuthTokenProvider';

export default function PlayRecording() {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams?.get('sessionId')
  const sessionType = searchParams?.get('sessionType')
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeTab, setActiveTab] = useState("segments");
  const [showChat, setShowChat] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [videoLoading, setVideoLoading] = useState(true);
  const [transcription, setTranscription] = useState(null);
  const [summary, setSummary] = useState(null)
  const [title, setTitle] = useState(null)
  const videoRef = useRef(null);
  const { authToken } = useAuth()
  const { user } = useAuth0()

  // const sampleUrl ='https://d1h38nmx0ltkh3.cloudfront.net/ivs/v1/107911280745/M1e4jrtpfL5K/2024/4/18/12/4/ZlQWfmgxBkj7/media/hls/master.m3u8'
  const sampleUrl = 'https://d1h38nmx0ltkh3.cloudfront.net/ivs/v1/107911280745/M1e4jrtpfL5K/2024/4/17/10/36/NfsH2aaAgE0D/media/hls/master.m3u8'
  // const sampleUrl = 'https://d1h38nmx0ltkh3.cloudfront.net/ivs/v1/107911280745/M1e4jrtpfL5K/2024/4/17/10/45/IM8fZ6isHDDU/media/hls/master.m3u8'
  // const sampleUrl ='https://d1h38nmx0ltkh3.cloudfront.net/ivs/v1/107911280745/M1e4jrtpfL5K/2024/4/17/10/27/IJZGWLd6ZLC1/media/hls/master.m3u8'
  // const sampleUrl = "https://d1h38nmx0ltkh3.cloudfront.net/ivs/v1/107911280745/ZiGhlBmRilxj/2024/4/23/11/26/oxqWvh2FqPvC/media/hls/master.m3u8"
  useEffect(() => {
    if (sessionType === SESSION_TYPE_MEETING) {
      fetchScheduledMeeting();
    } else {
      
    }
  }, []);

  async function fetchScheduledMeeting() {
    const { result: scheduledMeeting } = await getScheduledMeetingBySessionId(
      sessionId,
      authToken
    );
    if (scheduledMeeting?.participants) {
      const isEmailValid = isValuePresent(
        user?.email,
        scheduledMeeting?.participants
      );
    }
  }

  const handleTimestampClick = (time) => {
    if (videoRef.current) {
      videoRef.current.seekTo(time, 'seconds'); // Use seekTo method
      const html5Player = videoRef.current.getInternalPlayer()
      html5Player.muted = false
      html5Player.volume = 1
      setTimeout(() => {
        setIsPlaying(true); // ensure it plays
      }, 100);
      // videoRef.current.currentTime = time
      // videoRef.current.play().catch((err) => console.error("Error playing video:", err))
    }
  }

  // Function to handle tab changes
  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  // Toggle chat visibility
  const toggleChat = () => {
    setShowChat(prev => !prev);
  };

  return (
    <>
      <div className="flex flex-col h-full overflow-hidden relative">
        <div
          className={`flex flex-col lg:flex-row w-full ${
            showChat ? "lg:space-x-4" : ""
          }`}
        >
          <div className={`${showChat ? "lg:w-2/3" : "w-full"} h-[450px]`}>
            {videoLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : recordingUrl ? (
              <ReactPlayer
                url={recordingUrl}
                controls
                playing={isPlaying}
                ref={videoRef}
                onProgress={({ playedSeconds }) =>
                  setCurrentTime(playedSeconds)
                }
                muted={false}
                width="100%"
                height="100%"
                volume={1}
                onSeek={() => {
                  // just in case the internal player got re‑muted on seek,
                  // re‑apply unmute here too
                  const p = videoRef.current?.getInternalPlayer();
                  if (p) {
                    p.muted = false;
                    p.volume = 1;
                  }
                }}
                config={{
                  file: {
                    attributes: {
                      muted: false,
                      autoPlay: true,
                      controls: true,
                    },
                  },
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 bg-gray-100 rounded-lg shadow-md">
                <p className="text-gray-600 text-lg font-medium">
                  Video not available.
                </p>
                <div className="mt-4 px-4 py-2 bg-red-100 text-red-600 font-semibold rounded-md">
                  Please try again later.
                </div>
              </div>
            )}
          </div>
          {showChat && (
            <div className="lg:w-1/3 h-[450px] overflow-hidden">
              <VideoChat
                currentTime={currentTime}
                videoRef={videoRef}
                recordingUrl={recordingUrl}
                sampleUrl={sampleUrl}
                sessionId={sessionId}
              />
            </div>
          )}
        </div>

        {/* Title section */}
        {!!title && <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
          <h1 className="text-lg font-semibold text-gray-800">{title}</h1>
        </div>}

        {/* Tabs section */}
        <div className="mx-4 mt-2 w-full flex-shrink-0">
          <div className="flex space-x-2 border-b mb-2 bg-gray-100">
            <button
              onClick={() => handleTabChange("segments")}
              className={`px-4 py-2 font-medium rounded-t-md transition-all duration-200 ${
                activeTab === "segments"
                  ? "bg-blue-100 border-b-2 border-blue-400 text-blue-700 shadow-md"
                  : "text-gray-500 hover:text-blue-500 bg-white hover:bg-blue-50"
              }`}
            >
              Transcript
            </button>
            <button
              onClick={() => handleTabChange("full")}
              className={`px-4 py-2 font-medium rounded-t-md transition-all duration-200 ${
                activeTab === "full"
                  ? "bg-blue-100 border-b-2 border-blue-400 text-blue-700 shadow-md"
                  : "text-gray-500 hover:text-blue-500 bg-white hover:bg-blue-50"
              }`}
            >
              Summary
            </button>
          </div>
        </div>

        {/* Tab content */}
        <div className="animate-fade-in flex-1 overflow-hidden">
          <ScrollArea className="max-h-full">
            {activeTab === "segments" && (
              <>
                {transcription?.segments ? (
                  <TranscriptViewer
                    transcript={transcription?.segments}
                    onTimestampClick={handleTimestampClick}
                    currentTime={currentTime}
                    maxCharacters={500}
                  />
                ) : (
                  <span>Transcript is Generating...</span>
                )}
              </>
            )}

            {activeTab === "full" && (
              <>
                {" "}
                {summary ? (
                <div className="p-6 bg-gray-50 rounded-md shadow border">
                  <p className="text-gray-700 whitespace-pre-wrap text-left">
                    {summary}
                  </p>
                </div>
                ):<span>Summary is Generating...</span>}
              </>
            )}
          </ScrollArea>
        </div>

        {/* Floating chat button */}
        <button
          onClick={toggleChat}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg transition-all duration-200 z-10"
          aria-label="Toggle video chat"
        >
          {showChat ? <MessageSquareX /> : <MessageSquare />}
        </button>
      </div>
    </>
  );
}
