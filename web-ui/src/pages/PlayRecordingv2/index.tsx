import { useState, useEffect, useRef } from "react"
import { useAuth } from "src/providers/AuthTokenProvider";
import { useNavigate, useSearchParams } from "react-router-dom"

import { Badge } from "@/componentsv2/ui/badge"
import { Input } from "@/componentsv2/ui/input"
import { Button } from "@/componentsv2/ui/button"
import { Card, CardContent } from "@/componentsv2/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/componentsv2/ui/tabs"
import {
    ChevronRight,
    MessageCircle,
    X,
    Send,
    Sparkles,
    Clock,
    Download,
    Search,
    Info,
} from "lucide-react"

import Loader from "src/components/ui/Loader";
import { SESSION_TYPE_MEETING } from "src/utils/constants";
import { fetchAsText, isValuePresent, parseS3Url } from '../../utils/Helpers';
import { generatePresignedUrl, getScheduledMeetingBySessionId } from '../../api/recordings';
import { BottomNav } from "@/componentsv2/molecules/navigation/bottom-nav";
import ChatHistory from "../ChatHistory";

export default function PlayRecordingv2() {
    const navigate = useNavigate()
    const { user, loading: userLoading, authToken } = useAuth()

    const videoRef = useRef(null)
    const playerContainerRef = useRef<HTMLDivElement>(null)

    const [searchParams] = useSearchParams()
    const sessionId = searchParams?.get('sessionId')
    const sessionType = searchParams?.get('sessionType')

    const [title, setTitle] = useState(null);
    const [summary, setSummary] = useState(null);
    const [question, setQuestion] = useState("");
    const [tags, setTags] = useState([]);
    const [keyTopics, setKeyTopics] = useState([]);
    const [learningOutcomes, setLearningOutcomes] = useState([]);
    const [currentTime, setCurrentTime] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [recordingUrl, setRecordingUrl] = useState("");
    const [videoLoading, setVideoLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [transcription, setTranscription] = useState(null);
    const [isAskingQuestion, setIsAskingQuestion] = useState(false);
    const [videoError, setVideoError] = useState<string | null>(null);
    const [activeTranscriptIndex, setActiveTranscriptIndex] = useState(0);
    const [transcriptSearchQuery, setTranscriptSearchQuery] = useState("");
    // const [width, setWidth] = useState(350);
    const [activeTab, setActiveTab] = useState('transcript');

    const [aiResponses, setAiResponses] = useState<Array<{
        id: string;
        question: string;
        answer: string;
        timestamp: string;
        videoTime: number;
    }>>([])

    useEffect(() => {
        if (sessionType === SESSION_TYPE_MEETING) {
            fetchScheduledMeeting();
        }
    }, []);

    useEffect(() => {
        if (!userLoading && !user) {
            navigate("/login")
        }
    }, [user, userLoading, navigate])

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

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime)

            const timeInSeconds = videoRef.current.currentTime
            const transcriptIndex = transcription.segments.findIndex((item, index, array) => {
                const itemTimeInSeconds = convertTimestampToSeconds(item.start)
                const nextItemTimeInSeconds = index < array.length - 1
                    ? convertTimestampToSeconds(array[index + 1].start)
                    : Infinity

                return timeInSeconds >= itemTimeInSeconds && timeInSeconds < nextItemTimeInSeconds
            })

            if (transcriptIndex !== -1 && transcriptIndex !== activeTranscriptIndex) {
                setActiveTranscriptIndex(transcriptIndex)
            }
        }
    }

    const jumpToTranscript = (timestamp: string) => {
        if (videoRef.current) {
            try {
                const timeInSeconds = convertTimestampToSeconds(timestamp)
                videoRef.current.currentTime = timeInSeconds
                setCurrentTime(timeInSeconds)

                setVideoError(null)

                if (!isPlaying) {
                    const playPromise = videoRef.current.play()

                    if (playPromise !== undefined) {
                        playPromise
                            .then(() => {
                                setIsPlaying(true)
                            })
                            .catch(error => {
                                console.error("Error playing video:", error)
                                setVideoError("Failed to play video. Please try again.")
                                setIsPlaying(false)
                            })
                    }
                }
            } catch (error) {
                console.error("Error jumping to transcript:", error)
                setVideoError("An error occurred while navigating the video.")
            }
        }
    }

    const convertTimestampToSeconds = (timestamp: string) => {
        const [minutes, seconds] = timestamp.split(':').map(Number)
        return minutes * 60 + seconds
    }

    const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
        console.error("Video error:", e)
        setVideoError("There was an error loading the video.")
        setIsPlaying(false)
    }

    const handleAskQuestion = () => {
        if (!question.trim()) return;

        setIsProcessing(true);
        setTimeout(() => {
            const newResponse = {
                id: `q-${Date.now()}`,
                question: question,
                answer: 'This is a simulated AI response to your question.',
                timestamp: new Date().toLocaleTimeString(),
                videoTime: currentTime
            };

            setAiResponses(prev => [newResponse, ...prev]);
            setQuestion("");
            setIsProcessing(false);
        }, 1500);
    };

    const downloadTranscript = () => {
        // Format transcript for download
        const formattedTranscript = transcription.segments.map(item => {
            return `[${item.start}] - [${item.end}]: ${item.text}`;
        }).join('\n\n');

        // Create a blob and download link
        const blob = new Blob([formattedTranscript], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title}-transcript.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    function formatTime(seconds: number): string {
        const minutes = Math.floor(seconds / 60)
        const remainingSeconds = Math.floor(seconds % 60)
        return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
    }


    const handleCloseChat = () => {
        setActiveTab('transcript');
    };

    if (userLoading)
        return <Loader />

    return (
        <div className="flex min-h-screen flex-col bg-gradient-to-b from-white to-indigo-50">
            <div className="flex flex-1">

                <div className="flex-1 flex flex-col">
                    <div className="container mx-auto py-4 px-4 md:px-6 flex-1">
                        {/* Header */}
                        <div className="mb-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-2xl font-semibold">{title ?? ''}</h1>
                                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                                        <span
                                            className="hover:text-primary cursor-pointer"
                                            onClick={() => navigate('/teacher')}
                                        >
                                            Dashboard
                                        </span>
                                        <ChevronRight className="h-3 w-3 mx-2" />
                                        <span
                                            className="hover:text-primary cursor-pointer"
                                            onClick={() => navigate('/past-sessions')}
                                        >
                                            Recordings
                                        </span>
                                        <ChevronRight className="h-3 w-3 mx-2" />
                                        {/* <span className="mx-2 text-muted-foreground">|</span> */}
                                    </div>
                                </div>
                                {/* <div className="flex items-center gap-2">
                                    <Button variant="outline" size="sm">
                                        <Share2 className="h-4 w-4 mr-2" />
                                        Share
                                    </Button>
                                </div> */}
                            </div>
                        </div>

                        {/* Main Content */}
                        <div className={`grid grid-cols-1 ${activeTab === "ai-chat" ? "md:grid-cols-4" : "md:grid-cols-3"} gap-6 transition-all duration-300`}>
                            {/* Left Column (2/3) - Video and Description */}
                            <div className="md:col-span-2 space-y-4 ">
                                {/* Video Player */}
                                <Card className="overflow-hidden h-[550px] border rounded-t-lg rounded-b-none pt-0 pb-0 m-0">
                                    <div
                                        ref={playerContainerRef}
                                        className="relative bg-black h-full"
                                    >
                                        {videoLoading ? (
                                            <div className="flex items-center justify-center h-full">
                                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                            </div>
                                        ) :
                                            recordingUrl ? (
                                                <video
                                                    ref={videoRef}
                                                    className="w-full h-full object-contain"
                                                    onTimeUpdate={handleTimeUpdate}
                                                    // onLoadedMetadata={handleLoadedMetadata}
                                                    onPlay={() => setIsPlaying(true)}
                                                    onPause={() => setIsPlaying(false)}
                                                    onError={handleVideoError}
                                                    controls={true}
                                                    autoPlay={false}
                                                    preload="auto"
                                                >
                                                    <source src={recordingUrl} type="video/mp4" />
                                                    Your browser does not support the video tag.
                                                </video>
                                            ) : (
                                                <div className="flex items-center justify-center w-full h-full text-white text-lg">Loading video...</div>
                                            )}

                                        {/* Video Error Message */}
                                        {videoError && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black">
                                                <div className="text-center p-4">
                                                    <p className="mb-2">{videoError}</p>
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => setVideoError(null)}
                                                        className="hover:bg-white/50 bg-white"
                                                    >
                                                        Dismiss
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </Card>

                                {/* AI Video Assistant Bar */}
                                <div className="relative group -mt-1">
                                    {/* Gradient background with animation */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-indigo-400/10 to-indigo-500/10 rounded-t-none rounded-b-md blur-sm group-hover:blur-md transition-all duration-300"></div>
                                    {/* Content */}
                                    <div className="relative bg-white/95 border border-t-0 rounded-t-none rounded-b-md py-2 px-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 rounded-full p-1.5">
                                                    <Sparkles className="h-4 w-4 text-white" />
                                                </div>
                                                <p className="text-sm font-medium text-gray-700">Ask questions about the video content</p>
                                            </div>             
                                               <div className="flex items-center gap-2">
                                               
                                                   <div
                                                        onClick={() => {
                                                            setActiveTab('ai-chat');
                                                        }}
                                                        className="cursor-pointer"
                                                    >
                                                        <div className="bg-gradient-to-r from-[#6366F1] via-[#5046E5] to-[#4338CA] hover:from-[#5046E5] hover:via-[#4338CA] hover:to-[#3730A3] rounded-full px-4 py-1.5 flex justify-between items-center transition-all duration-300 w-[240px] shadow-sm hover:shadow-md group">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex items-center justify-center h-full">
                                                                    <Sparkles className="h-3.5 w-3.5 text-white" />
                                                                </div>
                                                                <div className="flex flex-col">
                                                                    <span className="text-white font-medium text-[13px] leading-none">AI Chat & History</span>
                                                                    <span className="text-[10px] text-white/70 leading-tight mt-0.5">Ask questions or view past chats</span>
                                                                </div>
                                                            </div>
                                                            <ChevronRight className="h-4 w-4 text-white/70 transition-transform duration-300 group-hover:translate-x-0.5" />
                                                        </div>
                                                    </div>
                                            </div>
                                        </div>
                                        
                                        {/* here goes chat */}
                                    </div>
                                </div>

                                {/* Summary Tabs */}
                                <Card>
                                    <CardContent className="p-4 pt-0">
                                        <Tabs defaultValue="summary">
                                            <TabsList className="mb-4 gap-4">
                                                <TabsTrigger value="summary">Summary</TabsTrigger>
                                                <TabsTrigger value="smartTags">Smart Tags</TabsTrigger>
                                                <TabsTrigger value="keyTopics">Key Topics</TabsTrigger>
                                                <TabsTrigger value="learningOutcomes">Learning Outcome</TabsTrigger>
                                            </TabsList>                              
                                            <TabsContent value="summary">
                                                <div className="space-y-4">
                                                    <div className="p-6 rounded-md shadow border">
                                                        <p className="text-darkMode-gray-700 whitespace-pre-wrap text-left">
                                                            {summary ?? "Generating summary..."}
                                                        </p>
                                                    </div>
                                                    {/* <div>
                                                        <h3 className="text-sm font-medium mb-2">Key Points</h3>
                                                        <span className="text-sm">Ethical considerations in AI implementation must address bias in training data, ensure transparency in AI decision-making, and protect student privacy when collecting and analyzing student data.</span>
                                                    </div> */}
                                                </div>
                                            </TabsContent>

                                            <TabsContent value="smartTags">
                                                <div>
                                                    <p className="text-sm text-muted-foreground mb-3">AI-generated tags to help categorize and search this content:</p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {tags?.map((tag, index) => (
                                                            <Badge key={index} variant="outline" className="bg-muted/50">
                                                                {tag}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            </TabsContent>

                                            <TabsContent value="keyTopics">
                                                <div className="flex flex-wrap gap-2 text-darkMode-gray-700">
                                                    <ul className="space-y-2">
                                                        {keyTopics?.map((topic, index) => (
                                                            <li className="flex items-start gap-2" key={index}>
                                                                <span className="text-muted-foreground">•</span>
                                                                <span className="text-md">{topic}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </TabsContent>

                                            <TabsContent value="learningOutcomes">
                                                <div className="flex flex-wrap gap-2 text-darkMode-gray-700">
                                                    <ol className="space-y-2">
                                                        {learningOutcomes?.map((outcome, index) => (
                                                            <li className="flex items-start gap-2" key={index}>
                                                                <span className="font-semibold">{index + 1}.</span>
                                                                <span className="text-md">{outcome}</span>
                                                            </li>
                                                        ))}
                                                    </ol>
                                                </div>
                                            </TabsContent>
                                        </Tabs>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Right Column (1/3) - Tabs for Transcript, Comments, Highlights */}
                            <div className={`${activeTab === "ai-chat" ? "md:col-span-2" : "md:col-span-1"}`}>
                                {activeTab === "ai-chat" ?
                                    <ChatHistory handleCloseChat={handleCloseChat}/>
                                    : <Card className="h-full">
                                        <CardContent className="p-4 pt-0">
                                            <Tabs defaultValue="transcript">
                                                <TabsList className="mb-4 gap-4">
                                                    <TabsTrigger value="transcript"                                                >
                                                        Transcript
                                                    </TabsTrigger>
                                                </TabsList>

                                                {/* Transcript Tab */}
                                                <TabsContent value="transcript">
                                                    <div className="space-y-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className="relative flex-1">
                                                                <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                                <Input
                                                                    placeholder="Search transcript..."
                                                                    className="pl-8 text-sm"
                                                                    value={transcriptSearchQuery}
                                                                    onChange={(e) => setTranscriptSearchQuery(e.target.value)}
                                                                />
                                                            </div>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="flex-shrink-0"
                                                                onClick={downloadTranscript}
                                                            >
                                                                <Download className="h-4 w-4 mr-1" />
                                                            </Button>
                                                        </div>

                                                        <div className="flex items-center gap-1 px-2">
                                                            <Info className="h-3 w-3 text-muted-foreground" />
                                                            <p className="text-xs text-muted-foreground">AI-generated transcript may be incorrect..</p>
                                                        </div>

                                                        <div className="h-[calc(100vh-160px)] overflow-y-auto space-y-6">
                                                            {transcription?.segments.map((item, index) => {
                                                                const isActive = currentTime >= item.start && currentTime < item.end

                                                                // Highlight search matches if search query exists
                                                                let displayText = item.text;
                                                                if (transcriptSearchQuery) {
                                                                    const regex = new RegExp(`(${transcriptSearchQuery})`, 'gi');
                                                                    displayText = item.text.replace(regex, '<mark>$1</mark>');
                                                                }

                                                                return (
                                                                    <div
                                                                        key={item.start}
                                                                        className={`pl-9 pr-2 py-1.5 rounded-lg cursor-pointer ${isActive ? 'bg-muted/70' : 'hover:bg-muted/30'
                                                                            }`}
                                                                        onClick={() => jumpToTranscript(formatTime(item.start))}
                                                                    >
                                                                        <div className="flex justify-between">
                                                                            <div
                                                                                className={`text-sm ${isActive ? 'font-medium' : ''}`}
                                                                                dangerouslySetInnerHTML={{ __html: displayText }}
                                                                            />
                                                                            <div className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                                                                                {formatTime(item.start)}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </TabsContent>

                                            </Tabs>
                                        </CardContent>
                                    </Card>}
                            </div>
                        </div>
                    </div>
                    <BottomNav />
                </div>
            </div>

        </div>
    )
}
