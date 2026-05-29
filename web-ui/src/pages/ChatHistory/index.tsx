import { useState, useEffect, useRef } from "react"
import { useAuth } from "src/providers/AuthTokenProvider";
import { useNavigate, useSearchParams } from "react-router-dom"

import { Input } from "@/componentsv2/ui/input"
import { Button } from "@/componentsv2/ui/button"
import {
    Send,
    Sparkles,
    Clock,
    Download,
    Plus,
    MessageSquare,
    Loader2,
    ChevronLeft
} from "lucide-react"

import Loader from "src/components/ui/Loader";
import { FAILED_TO_SCHEDULE_MEETING_ERROR } from "src/utils/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/componentsv2/ui/avatar";
import { toast } from "sonner";

export default function ChatHistory({ handleCloseChat }) {
    const navigate = useNavigate()
    const { user, loading: userLoading, authToken } = useAuth()

    const videoRef = useRef(null)
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    

    const [searchParams] = useSearchParams()
    const sessionId = searchParams?.get('sessionId')

    const [question, setQuestion] = useState("");
    const [currentTime, setCurrentTime] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentChatId, setCurrentChatId] = useState("");


    // Updated chat structure to support multiple chats
    const [chats, setChats] = useState<Array<{
        id: string;
        title: string;
        messages: Array<{
            id: string;
            question: string;
            answer: string;
            timestamp: string;
            videoTime: number;
        }>;
        createdAt: Date;
    }>>([]);
    
    useEffect(() => {
        // Load conversations when component mounts
        if (sessionId && user?.sub) {
            loadConversations();
        }
    }, [sessionId, user?.sub]);


    const loadConversations = async () => {
        try {
          // Load conversations from API
             } catch (error) {
          console.error('Error loading conversations:', error);
          toast.error("Failed to load conversations. Please try again later.");}
      };

    const selectConversation = () =>{}

    const scrollToBottom = () => {
        // TODO
        // messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleAskQuestion = () => {

    }

    const handleDownloadChat = (chat) => {
        // Format individual chat for download
        const chatMessages = chat.messages.map(msg => {
            return `Question [${msg.timestamp}]: ${msg.question}\nAnswer: ${msg.answer}\nVideo Time: ${formatTime(msg.videoTime)}\n\n`;
        }).join('');

        const formattedChat = `Chat: ${chat.title}\nDate: ${chat.createdAt.toLocaleDateString()}\n\n${chatMessages}`;

        // Create a blob and download link
        const blob = new Blob([formattedChat], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${chat.title.toLowerCase().replace(/\s+/g, '-')}.txt`;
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

    // Keep aiResponses for backward compatibility but derive from current chat
    const aiResponses = chats.find(chat => chat?.id === currentChatId)?.messages || [];


    if (userLoading)
        return <Loader />
    return (
        <>
            <div className="w-full max-w-7xl mx-auto border rounded-lg overflow-hidden flex h-[calc(100vh-150px)] transition-all duration-300 ease-in-out">
                {/* Right Column - Chat Interface */}
                <div className="flex w-full">   
                 {/* Chat List Sidebar */}
                    <div className="w-64 border-r bg-[#f8fafc] dark:bg-background [background-image:linear-gradient(30deg,#f1f5f9_12%,transparent_12.5%,transparent_87%,#f1f5f9_87.5%,#f1f5f9),linear-gradient(150deg,#f1f5f9_12%,transparent_12.5%,transparent_87%,#f1f5f9_87.5%,#f1f5f9),linear-gradient(30deg,#f1f5f9_12%,transparent_12.5%,transparent_87%,#f1f5f9_87.5%,#f1f5f9),linear-gradient(150deg,#f1f5f9_12%,transparent_12.5%,transparent_87%,#f1f5f9_87.5%,#f1f5f9)] [background-size:8px_14px] [background-position:0_0,0_0,4px_7px,4px_7px,0_0] dark:[background-image:none]">
                        <div className="h-12 p-2 border-b bg-white/50 dark:bg-background flex gap-2">
                           <Button
                                variant="ghost"
                                size="sm"
                                className="gap-2 text-sm"
                                onClick={handleCloseChat}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                className="flex-1 gap-2 bg-primary/10 hover:bg-primary/20 text-primary h-8"
                                variant="ghost"
                            >
                                <Plus className="h-4 w-4" />
                                New chat
                            </Button>
                        </div>                     
                        <div className="h-[calc(100%-48px)] overflow-y-auto">
                            <div className="p-2 space-y-1">
                                {chats.map(chat => (
                                    <div key={chat.id} className="group relative">
                                        <button
                                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer
                                                ${chat.id === currentChatId
                                                    ? 'bg-secondary/10 text-secondary'
                                                    : 'hover:bg-muted/80'
                                                }`}
                                            onClick={() => {}}
                                        >
                                            <div className="flex items-start gap-2">
                                                <MessageSquare className="h-4 w-4 mt-0.5 flex-shrink-0" />                                                
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium truncate">{chat.title}</p>
                                                    {chat?.messages?.length > 0 && <p className="text-xs text-muted-foreground">
                                                        {chat?.messages?.length} questions
                                                    </p>}
                                                </div>
                                            </div>
                                        </button>

                                        {/* Download button - appears on hover */}
                                        {chat.id === currentChatId && <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                handleDownloadChat(chat)
                                            }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-muted hover:bg-muted rounded"
                                        >
                                            <Download className="h-4 w-4 text-muted-foreground cursor-pointer" />
                                        </button>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Chat Messages and Input */}
                    <div className="flex-1 flex flex-col relative bg-background">                       
                    {/* Messages Area - Scrollable */}        
                       <div className="absolute inset-0 overflow-y-auto h-[85%]">                        
                            <div className="px-4 py-4">
                                <div className="mx-auto space-y-6">
                                    {/* Chat Messages */}
                                    {aiResponses.map(message => (
                                        <div key={message.id} className="space-y-4">
                                            {/* User Question */}
                                            <div className="flex gap-4">
                                                <Avatar className="h-8 w-8 mt-1">
                                                    <AvatarFallback>U</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-semibold">You</span>
                                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                            {/* <Clock className="h-3 w-3" /> */}
                                                            {/* <span>{formatTime(message.videoTime)}</span> */}
                                                        </div>
                                                    </div>
                                                    <p className="text-sm mt-1 leading-relaxed">{message.question}</p>
                                                </div>
                                            </div>

                                            {/* AI Response */}
                                            {message.answer && (
                                                <div className="flex gap-4 bg-muted/50 px-4 py-5 rounded-lg">
                                                    <Avatar className="h-8 w-8 mt-1">
                                                        <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 h-full w-full flex items-center justify-center">
                                                            <Sparkles className="h-4 w-4 text-white" />
                                                        </div>
                                                    </Avatar>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-semibold">AI Assistant</span>
                                                        </div>
                                                        <p className="text-sm mt-1 leading-relaxed">{message.answer}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    
                                    {isProcessing && (
                                        <div className="flex gap-4 bg-muted/50 px-4 py-5 rounded-lg">
                                            <Avatar className="h-8 w-8 mt-1">
                                                <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 h-full w-full flex items-center justify-center">
                                                    <Loader2 className="h-4 w-4 text-white animate-spin" />
                                                </div>
                                            </Avatar>
                                            <div className="flex-1">
                                                <p className="text-sm text-muted-foreground">AI is thinking...</p>
                                            </div>
                                        </div>
                                    )}

                                </div>
                            </div>
                            <div ref={messagesEndRef} />
                        </div>
                        {/* Input Area - Fixed at bottom */}
                        <div className="absolute bottom-0 left-0 right-0 border-t bg-background p-3 h-[15%]">
                            <div className="mx-auto relative">
                                <Input
                                    placeholder="Ask a question about the video..."
                                    value={question}
                                    onChange={(e) => setQuestion(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault()
                                            handleAskQuestion()
                                        }
                                    }}
                                    className="pr-12 py-5 text-base shadow-sm"
                                />
                                <Button
                                    size="sm"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                                    disabled={!question.trim() || isProcessing}
                                    onClick={handleAskQuestion}
                                >
                                    {isProcessing ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Send className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-2 max-w-3xl mx-auto">
                                <div className="text-xs text-muted-foreground">
                                    Powered by NGenux AI
                                </div>
                                {(isProcessing || currentChatId) && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 text-xs hover:text-primary"
                                        onClick={() => {
                                            setQuestion("")
                                            setIsProcessing(false)
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>           
        </>
    )
}
