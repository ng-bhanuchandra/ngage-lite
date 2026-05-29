import { useState, useEffect } from 'react';
import { ScrollArea } from '../../shadcn/components/ui/scroll-area';
import { Button } from '../../shadcn/components/ui/button';
import {
  User,
  Bot,
  Loader2,
  FileText,
  Plus,
  Pencil
} from 'lucide-react';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(isToday);
dayjs.extend(isBetween);


const VideoChatHistory = ({ sessionId, userId, setChatId, setChatMessages, setIsSheetOpen }) => {
  const [chatHistory, setChatHistory] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load conversations automatically on component mount
    loadConversations();
  }, [sessionId, userId]);

  const loadConversations = async () => {
    setLoading(true);
    try {
      if (!userId || !sessionId) {
        console.log('Missing sessionId or userId for getConversation');
        setLoading(false);
        return;
      }
      
      console.log('Calling getConversation with:', { sessionId, userId });
    } catch (error) {
      console.error('Error loading conversations:', error);
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    // Check if we have a valid chatId, if not create a new conversation
  };

  const resumeOldChat = async () => {
    const conversation = selectedConversation;
    // Use the actual chat history instead of mock messages
    if (chatHistory.length > 0) {
      // Transform the chat history messages into the format expected by the parent component
      const formattedMessages = chatHistory.map(message => ({
        id: Date.now() + Math.random(),
        text: message.content && Array.isArray(message.content) 
          ? message.content.map(item => item.text).join('\n') 
          : message.content,
        sender: message.role === 'user' ? 'user' : 'bot',
        timestamp: message.timestamp || new Date().toISOString(),
        videoTime: message.videoTime
      }));
      
      setChatId(selectedConversation.chatId);
      setChatMessages(formattedMessages);
      setIsSheetOpen(false);
    } else {
      console.log('No chat history available for this conversation');
    }
  };

  const selectConversation = async (conversation) => {
      };

  const formatChatAsText = (messages) => {
    return messages
      .map(message => {
        const role = message.role === 'user' ? 'User' : 'AI Assistant';
        
        // Handle different content formats
        let messageContent = '';
        if (message.content) {
          if (Array.isArray(message.content)) {
            // Handle array of content items
            messageContent = message.content.map(item => item.text).join('\n');
          } else if (typeof message.content === 'object') {
            // Handle object content (convert to string but don't use [object Object])
            try {
              messageContent = JSON.stringify(message.content);
            } catch (e) {
              messageContent = 'Content could not be displayed';
            }
          } else {
            // Handle string content
            messageContent = message.content;
          }
        }
        
        // Format as "Role: message" without timestamps or video time
        return `${role}: ${messageContent}`;
      })
      .join('\n');
  };

  const downloadAsText = (content, singleMessage = false) => {
    try {
      if (!selectedConversation) return;
      
      const textContent = formatChatAsText(content);
      const blob = new Blob([textContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      
      // Create a filename based on conversation date
      const dateForFilename = selectedConversation.createdAt ? 
        formatDateForFilename(selectedConversation.createdAt) : 
        formatDateForFilename();
      
      const filename = singleMessage ? 
        `chat-message-${dateForFilename}.txt` : 
        `chat-history-${dateForFilename}.txt`;
      
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      link.click();
      
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading text file:", error);
    }
  };

  const exportFullHistoryToText = () => {
    if (!selectedConversation || chatHistory.length === 0) return;
    downloadAsText(chatHistory);
  };

  const exportSingleMessageToText = (message) => {
    if (!selectedConversation) return;
    downloadAsText([message], true);
  };

  const formatDateForFilename = (dateString) => {
    // Convert to date object if it's a string
    const date = typeof dateString === 'string' ? new Date(dateString) : new Date();
    
    // Format as YYYY-MM-DD_HH-MM-SS
    return date.toISOString()
      .replace(/T/, '_')
      .replace(/\..+/, '')
      .replace(/:/g, '-');
  };

  // Group messages by time period
  const groupMessagesByDate = (messages) => {
    const now = dayjs();
    const yesterday = now.subtract(1, 'day');
    const sevenDaysAgo = now.subtract(7, 'days');
    const thirtyDaysAgo = now.subtract(30, 'days');

    return {
      today: messages.filter(msg => msg.timestamp && dayjs(msg.timestamp).isToday()),
      yesterday: messages.filter(msg => {
        const date = dayjs(msg.timestamp);
        return msg.timestamp && date.format('YYYY-MM-DD') === yesterday.format('YYYY-MM-DD');
      }),
      last7Days: messages.filter(msg => {
        const date = dayjs(msg.timestamp);
        return msg.timestamp && 
               !date.isToday() && 
               date.format('YYYY-MM-DD') !== yesterday.format('YYYY-MM-DD') &&
               date.isAfter(sevenDaysAgo);
      }),
      last30Days: messages.filter(msg => {
        const date = dayjs(msg.timestamp);
        return msg.timestamp && 
               date.isAfter(thirtyDaysAgo) && 
               date.isBefore(sevenDaysAgo);
      }),
      older: messages.filter(msg => {
        const date = dayjs(msg.timestamp);
        return msg.timestamp && date.isBefore(thirtyDaysAgo);
      })
    };
  };

  const groupedMessages = groupMessagesByDate(chatHistory);

  const ChatMessage = ({ message, onExportText }) => (
    <div className={`text-sm py-6 px-4 ${message.isUser ? 'bg-white' : 'bg-gray-50'}`}>
      <div className="max-w-3xl mx-auto flex gap-4">
        <div className="w-7 h-7 flex-shrink-0">
          {message.isUser ? (
            <div className="h-full w-full rounded-full bg-gray-300 flex items-center justify-center">
              <User className="h-4 w-4 text-gray-600" />
            </div>
          ) : (
            <div className="h-full w-full rounded-full bg-blue-600 flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
          )}
        </div>
        <div className="min-h-[20px] flex flex-1 flex-col items-start gap-3">
          <div className="prose prose-sm max-w-none">
            {message.content}
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost" 
            className="h-8 w-8 p-0"
            onClick={() => onExportText(message)}
            title="Download as Text"
          >
            <FileText className="h-4 w-4" />
            <span className="sr-only">Export as Text</span>
          </Button>
        </div>
      </div>
      <div className="max-w-3xl mx-auto pl-11 mt-1">
        <span className="text-xs text-gray-500">
          {message.timestamp ? dayjs(message.timestamp).format('MMM D, YYYY h:mm A') : ''}
          {message.videoTime !== undefined && ` • Video time: ${Math.floor(message.videoTime / 60)}:${Math.floor(message.videoTime % 60).toString().padStart(2, '0')}`}
        </span>
      </div>
    </div>
  );

  const renderTimeSection = (title, messages) => {
    if (!messages || messages.length === 0) return null;
    
    return (
      <div>
        <div className="bg-gray-100 py-2 px-6 sticky top-0 z-10">
          <h4 className="font-medium text-sm text-gray-600">{title}</h4>
        </div>
        <div className="divide-y divide-gray-100">
          {messages.map((message, index) => (
            <ChatMessage 
              key={index} 
              message={message}
              onExportText={exportSingleMessageToText}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b">
        <h3 className="font-semibold text-lg">Chat History</h3>
        <div className="flex gap-2 mr-8">
          <Button
            onClick={handleNewChat}
            variant="outline"
            size="sm"
            className="text-gray-600 hover:text-gray-900 flex gap-1 items-center"
            title="New Chat"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </Button>
          {selectedConversation && <Button
            onClick={resumeOldChat}
            variant="outline"
            size="sm"
            className="text-gray-600 hover:text-gray-900 flex gap-1 items-center"
            title="Resume Chat"
          >
            <Pencil className="h-4 w-4" />
            <span>Resume Chat</span>
          </Button>}
          {selectedConversation && <Button
            onClick={exportFullHistoryToText}
            variant="outline"
            size="sm"
            className="text-gray-600 hover:text-gray-900 flex gap-1 items-center"
            title="Download as Text"
          >
            <FileText className="h-4 w-4" />
            <span>Download</span>
          </Button>}
        </div>
      </div>

      {/* Main content with conversation list and chat history */}
      <div className="flex flex-1 overflow-hidden">
        {/* Conversation list */}
          <div className="w-64 border-r overflow-y-auto bg-gray-50">
            {conversations.length > 0 ? (
              <div>
                {conversations.map((conversation, index) => (
                  <div key={conversation.chatId} className="border">
                    <button
                      className={`w-full text-left p-3 hover:bg-gray-100 focus:outline-none transition-all ${
                        selectedConversation && selectedConversation.chatId === conversation.chatId
                          ? 'bg-blue-300 border-l-4 border-blue-500 pl-2'
                          : 'border-l-4 border-transparent pl-2'
                      }`}
                      onClick={() => selectConversation(conversation)}
                    >
                      <span className="text-sm">
                        {dayjs(conversation.createdAt).format('MM/DD h:mm A')}
                      </span>             
                    </button>
                  </div>
                ))}
              </div>
            ) : !loading ? (
              <div className="flex flex-col items-center justify-center h-32 text-gray-500">
              <Bot className="h-8 w-8 mb-2" />
                No conversations found
              </div>
            ) : null}
          </div>

          {/* Chat messages */}
        <div className="d-none flex-1 flex flex-col">
          <ScrollArea className="flex-1">
            <div id="chat-history-content">
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
              ) : selectedConversation ? (
                chatHistory.length > 0 ? (
                  <div className="divide-y divide-gray-200">
                    {chatHistory.map((message, index) => (
                      <div 
                        key={index} 
                        className={`text-sm pt-6 px-4 ${message.role === 'user' 
                          ? 'bg-white hover:bg-gray-50' 
                          : 'bg-blue-50/30 hover:bg-blue-50/50'
                        } transition-colors duration-150`}
                      >
                        <div className="max-w-3xl mx-auto flex gap-4">
                          <div className="w-8 h-8 flex-shrink-0">
                            {message.role === 'user' ? (
                              <div className="h-full w-full rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm">
                                <User className="h-4 w-4 text-white" />
                              </div>
                            ) : (
                              <div className="h-full w-full rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm">
                                <Bot className="h-4 w-4 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="min-h-[10px] flex flex-1 flex-col items-start gap-2">
                            <div className="prose prose-sm max-w-none">
                              {message.content.map((contentItem, contentIndex) => (
                                <p key={contentIndex} className="mb-3 leading-relaxed text-gray-800">
                                  {contentItem.text}
                                </p>
                              ))}
                            </div>
                            <div className="w-full text-xs text-gray-500 mt-1 flex items-center">
                              {message.timestamp && 
                                <span className="inline-flex items-center gap-1">
                                  <span className="text-gray-400">{dayjs(message.timestamp).format('MMM D, YYYY h:mm A')}</span>
                                </span>
                              }
                              {message.videoTime !== undefined && 
                                <span className="inline-flex items-center gap-1 ml-2 pl-2 border-l border-gray-300">
                                  <span className="text-gray-400">Video time:</span> 
                                  <span className="font-medium text-blue-600">{Math.floor(message.videoTime / 60)}:{Math.floor(message.videoTime % 60).toString().padStart(2, '0')}</span>
                                </span>
                              }
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost" 
                              className="h-8 w-8 p-0 hover:bg-gray-100 rounded-full transition-all"
                              onClick={() => exportSingleMessageToText(message)}
                              title="Download as Text"
                            >
                              <FileText className="h-4 w-4 text-gray-500 hover:text-blue-600" />
                              <span className="sr-only">Export as Text</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-32 text-gray-500">
                  <Bot className="h-8 w-8 mb-2" />
                    <p>No messages in this conversation</p>
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center justify-center h-32 text-gray-500">
                  <Bot className="h-8 w-8 mb-2" />
                  <p>Select a conversation to view messages</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
};

export default VideoChatHistory;