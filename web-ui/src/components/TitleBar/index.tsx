import React from "react";
// import Image from 'next/image';
import {
  ArrowLeft,
  Video,
  ClipboardList,
  Pencil,
  BookOpen,
  Link2,
  Check,
  Copy,
  ChevronLeft,
  Maximize2,
  Airplay,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/componentsv2/ui/tabs";
import { AvatarGroup } from "@/componentsv2/ui/avatar-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/componentsv2/ui/tooltip";
import { cn } from "@/lib/utils";
import { extractShortSessionIdFromWindow, toTitleCase } from "src/utils/Helpers";
import TruncatedTooltipText from "../TruncatedTooltipText";
import NetworkStatus from "../NetworkStatus";

interface Organizer {
  name: string;
  role: string;
}

type TitleTab = "stream" | "poll" | "whiteboard" | "content";

interface TitleBarProps {
  isFullScreen: boolean;
  streamTitle: string;
  onEndStream: () => void;
  activeTitleTab: TitleTab;
  setActiveTitleTab: (tab: TitleTab) => void;
  setIsSidebarOpen: (open: boolean) => void;
  // organizer: Organizer;
  participants: any;
  handleCopyLink: () => void;
  isCopied: boolean;
  toggleFullScreen: () => void;
  isSidebarOpen: boolean;
  mode : string;
  isScreenShareActive: boolean;
  elapsedTime?: string; // Optional prop for elapsed time
}

const TitleBar: React.FC<TitleBarProps> = ({
  isFullScreen,
  streamTitle,
  onEndStream,
  activeTitleTab,
  setActiveTitleTab,
  setIsSidebarOpen,
  // organizer,
  participants,
  handleCopyLink,
  isCopied,
  toggleFullScreen,
  isSidebarOpen,
  mode,
  isScreenShareActive = false,
  elapsedTime = "", // Default to empty string if not provided
}) => {
  const handleTabChange = (value: TitleTab) => {
    setActiveTitleTab(value);
    setIsSidebarOpen(true);
  };

  const getUniqueParticipants = () => {
    return participants?.filter(
      (participant, index, array) =>
        index ===
        array.findIndex(
          (p) =>
            p.participant?.id === participant.participant?.id &&
            p.userId === participant.userId
        )
    );
  };

  const uniqueParticipants = getUniqueParticipants();
  
    // Detect Firefox browser
    const isFirefox = typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);
  
  return (
    <div
      className={`flex items-center justify-between mx-4 mt-2 px-3 py-1.5 bg-gradient-to-l from-primary/20 to-black/20 backdrop-blur supports-[backdrop-filter]:bg-white border rounded-t-xl ${
        isFullScreen ? "hidden" : ""
      }`}
    >
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onEndStream}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="NGenux Logo"
            width={80}
            height={24}
            className="h-5 w-auto"
          />
          <div className="flex items-center gap-1.5">
            <Video className="text-primary h-6 w-6" />
            <TruncatedTooltipText text={toTitleCase(streamTitle)}
              maxLength={20}
              className="text-sm font-medium cursor-pointer"
              as="h1" />
          </div>
          {elapsedTime && (
            <div className="flex items-center gap-1 ml-4 px-2 py-0.5 rounded-full bg-white/80 shadow text-xs font-mono text-gray-800">
              <Clock className="w-4 h-4 text-gray-600" />
              <span>{elapsedTime}</span>
            </div>
          )}
          {/* Network Status Indicator */}
            {/* Hide NetworkStatus for Firefox */}
            {!isFirefox && (
              <div className="ml-4">
                <NetworkStatus className="bg-white/80 backdrop-blur-sm px-2 py-0.5 rounded-full text-xs" />
              </div>
            )}
          <div className="flex bg-white dark:bg-gray-800 rounded-full items-center ml-8 border-l dark:border-gray-700 pl-0">
            <Tabs
              value={activeTitleTab}
              onValueChange={handleTabChange}
              className="w-auto"
            >
              <TabsList className="h-7 bg-transparent p-1 gap-2">
                <TabsTrigger
                  value="stream"
                  className="text-xs h-6 px-3 data-[state=active]:bg-secondary/20 dark:data-[state=active]:bg-secondary/30 data-[state=active]:text-secondary dark:data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none data-[state=active]:rounded-full flex items-center gap-1"
                >
                  <Airplay className="h-3 w-3" />
                  Stream
                </TabsTrigger>
                {mode!=="LIVE" && <TabsTrigger
                  value="poll"
                  className="text-xs h-6 px-3 data-[state=active]:bg-secondary/20 dark:data-[state=active]:bg-secondary/30 data-[state=active]:text-secondary dark:data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none data-[state=active]:rounded-full flex items-center gap-1"
                >
                  <ClipboardList className="h-3 w-3" />
                  Poll
                </TabsTrigger>
                }
                {/* <TabsTrigger
                  value="content"
                  className="text-xs h-6 px-3 data-[state=active]:bg-secondary/20 data-[state=active]:text-secondary data-[state=active]:rounded-full data-[state=active]:shadow-none flex items-center gap-1"
                >
                  <BookOpen className="h-3 w-3" />
                  Content
                </TabsTrigger> */}
              </TabsList>
            </Tabs>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 ml-auto">
        {/* <div className="flex items-center gap-2 border-r pr-4">
          <span className="text-xs text-muted-foreground">Organized by</span>
          <span className="text-xs font-medium">{organizer.name}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-primary">{organizer.role}</span>
        </div> */}

        {uniqueParticipants && <AvatarGroup users={uniqueParticipants} size="sm" max={4} />}

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs flex items-center gap-1.5 px-2 py-0 hover:bg-muted/50 text-gray-700"
                onClick={handleCopyLink}
              >
                <Link2 className="h-3 w-3" />
                <span className="font-mono text-primary">{extractShortSessionIdFromWindow()}</span>
                {isCopied ? (
                  <Check className="h-3 w-3 text-green-500" />
                ) : (
                  <Copy className="h-3 w-3 opacity-60" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Click to copy meeting link</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        {/* Sidebar Toggle Button */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-muted/50 text-gray-700"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              >
                <ChevronLeft
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    isSidebarOpen ? "rotate-180" : ""
                  )}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isSidebarOpen ? "Hide sidebar" : "Show sidebar"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-muted/50 text-gray-700"
                onClick={toggleFullScreen}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isFullScreen ? "Exit full screen" : "Enter full screen"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
};

export default TitleBar;
