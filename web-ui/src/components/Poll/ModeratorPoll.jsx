import { useEffect, useState } from "react";
import {
  ClipboardList,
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

dayjs.extend(utc);
dayjs.extend(timezone);

export const ModeratorPoll = ({ data, endPoll, showPoll, setShowPoll, showAllPolls, setShowAllPolls }) => {
  const isPollActive = data.status === "active";
  const { question, options, totalVotes, duration, title, createdAt, status, id } = data;
  const [showResults, setShowResults] = useState(false);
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
    return () => clearInterval(interval);
  }, [id, isPollActive]);

  // useEffect(() => {
  //   updatePollData(data);
  // }, [data, updatePollData]);

  useEffect(() => {
    const headingTimer = setTimeout(() => {
      setShowResults(true);
    }, duration * 1000);

    return () => {
      clearTimeout(headingTimer);
    };
  }, [id, duration, isPollActive]);

  useEffect(() => {
    if (remaining === 1 && isPollActive) {
      endPoll(id)
    }
  }, [remaining])

  const calculatePercentage = (votes) => {
    return totalVotes === 0 ? 0 : Math.round((votes / totalVotes) * 100);
  };

  const currentPoll = { type: "poll" }

  return (
    <>
      {showPoll &&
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
                  <Badge variant="secondary" className="text-[10px]">{isPollActive ? "Active": status === "draft" ? "Draft" : "Completed"}</Badge>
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

            <div className="space-y-4">
              {options.map((option, index) => {
                const percentage = calculatePercentage(option.votes)
                // const isSelected = selectedOption === option.text
                const isSelected = true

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
                        <span className={cn(
                          "text-sm",
                          isSelected && "font-medium text-secondary"
                        )}>
                          {option.value}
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
                          {option.votes} votes
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
          <div className="flex flex-col items-center mt-8">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-5 w-5 text-secondary" />
              <h3 className="font-medium">Poll Results</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {totalVotes} people have voted in this poll
            </p>
          </div>
        </>
}
    </>
  );
};