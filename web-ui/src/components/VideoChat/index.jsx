import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../shadcn/components/ui/card';
import { Input } from '../../shadcn/components/ui/input';
import { Button } from '../../shadcn/components/ui/button';
import { ScrollArea } from '../../shadcn/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '../../shadcn/components/ui/sheet';
import VideoChatHistory from '../VideoChatHistory';
import { useAuth0 } from '@auth0/auth0-react';
import { PanelRight, StopCircle } from 'lucide-react';


export default function VideoChat({ currentTime, videoRef, sessionId }) {
    const [chatId, setChatId] = useState("");
    const [chatMessage, setChatMessage] = useState("");
    const [chatMessages, setChatMessages] = useState([]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [abortController, setAbortController] = useState(null); // State to store AbortController
    const [isStopEnabled, setIsStopEnabled] = useState(true); // State to manage enable/disable
    const chatInputRef=useRef()
    const chatEndRef = useRef(null);
    const { user } = useAuth0();
    const [isSheetOpen, setIsSheetOpen] = useState(false);

    // Jump to video timestamp referenced in bot message
    const jumpToMessageTimestamp = (timestamp) => {
        if (videoRef.current && timestamp !== undefined) {
            videoRef.current.seekTo(timestamp, 'seconds');
            const html5Player = videoRef.current.getInternalPlayer();
            if (html5Player) {
                html5Player.muted = false;
                html5Player.volume = 1;
            }
        }
    };

    // Handle chat message submission
    const handleChatSubmit = async (e) => {
        
    };

    const handleStop = () => {
        if (abortController) {
            abortController.abort(); // Abort the ongoing fetch request
            setIsChatLoading(false); // Reset loading state
            setAbortController(null); // Clear the AbortController
        }
    };

    const handleStopClick = () => {
        if (isStopEnabled) {
            handleStop(); // Call the existing handleStop function
            setIsStopEnabled(false); // Disable the button after clicking
            setTimeout(() => setIsStopEnabled(true), 3000); // Re-enable after 3 seconds (example)
            setTimeout(() => chatInputRef.current?.focus(), 500);
        }
    };

    return (
        <Card className="h-full rounded-none flex flex-col overflow-hidden">
            <CardHeader className="border-b py-2 flex-shrink-0">
                <div className="flex justify-between items-center w-full">
                    <CardTitle className="text-center">Video Chat Assistant</CardTitle>
                    <div className="flex items-center space-x-2">
                        <Sheet className="w-full sm:max-w-md" open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                            <SheetTrigger asChild>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-8 w-8 p-0"
                                    aria-label="View chat history"
                                    onClick={() => setIsSheetOpen(true)}
                                >
                                    <PanelRight className="h-5 w-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="right" className="w-full sm:max-w-md p-0">
                                <div className="h-full">
                                    <VideoChatHistory 
                                        sessionId={sessionId} 
                                        userId={user?.sub}
                                        setChatId={setChatId}
                                        setChatMessages={setChatMessages}
                                        setIsSheetOpen={setIsSheetOpen}
                                    />
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <ScrollArea className="h-full p-4">
                    {chatMessages.length === 0 ? (
                        <div className="h-32 flex items-center justify-center text-center p-4">
                            <div className="text-muted-foreground">
                                <p>Ask questions about the video content</p>
                                <p className="text-xs mt-2">I can help you understand specific parts of the video or summarize key points.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {chatMessages.map((msg) => (
                                <div key={msg.id} className={`flex items-start ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`flex gap-2 max-w-[80%] items-start ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                                        <div
                                            className="h-8 w-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm"
                                            style={{
                                                backgroundColor: msg.sender === 'user' ? '#3B82F6' : '#6B7280',
                                            }}
                                        >
                                            {msg.sender === 'user' ? 'U' : 'A'}
                                        </div>

                                        <div
                                            className={`rounded-lg px-3 py-2 text-sm ${msg.sender === 'user'
                                                ? 'bg-primary text-primary-foreground'
                                                : msg.isError
                                                    ? 'bg-red-100 text-red-800'
                                                    : 'bg-muted text-muted-foreground'
                                                }`}
                                        >
                                            <p>{msg.text}</p>
                                            {msg.videoTime !== undefined && (
                                                <div
                                                    className="text-xs mt-1 underline cursor-pointer hover:text-blue-600"
                                                    onClick={() => jumpToMessageTimestamp(msg.videoTime)}
                                                >
                                                    Jump to {Math.floor(msg.videoTime / 60)}:{Math.floor(msg.videoTime % 60).toString().padStart(2, '0')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {/* <div ref={chatEndRef} /> */}
                        </div>
                    )}
                </ScrollArea>
            </CardContent>

            <CardFooter className="border-t p-2 flex-shrink-0">
                <form onSubmit={(e) => {
                    handleChatSubmit(e);
                }} className="flex w-full items-center space-x-2">
                    <Input
                        type="text"
                        placeholder="Ask about the video content..."
                        value={chatMessage}
                        onChange={(e) => {
                            setChatMessage(e.target.value);
                        }}
                        disabled={isChatLoading}
                        className="flex-1"
                        ref={chatInputRef}
                    />
                    <Button type="submit" size="sm" disabled={isChatLoading}>
                        {isChatLoading ? "Sending..." : "Send"}
                    </Button>
                    {isChatLoading && <div
                        onClick={handleStopClick}
                        className={`cursor-pointer ${isStopEnabled ? '' : 'opacity-50 pointer-events-none'}`}
                        title={isStopEnabled ? "Stop" : "Disabled"}
                    >
                        <StopCircle size={35} color={isStopEnabled ? "red" : "gray"} />
                    </div>}                 
                </form>
            </CardFooter>
        </Card>
    );
}