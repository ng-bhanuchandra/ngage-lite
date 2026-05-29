import { useState, useEffect } from "react";
import { Button } from "@/componentsv2/ui/button";
import {
  ClipboardList,
  Check,
  BarChart3,
  Users,
  ListFilter
} from "lucide-react"
import { motion } from "framer-motion";
import { cn } from "@/lib/utils"
import { Badge } from "@/componentsv2/ui/badge"
import dayjs from 'dayjs';
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import TruncatedTooltipText from "../TruncatedTooltipText";
import TooltipButton from "../TooltipButton";
import { useAuth } from "src/providers/AuthTokenProvider";
dayjs.extend(utc);
dayjs.extend(timezone);

export const ViewerPoll = ({ data, submitVote, endPoll, showPoll, setShowPoll, showAllPolls, setShowAllPolls }) => {
  const { user } = useAuth()
  const [selectedOption, setSelectedOption] = useState();
  const isPollActive = data.status === "active";
  const { question, options, totalVotes, duration, title, createdAt, id } = data;
  const [showOptions, setShowOptions] = useState(true); // Control visibility of options
  const [showResults, setShowResults] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [remaining, setRemaining] = useState(duration);
  
  useEffect(() => {
    setRemaining(duration);
  }, [id, duration]);

  // Countdown effect: only run when poll is active
  useEffect(() => {
    if (!isPollActive) return;
    const interval = setInterval(() => {
      setRemaining(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    setSubmitted(false); // Reset submitted state when poll starts
    setSelectedOption(null); // Reset selected option when poll starts
    return () => clearInterval(interval);
  }, [id, isPollActive]);

  // useEffect(() => {
  //   updatePollData(data);
  // }, []);

  useEffect(() => {
    const headingTimer = setTimeout(() => {
      setShowResults(true);
    }, duration * 1000);

    const optionsTimer = setTimeout(() => {
      setShowOptions(false);
    }, duration * 1000);

    return () => {
      clearTimeout(headingTimer);
      clearTimeout(optionsTimer);
    };
  }, [id, duration, isPollActive]);

  useEffect(() => {
    if (remaining === 1 && isPollActive) {
      endPoll(id)
    }
  }, [remaining])

  const hasVoted = Array.isArray(data?.selectedBy) && data.selectedBy.includes(user?.name);

  const handleVote = (selectedOptionId) => {
    const userId = user?.name;
    const updatedOptions = options.map((option) => {
      if (option.id === selectedOptionId) {
        return {
          ...option,
          votes: option.votes + 1,
          selected: true,
          selectedBy: Array.isArray(option.selectedBy)
            ? [...option.selectedBy, userId]
            : [userId]
        };
      }
      return {
        ...option,
        selected: false,
        selectedBy: Array.isArray(option.selectedBy) ? option.selectedBy : []
      };
    });

    const updatedPollData = {
      ...data,
      options: updatedOptions,
      totalVotes: totalVotes + 1,
      // Mark only the selected option as selected for this user
      selected: true,
      // Add userId to poll-level selectedBy only if not already present
      selectedBy: Array.isArray(data.selectedBy)
        ? data.selectedBy.includes(userId)
          ? data.selectedBy
          : [...data.selectedBy, userId]
        : [userId]
    };

    submitVote(updatedPollData);
  };

  const calculatePercentage = (votes) => {
    return totalVotes === 0 ? 0 : Math.round((votes / totalVotes) * 100);
  };

  const currentPoll = { type: "poll" }
 
  return (
    <>
      {showPoll && (
          <>
            {/* Poll Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="bg-secondary/20 p-2 rounded-full">
                  <ClipboardList className="h-5 w-5 text-secondary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">
                      {"Live Poll"}
                    </h2>
                    <Badge variant="secondary" className="text-[10px]">{isPollActive ? "Active": "Completed"}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                   <TruncatedTooltipText className="text-xs text-muted-foreground" text={title} maxLength={12} /> • {dayjs.utc(createdAt).local().format('hh:mm a')}{isPollActive && <span> • {remaining}s left</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-secondary/10 px-3 py-1 rounded-full">
                  <Users className="h-3.5 w-3.5 text-secondary" />
                  <span className="text-xs font-medium text-secondary">
                    {/* {currentPoll.totalVotes} votes */} votes {totalVotes}
                  </span>
                </div>
              <TooltipButton
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setShowAllPolls(!showAllPolls)}
                ariaLabel={showAllPolls ? "Hide all polls" : "Show all polls"}
                icon={<ListFilter className="h-4 w-4" />}
                tooltipText={
                  <span className="text-xs">
                    {showAllPolls ? "Hide all polls" : "Show all polls"}
                  </span>
                }
              />
              </div>
            </div>
            {/* Poll Content */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6"
            >
              <div className="flex items-center justify-center mb-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "mb-2",
                    currentPoll.type === "poll" ? "border-secondary/30 text-secondary" : "border-amber-200 text-amber-700 bg-amber-50"
                  )}
                >
                  {currentPoll.type === "poll" ? "Poll" : "Quiz"}
                </Badge>
              </div>
              <h2 className="text-xl font-medium mb-6 text-center">
                {question}
              </h2>
              {!submitted && isPollActive ? <div className="space-y-3">
                {options.map(({ id, value, votes }, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.1 }}
                    onClick={() => setSelectedOption(id)}
                    style={{ cursor: "pointer" }}
                    className={cn(
                      "p-4 rounded-lg border-2 cursor-pointer transition-all",
                      selectedOption === id
                        ? "border-secondary bg-secondary/5 shadow-md"
                        : "border-border hover:border-muted-foreground",
                      submitted && "pointer-events-none opacity-80"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center transition-colors",
                          selectedOption === id
                            ? "bg-secondary text-white"
                            : "border-2 border-muted-foreground"
                        )}>
                        {selectedOption === id && <Check className="h-3 w-3" />}
                      </div>
                      <span className="text-sm font-medium">{value}</span>
                    </div>
                  </motion.div>
                ))}
              </div> : <div className="space-y-4">
                {options.map(({ id, value, votes }, index) => {
                  const percentage = calculatePercentage(votes)
                  // const isSelected = selectedOption === option.text
                  const isSelected = selectedOption === value
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {true && (
                            <div className="bg-secondary/20 p-1 rounded-full">
                              <Check className="h-3 w-3 text-secondary" />
                            </div>
                          )}
                          <span className={cn(
                            "text-sm",
                            true && "font-medium text-secondary"
                          )}>
                            {value}
                          </span>
                        </div>
                        <span className="text-sm font-medium">
                          {percentage}%
                        </span>
                      </div>
                      <div className="relative h-8 w-full overflow-hidden rounded-md bg-secondary/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 1, ease: "easeOut" }}
                          className={cn(
                            "absolute h-full rounded-md",
                            isSelected ? "bg-secondary" : "bg-secondary/40"
                          )}
                        />
                        <div className="absolute inset-0 flex items-center justify-start px-3">
                          <span className="text-xs font-medium text-white drop-shadow-md">
                            {votes} votes
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>}
            </motion.div>
          {!hasVoted && !submitted && isPollActive && (
            <Button
              onClick={() => { handleVote(selectedOption); setSubmitted(true); }}
              disabled={!selectedOption}
              className="w-full bg-secondary hover:bg-secondary/90"
            >
              Submit Answer
            </Button>
          )}
          {submitted && isPollActive && (
            <div className="text-center py-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, type: "spring" }}
                className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4"
              >
                <Check className="h-8 w-8 text-green-600" />
              </motion.div>
              <h3 className="text-lg font-medium mb-2">Thank you!</h3>
              <p className="text-muted-foreground">
                Your response has been recorded.
              </p>
            </div>
          )} 
          {(hasVoted || !isPollActive || showResults) && (
            <div className="flex flex-col items-center mt-8">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="h-5 w-5 text-secondary" />
                <h3 className="font-medium">Poll Results</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                {totalVotes} people have voted in this poll
              </p>
            </div>
          )}
          </>
      )
      }
    </>
  );
};