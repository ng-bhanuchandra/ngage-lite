import React, {
  useEffect,
  useState,
  useContext,
} from "react";

import { sendChatEvent } from "../../api/channel";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { useParams } from "react-router-dom";
import { ViewerPoll } from "../Poll/ViewerPoll";
import { PollContext } from "../../providers/PollContext";
import { ModeratorPoll } from "../Poll/ModeratorPoll";

import { useAuth } from "../../providers/AuthTokenProvider";
import { cn } from "@/lib/utils";
import { 
  BarChart3, 
  Award, 
  Eye,
  ChevronRight,
  ChevronDown
} from "lucide-react"
import { Badge } from "@/componentsv2/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/componentsv2/ui/tabs"
import { ScrollArea } from "@/componentsv2/ui/scroll-area"
import { Button } from "@/componentsv2/ui/button";
import dayjs from 'dayjs';
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
dayjs.extend(utc);
dayjs.extend(timezone);

export const NoActivePoll = () => {
  return (
    <div className="w-full mx-auto flex items-center justify-center">
      <div className="text-center">
        <h2 className="mt-4 text-2xl font-semibold text-gray-700 dark:text-gray-300">
          No Active Poll
        </h2>
        <p className="mt-2 text-base text-gray-500 dark:text-gray-400">
          There is currently no poll available.
        </p>
      </div>
    </div>
  );
};

const DisplayPoll = (
  {
    setActivePoll,
    setActiveTitleTab,
    chatRoom,
    moderator,
    sessionDetails
  }
) => {
  const { sessionId } = useContext(UserSettingsContext);
  const { user } = useAuth();
  const username = user?.name;

  const { pollsData: poll, updatePollData, isAnyPollActive } = useContext(PollContext);
  const pollsData = poll?.polls || [];

  const [messages, setMessages] = useState([]);

  const [privateMessageToUser, setPrivateMessageToUser] = useState(null);
  const [showPoll, setShowPoll] = useState(true);
  const [showAllPolls, setShowAllPolls] = useState(false)
  const [expandedPoll, setExpandedPoll] = useState(null) 
  const [selectedPoll, setSelectedPoll] = useState(null)
  const [pollIndex, setPollIndex] = useState(0)
  // const [pollsHistory, setPollsHistory] = useLocalStorage("pollsHistory", []);

  
  const params = useParams();
  const currentSessionId = params?.sessionId || sessionId;
  const currentPoll = pollsData[pollIndex]
  
  useEffect(() => {
    // If chat room listeners are not available, do not continue
    if (!chatRoom.addListener) {
      return;
    }

    const unsubscribeOnEventReceived = chatRoom.addListener(
      "event",
      (event) => {
        // Received an event
        console.log("Recieved chat event:", event);
        handleEvent(event);
      }
    );

    return () => {
      unsubscribeOnEventReceived();
    };
  }, [chatRoom]);


  const handleEvent = async (event) => {
    const { eventName, attributes  } = event;
    const {
      question,
      duration,
      options,
      totalVotes,
      pollData,
      title,
      description,
      id,
      status,
      createdAt,
      selected,
      selectedBy
    } = attributes;
    console.info("Received event:", eventName, attributes);
    switch (eventName) {
      case "app:POLL":        
        const normalizedOptions = (typeof options === "string"
          ? JSON.parse(options)
          : options || []).map(opt => ({
            ...opt,
            selected: opt.selected ?? false,
            selectedBy: opt.selectedBy ?? [],
          }));

        const newPoll = {
          question,
          duration,
          options: normalizedOptions,
          totalVotes,
          title,
          description,
          id,
          status: "active",
          createdAt,
          selected: selected ?? false,
          selectedBy: selectedBy ?? [],
        };
        setShowPoll(true);
        setSelectedPoll(null)
        updatePollData({ ...newPoll, prepend: true });
        renderPoll(newPoll);
        break;
      case "app:SUBMIT_VOTE":
        const updatedData = JSON.parse(pollData);
        updatedData.options = (updatedData.options || []).map(opt => ({
          ...opt,
          selected: opt.selected ?? false,
          selectedBy: opt.selectedBy ?? [],
        }));
        updatePollData(updatedData);
        break;
      case "app:END_POLL":
        setMessages((prevState) =>
          prevState.map((message) =>
            message.type === "POLL" ? { ...message, status: "completed" } : message
          )
        );
        if (id) {
          updatePollData({ id, status: "completed" });
        }
        break;
      default:
        console.info("Unhandled event received:", event);
    }
  };


  const sendEvent = async (data) => {
    const eventPayload = {
      roomId: sessionDetails?.chatRoomArn,
      eventName: `${data.eventName}`,
      eventAttributes: {
        ...data.eventAttributes,
        sessionId: currentSessionId,
      },
    };

    try {
      const { result } = await sendChatEvent(eventPayload); // get from session ID
      console.info("SendEvent Success:", result);
      // return response;
    } catch (error) {
      console.error("SendEvent Error:", error);
      return error;
    }
  };

  const renderPollMessage = (pollMessage) => {
    const pollToShow = selectedPoll !== null ? selectedPoll : pollsData[0];
    if (!pollToShow) return <NoActivePoll />;

    // If options are stringified, parse them
    const options = (typeof pollToShow?.options === "string"
      ? JSON.parse(pollToShow?.options)
      : pollToShow?.options || []).map(opt => ({
      ...opt,
      selected: opt.selected ?? false,
      selectedBy: opt.selectedBy ?? [],
    }));

    const data = {
      question: "questions" in pollToShow ? pollToShow?.questions[0].question : pollToShow?.question,
      options: "questions" in pollToShow ? pollToShow?.questions[0].options : pollToShow?.options,
      duration: parseInt(pollToShow.duration),
      totalVotes: parseInt(pollToShow.totalVotes),
      title: pollToShow?.title,
      description: pollToShow?.description,
      id: pollToShow.id,
      status: pollToShow.status,
      createdAt: pollToShow.createdAt,
      selected: pollToShow.selected ?? false,
      selectedBy: pollToShow.selectedBy ?? [],
    };

    const submitVote = async (pollData) => {
      try {
        const response = await sendEvent({
          eventName: "app:SUBMIT_VOTE",
          eventAttributes: {
            pollData: JSON.stringify(pollData),
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };
    const endPoll = async (id) => {
      try {
        const response = await sendEvent({
          eventName: "app:END_POLL",
          eventAttributes: {
            id,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    return (
      <div className={cn(
        "flex-1 p-6",
        showAllPolls ? "max-w-[calc(100%-18rem)]" : "w-full"
      )}>
      {moderator ? (
          <ModeratorPoll
            data={data}
            endPoll={endPoll}
            showPoll={showPoll}
            setShowPoll={setShowPoll}
            showAllPolls={showAllPolls}
            setShowAllPolls={setShowAllPolls}
          />
        ) : (
          <ViewerPoll data={data} submitVote={submitVote} endPoll={endPoll} showPoll={showPoll}
            setShowPoll={setShowPoll}
            showAllPolls={showAllPolls}
            setShowAllPolls={setShowAllPolls}
            />
        )}
        </div>
    );
  };

  const renderPollMessages = () => {
    const messagesToShow = moderator
      ? privateMessageToUser
        ? messages.filter(
          (message) =>
            message?.attributes?.privateMessageToUser ===
            privateMessageToUser
        )
        : messages.filter(
          (message) => !message?.attributes?.privateMessageToUser
        )
      : messages.filter(
        (message) =>
          !message.attributes ||
          !message.attributes?.privateMessageToUser ||
          message.attributes?.privateMessageToUser === username ||
          username === message.username
      );

    const pollMessage = messagesToShow.find(message => message.type === "POLL");

    return renderPollMessage(pollMessage);
    
  };

  const renderPoll = ({
    question,
    duration,
    options,
    totalVotes,
    title,
    description,
    id,
    status,
    createdAt,
    selected,
    selectedBy
  }) => {
    const normalizedOptions = (options || []).map(opt => ({
      ...opt,
      selected: opt.selected ?? false,
      selectedBy: opt.selectedBy ?? [],
    }));
    const statusObj = {
      type: "POLL",
      question,
      duration,
      options: normalizedOptions,
      totalVotes,
      title,
      description,
      id,
      status: status ?? "active",
      createdAt,
      selected: selected ?? false,
      selectedBy: selectedBy ?? [],
    };
    setMessages((prevState) => {
      return [...prevState, statusObj];
    });
    setActivePoll(statusObj)
  };

  return (
    <>
     <div className={cn(
          "w-full mx-auto bg-white rounded-xl shadow-sm flex",
          showAllPolls ? "max-w-4xl" : "max-w-2xl"
        )}>
          {showAllPolls && (
            <div className="w-72 border-r p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-sm">All Polls</h3>
                <Badge variant="outline" className="text-xs">{pollsData.length}</Badge>
              </div>

              <Tabs defaultValue="polls" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-4">
                  <TabsTrigger value="polls" className="text-xs">Polls</TabsTrigger>
                </TabsList>

                <ScrollArea className="h-[calc(100vh-250px)] pr-4">
                  {[ "polls"].map(tabValue => (
                    <TabsContent key={tabValue} value={tabValue} className="mt-0">
                      <div className="space-y-2">
                        {pollsData.filter((data) => data.status !== "draft")
                          .filter(poll => {
                            if (tabValue === "polls") return true
                            return false
                          })
                          .map((poll, index) => {
                            const isActive = poll.status === "active"
                            const isExpanded = expandedPoll === poll.id
                            const isCurrent = poll.id === currentPoll.id
                            const type = "poll"
                            // const isHost = moderator && user?.name === pollMessage.username
                            const isHost = true

                            return (
                              <div
                                key={poll.id}
                                className={cn(
                                  "border rounded-lg overflow-hidden transition-all",
                                  isCurrent ? "border-secondary" : "border-border",
                                  isExpanded ? "" : "hover:bg-secondary/5"
                                )}
                              >
                                <div
                                  className="p-3 flex items-center justify-between cursor-pointer"
                                  onClick={() => setExpandedPoll(isExpanded ? null : poll.id)}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className={cn(
                                      "p-1.5 rounded-full",
                                      type === "poll" ? "bg-secondary/20" : "bg-amber-100"
                                    )}>
                                      {type === "poll" ?
                                        <BarChart3 className={cn("h-3.5 w-3.5", type === "poll" ? "text-secondary" : "text-amber-500")} /> :
                                        <Award className="h-3.5 w-3.5 text-amber-500" />
                                      }
                                    </div>
                                    <div>
                                      <p className={cn(
                                        "text-xs font-medium line-clamp-1",
                                        isCurrent && "text-secondary"
                                      )}>
                                        {poll.title}
                                      </p>
                                      <div className="flex items-center gap-1 mt-0.5">
                                        <Badge
                                          variant="outline"
                                          className={cn(
                                            "text-[10px] px-1 py-0 h-4",
                                            poll.status === "active" ? "border-green-200 text-green-700 bg-green-50" :
                                              poll.status === "completed" ? "border-amber-200 text-amber-700 bg-amber-50" :
                                                "border-gray-200 text-gray-700 bg-gray-50"
                                          )}
                                        >
                                          {poll.status}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground">
                                          {dayjs.utc(poll.createdAt).local().format('hh:mm a')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {isExpanded ?
                                      <ChevronDown className="h-4 w-4 text-muted-foreground" /> :
                                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    }
                                  </div>
                                </div>

                                {isExpanded && (
                                  <div className="px-3 pb-3 pt-1 border-t bg-secondary/5">
                                    <p className="text-xs mb-2 line-clamp-2">{poll.question}</p>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        className="h-7 text-xs w-full"
                                        disabled={isAnyPollActive}
                                        onClick={() => {
                                          setSelectedPoll(poll)
                                          setExpandedPoll(null)
                                          setPollIndex(index)
                                        }}
                                      >
                                        <Eye className="h-3 w-3 mr-1" />
                                        View
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                      </div>
                    </TabsContent>
                  ))}
                </ScrollArea>
              </Tabs>
            </div>
          )}
          {renderPollMessages()}
        </div>
    </>
  );
}

export default DisplayPoll;