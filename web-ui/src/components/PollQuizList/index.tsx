import React, { useContext, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ClipboardList, Plus, Check, AlertCircle, Radio, Play, Trash2, Calendar, BellRing, Share } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../../componentsv2/ui/button";
import { ScrollArea } from "../../componentsv2/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../componentsv2/ui/tooltip";
import { PollQuizCreator } from "@/componentsv2/molecules/PollQuizCreator";
import ButtonWithTooltip from "../ButtonWithTooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/componentsv2/ui/dialog"
import { UserSettingsContext } from "src/providers/UserSettingsContext";
import { sendChatEvent } from "src/api/channel";
import { getSessionDetails } from "src/api/session";
import dayjs from 'dayjs';
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { StageBroadcastContext } from "src/providers/StageBroadcastContext";
import { PollContext } from "src/providers/PollContext";
import { generate10DigitNumber } from "src/utils/Helpers";
dayjs.extend(utc);
dayjs.extend(timezone);

// Poll and Quiz interfaces
interface PollQuizOption {
  id: string;
  value: string;
  isCorrect?: boolean;
  votes: number;
  selected: boolean
}

export interface PollQuizQuestion {
  id: string;
  question: string;
  options: PollQuizOption[];
  type: "single" | "multiple";
  timeLimit?: number;
  totalVotes: number
}

export interface PollQuizItem {
  id: string;
  type: "poll" | "quiz";
  title: string;
  description: string;
  questions: PollQuizQuestion[];
  createdAt: Date;
  status: "draft" | "active" | "completed";
  settings: {
    showResults: boolean;
    allowRevote: boolean;
    anonymous: boolean;
  };
}

interface NotificationState {
  show: boolean;
  message: string;
  type: "success" | "warning";
}

interface PollQuizListProps {
  endPoll?: () => void;
  leavingStage?: boolean;
}

export const PollQuizList: React.FC<PollQuizListProps> = ({ endPoll, leavingStage }) => {

  // Poll & Quiz state
  const [showCreateForm, setShowCreateForm] = React.useState(false)
  const [renderResults, setRenderResults] = useState(false);
  const [notification, setNotification] = React.useState<{
    show: boolean;
    message: string;
    type: 'success' | 'warning';
  }>({ show: false, message: '', type: 'success' })
  const [broadcastDialog, setBroadcastDialog] = React.useState<{
    show: boolean;
    item: PollQuizItem | null;
  }>({ show: false, item: null })
  const { sessionId } = useContext(UserSettingsContext);
  const { isBroadcasting } = useContext(StageBroadcastContext);
  const { pollsData, isAnyPollActive, updatePollData, removePollById } = useContext(PollContext);
  const pollsArray = pollsData?.polls || [];
  const draftPolls = pollsArray.filter((poll) => (poll.status === "draft" || poll.status === "active"))
  const [pollsAndQuizzes, setPollsAndQuizzes] = React.useState<PollQuizItem[]>(draftPolls)
  const pollData = pollsArray?.length > 0 ? pollsArray[0] : [];
  const [sessionDetails, setSessionDetails] = useState(null);

  const canDisabledShowPoll = () => {
    return (
      (leavingStage === true && isBroadcasting !== true) || !!isAnyPollActive
    );
  };

  useEffect(() => {
    if (!renderResults) {
      const getSessionInfo = async () => {
        const result = await getSessionDetails(sessionId);
        setSessionDetails(result?.result);
      };
      getSessionInfo();
    }
  }, []);

  useEffect(() => {
      const newPolls = pollsAndQuizzes.filter((localPoll) => {
        const isPollSaved = pollsArray.some((storedPoll) => storedPoll.id === localPoll.id)
        if(isPollSaved){
          return false
        }
        return true
      })

      newPolls.forEach((poll) => updatePollData({...poll, status: "draft"}))
  }, [pollsAndQuizzes.length])

  // Handle launching a poll or quiz
  const handleLaunchPollQuiz = (item: PollQuizItem) => {
    // Open the broadcast confirmation dialog
    setBroadcastDialog({
      show: true,
      item: item
    })
  }

  // Handle broadcasting a poll or quiz to participants
  const handleBroadcastPollQuiz = () => {
    if (!broadcastDialog.item) return;

    const item = broadcastDialog.item;

    // Update the item status to active
    setPollsAndQuizzes(prev =>
      prev.map(p => p.id === item.id ? { ...p, status: 'active' as const } : p)
    )

    removePollById(item.id)
  
    sendChatPollEvent(broadcastDialog.item)
    // Close the dialog
    setBroadcastDialog({ show: false, item: null })

    // Show notification
    setNotification({
      show: true,
      message: `${item.type === 'poll' ? 'Poll' : 'Quiz'} "${item.title}" is now live and broadcasted to all participants!`,
      type: 'success'
    })

    // Auto-hide notification after 3 seconds
    setTimeout(() => {setNotification({ show: false, message: '', type: 'success' })}, 3000)

    setTimeout(() => {
      const updatedPollsAndQuizzes = pollsAndQuizzes.filter(p => p.id !== item.id)
      setPollsAndQuizzes(updatedPollsAndQuizzes)
    }, item?.questions[0]?.timeLimit * 1000)

    // In a real implementation, this would send the poll/quiz to all participants
    // For example, using WebSockets or another real-time communication method
  }

  const sendChatPollEvent = async (actionData) => {

    const { options, question, timeLimit } = actionData.questions[0];
    const pollData = {
      description: actionData?.description,
      title: actionData?.title,
      question: question,
      options: JSON.stringify(options),
      duration: timeLimit.toString(),
      totalVotes: "0",
      id: generate10DigitNumber().toString(),
      status: "active",
      createdAt: dayjs().toISOString(),
    };
    try {
      const eventPayload = {
        roomId: sessionDetails?.chatRoomArn,
        eventName: "app:POLL",
        eventAttributes: { ...pollData, sessionId: sessionId },
      };
      const { result } = await sendChatEvent(eventPayload);

    } catch (error) {
      return error;
    }
  };

  // Handle deleting a poll or quiz
  const handleDeletePollQuiz = (id: string) => {
    setPollsAndQuizzes(prev => prev.filter(p => p.id !== id))
    removePollById(id)

    // Show notification
    setNotification({
      show: true,
      message: 'Item deleted successfully',
      type: 'success'
    })

    if (pollData?.question?.length) {
      endPoll()
    }

    // Auto-hide notification after 3 seconds
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3000)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Poll & Quiz Header */}
      <div className="p-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 rounded-full p-1.5">
            <ClipboardList className="h-4 w-4 text-primary" />
          </div>
          <h3 className="text-sm font-medium">Poll</h3>
        </div>
        <ButtonWithTooltip
          tooltip="Create new poll or quiz"
          onClick={() => setShowCreateForm(true)}
          disabled={canDisabledShowPoll()}
          size="icon"
          variant="ghost"
          className="h-7 w-7 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
        </ButtonWithTooltip>
      </div>

      {/* Poll & Quiz Content */}
      <ScrollArea className="flex-1 px-3 overflow-auto">
        {showCreateForm ? (
          <PollQuizCreator
            onCancel={() => setShowCreateForm(false)}
            onSave={(item: PollQuizItem) => {
              setPollsAndQuizzes([item, ...pollsAndQuizzes]);
              setShowCreateForm(false);
              setNotification({
                show: true,
                message: `${item.type === "poll" ? "Poll" : "Quiz"} created successfully!`,
                type: "success",
              });
              setTimeout(() => setNotification({ show: false, message: "", type: "success" }), 3000);
            }}
          />
        ) : pollsAndQuizzes.length > 0 ? (
          <div className="py-3 space-y-3">
            {/* Success notification */}
            {notification.show && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={cn(
                  "p-3 rounded-lg mb-3 text-sm",
                  notification.type === "success"
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                )}
              >
                <div className="flex items-center gap-2">
                  {notification.type === "success" ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                  )}
                  <span>{notification.message}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 ml-auto rounded-full hover:bg-black/5"
                    onClick={() => setNotification({ show: false, message: "", type: "success" })}
                  >
                    <span className="sr-only">Close</span>
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  </Button>
                </div>
              </motion.div>
            )}

            {/* List of polls and quizzes */}
            {pollsAndQuizzes.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-card rounded-lg border shadow-sm overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className={cn(
                            "text-xs font-medium py-0.5 px-2 rounded-full",
                            item.type === "poll"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-purple-50 text-purple-700"
                          )}
                        >
                          {item.type === "poll" ? "Poll" : "Quiz"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {item.questions.length} question{item.questions.length !== 1 ? "s" : ""}
                        </div>
                      </div>
                      <h4 className="font-medium text-sm">{item.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant={item.status === "active" ? "outline" : "default"}
                        size="sm"
                        className={cn(
                          "h-8 gap-1.5 text-xs font-medium",
                          item.status === "active"
                            ? "bg-green-100 text-green-700 hover:bg-green-200 border-green-200"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        )}
                        onClick={() => handleLaunchPollQuiz(item)}
                        disabled={canDisabledShowPoll()}
                      >
                        {item.status === "active" ? (
                          <>
                            <Radio className="h-3.5 w-3.5" />
                            Live
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            Launch
                          </>
                        )}
                      </Button>

                      { item.status === "draft" && (<TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-full hover:bg-destructive/10"
                              onClick={() => handleDeletePollQuiz(item.id)}
                              disabled={canDisabledShowPoll()}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>)}
                    </div>
                  </div>

                  {/* Preview of first question */}
                  {item?.questions[0]?.question?.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="flex items-center justify-center w-5 h-5 rounded-full bg-muted text-xs font-medium">
                          1
                        </div>
                        <span className="text-xs font-medium">Preview:</span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {item?.questions[0]?.question}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {item?.questions[0]?.options.slice(0, 2).map((option, i) => (
                          <div
                            key={i}
                            className="text-xs p-1.5 bg-muted/50 rounded border border-border/50 truncate"
                          >
                            {option.value}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-muted/30 px-4 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Created {dayjs.utc(item?.createdAt).local().format('hh:mm a')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.status === "active" && (
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                        <span className="text-xs text-green-600 font-medium">Live</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[200px] py-10">
            <div className="bg-muted/20 rounded-full p-4 mb-4">
              <ClipboardList className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">Create your first Poll or Quiz</h3>
            <p className="text-center text-muted-foreground max-w-[250px] mb-6">
              Engage your students with interactive polls and quizzes during your session.
            </p>
            <Button onClick={() => setShowCreateForm(true)} className="gap-2" disabled={canDisabledShowPoll()}>
              <Plus className="h-4 w-4" />
              Create New
            </Button>
          </div>
        )}
      </ScrollArea>
      <Dialog open={broadcastDialog.show} onOpenChange={(open) => !open && setBroadcastDialog({ show: false, item: null })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BellRing className="h-5 w-5 text-primary" />
              Broadcast {broadcastDialog.item?.type === 'poll' ? 'Poll' : 'Quiz'}
            </DialogTitle>
            <DialogDescription>
              This will send the {broadcastDialog.item?.type} to all participants in the session.
            </DialogDescription>
          </DialogHeader>

          {broadcastDialog.item && (
            <div className="p-4 bg-muted/20 rounded-lg border my-2">
              <div className="flex items-center gap-2 mb-2">
                <div className={cn(
                  "text-xs font-medium py-0.5 px-2 rounded-full",
                  broadcastDialog.item.type === 'poll'
                    ? "bg-blue-50 text-blue-700"
                    : "bg-purple-50 text-purple-700"
                )}>
                  {broadcastDialog.item.type === 'poll' ? 'Poll' : 'Quiz'}
                </div>
                <h4 className="font-medium text-sm">{broadcastDialog.item.title}</h4>
              </div>
              <p className="text-xs text-muted-foreground mb-2">
                {broadcastDialog.item.questions.length} question{broadcastDialog.item.questions.length !== 1 ? 's' : ''}
              </p>
              {broadcastDialog.item.questions.length > 0 && (
                <div className="text-xs text-muted-foreground line-clamp-1">
                  First question: {broadcastDialog.item.questions[0].question}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setBroadcastDialog({ show: false, item: null })}
            >
              Cancel
            </Button>
            <Button
              className="gap-2"
              onClick={handleBroadcastPollQuiz}
            >
              <Share className="h-4 w-4" />
              Broadcast to All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
};

export default PollQuizList;