import { cn } from "@/lib/utils";

import { ScrollArea } from "../../componentsv2/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../componentsv2/ui/dialog";
import {
  Users,
  MessageSquare,
  ChevronLeft,
  ClipboardList,
  Plus,
  Share,
  BellRing,
  Radio,
  FileText, HelpCircle
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../componentsv2/ui/tooltip";
import React, { createRef, useContext, useEffect } from "react";
import { ParticipantSearch } from "../Participant/ParticipantSearch";
import { ParticipantSortFilter } from "../Participant/ParticipantSortFilter";
import { ParticipantActionBar } from "../Participant/ParticipantActionBar";
import RaiseHand from "../Chat/RaiseHand";
// import { PollQuizCreator } from "../../componentsv2/ui/PollQuizCreator";
import { Button } from "../../componentsv2/ui/button";
import { ResizeHandle } from "../../componentsv2/ui/resize-handle";
import ChatPanel from "../Stage/ChatPanel";
import { FEATURES, hasAccess } from "src/constants";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { AnnotationContext } from "src/providers/AnnotationContext";
import SidebarTabButton from "../SidebarTabButton";

interface Participant {
  participant: any;
  id: string;
  userId: string;
  attributes: {
    isHost?: string; // Assuming it can be undefined or null
    username?: string; // Assuming it can be undefined or null
    [key: string]: any; // To allow other potential attributes
  };
  capabilities: Record<string, any>; // Assuming capabilities is an object with string keys
  isLocal: boolean;
  userInfo: Record<string, any>; // Assuming userInfo is an object with string keys
  videoStopped: boolean;
  audioMuted: boolean;
  isPublishing: boolean;
  streams: any;
}

interface Message {
  id: string;
  sender: {
    id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  timestamp: Date;
}

// Poll and Quiz interfaces
interface PollQuizOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

interface PollQuizQuestion {
  id: string;
  text: string;
  options: PollQuizOption[];
  type: "single" | "multiple";
  timeLimit?: number; // in seconds
}

interface PollQuizItem {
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

interface RightSidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  activeTab: "participants" | "chat" | "pollquiz" | "notes" | "qna";
  setActiveTab: (tab: "participants" | "chat" | "pollquiz" | "notes" | "qna") => void;
  participants: Participant[];
  messages: Message[];
  newMessage: string;
  setNewMessage: (msg: string) => void;
  handleSendMessage: (e: React.FormEvent) => void;
  handleCopyLink: () => void;
  setActivePoll: (poll: any) => void;
  setChatRoomData: (data: any) => void;
  setIsModerator: (data: any) => void;
  setActiveTitleTab: (data: string) => void;
  setChatSessionDetails: (data: any) => void;
  setIsRecordingInProgress: (data: boolean) => void;
  stageInfo: any;
  handleLeaveStage: any;
  handleRemoveUser: any;
  isStageOwner: any;
  stageJoined: any;
  handleMetadataInBroadcast: any;
  handleScreenShareParticipant: any;
  setWhiteboardActive: any;
  chatPanelOpen: any;
  toggleChatPanel: any;
  moderator:any;
  mode:any;
  activeTitleTab:string;
  setScreenShareAnnotationActive?: any;
}

export function RightSidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  activeTab,
  setActiveTab,
  participants,
  messages,
  newMessage,
  handleSendMessage,
  stageInfo,
  handleLeaveStage,
  handleRemoveUser,
  isStageOwner,
  stageJoined,
  handleMetadataInBroadcast,
  handleScreenShareParticipant,
  setWhiteboardActive,
  chatPanelOpen,
  toggleChatPanel,
  handleCopyLink,
  setChatRoomData,
  setIsModerator,
  setChatSessionDetails,
  setIsRecordingInProgress,
  setActiveTitleTab,
  activeTitleTab,
  mode,
  setScreenShareAnnotationActive
}: RightSidebarProps) {
  // Local state for search, sort, filter, and action bar options
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<"az" | "za">("az");
  const [filter, setFilter] = React.useState<
    // "all" | "mobile" | "phone" | "raised"
    "all" | "raised"
  >("all");
  const [moreOptions, setMoreOptions] = React.useState({
    playSound: true,
    allowShare: true,
    allowUnmute: true,
  });
  const [layout, setLayout] = React.useState<"list" | "grid">("list");
  const [width, setWidth] = React.useState(350);
  const [audioVideoIssueUsers, setAudioVideoIssueUsers] = React.useState([]);
  const [totalParticipantCount, setTotalParticipantCount] = React.useState(0);
  const sidebarRef = React.useRef<HTMLDivElement>(null);
   const {  role, raiseHandSettings } =
      useContext(UserSettingsContext);
  // Define the type for the ref to include muteAllParticipants
  const { chatRef } = useContext(AnnotationContext);

  // Poll & Quiz state
  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [notification, setNotification] = React.useState<{
    show: boolean;
    message: string;
    type: "success" | "warning";
  }>({ show: false, message: "", type: "success" });
  const [broadcastDialog, setBroadcastDialog] = React.useState<{
    show: boolean;
    item: PollQuizItem | null;
  }>({ show: false, item: null });
  

  
  // Memoize the resize handler to prevent unnecessary re-renders
  const handleResize = React.useCallback((newWidth: number) => {
    setWidth(newWidth);
  }, []);

  // Set a wider width for Poll & Quiz tab and initialize with sample poll
  useEffect(() => {
    // Save the previous width before changing to poll/quiz tab
   const prevWidth = width;
    
    if (activeTab === 'pollquiz' || activeTab === 'notes' || activeTab === 'qna') {
      // Increase width for poll/quiz, notes, and Q&A tabs
      const newWidth = activeTab === 'notes' ? 500 : activeTab === 'qna' ? 450 : 450;
      setWidth(newWidth);
    } else if (prevWidth > 350) {
      // Reset to default width when switching to other tabs
      // Only if the width was previously increased
      setWidth(350);
    }

    // We don't include width in dependencies to avoid reset loops
  }, [activeTab]);

  // Format date for poll/quiz items
  const formatDate = (date: Date) => {
    // return formatDistanceToNow(date, { addSuffix: true })
    return date.toLocaleString(); // Format the date as a string
  };

  // Handle launching a poll or quiz
  const handleLaunchPollQuiz = (item: PollQuizItem) => {
    // Open the broadcast confirmation dialog
    setBroadcastDialog({
      show: true,
      item: item,
    });
  };

  // Handle broadcasting a poll or quiz to participants
  const handleBroadcastPollQuiz = () => {
    if (!broadcastDialog.item) return;

    const item = broadcastDialog.item;

    // Close the dialog
    setBroadcastDialog({ show: false, item: null });

    // Show notification
    setNotification({
      show: true,
      message: `${item.type === "poll" ? "Poll" : "Quiz"} "${
        item.title
      }" is now live and broadcasted to all participants!`,
      type: "success",
    });

    // Auto-hide notification after 3 seconds
    setTimeout(
      () => setNotification({ show: false, message: "", type: "success" }),
      3000
    );

    // In a real implementation, this would send the poll/quiz to all participants
    // For example, using WebSockets or another real-time communication method
    console.log(
      `Broadcasting ${item.type} "${item.title}" to all participants`
    );
  };

  
  // Handler for toggling action bar options
  const handleToggleOption = (option: keyof typeof moreOptions) => {
    setMoreOptions((prev) => ({ ...prev, [option]: !prev[option] }));
    handleRequestUnmute()
  };

  // Handler for Request all to unmute
  const handleRequestUnmute = () => {
    // TODO: Implement actual logic
    alert("This feature is not implemented yet. Coming soon!");
  };

  // Handler for Invite
  const handleInvite = () => {
    handleCopyLink()
  };

  // Handler for Mute All
  const handleMuteAll = () => {
    chatRef.current?.muteAllParticipants();
  };

  

  // Helper to get unique, non-screen participants
const getUniqueParticipants = (list: any[]) =>
  list
    .filter(Boolean)
    .filter(
      (p, index, self) =>
        (p.attributes?.username
          ? self.findIndex(q => q.attributes?.username === p.attributes?.username) === index
          : self.findIndex(q => q.userId === p.userId) === index
        )
    )
    .filter(p => !p.userId?.toLowerCase().includes("-screen"));

// Get all unique, non-screen participants
const allUniqueParticipants = getUniqueParticipants([
  ...participants,
  ...audioVideoIssueUsers
]);

// Filter and sort participants based on search, sort, and filter
let filteredParticipants = allUniqueParticipants.filter(
  (p) =>
    p.attributes?.username?.toLowerCase().includes(search.toLowerCase())
);
  // if (filter === "mobile")
  //   filteredParticipants = filteredParticipants.filter(
  //     (p) => p.attributes?.isHost === "false"
  //   ); // Placeholder: replace with actual mobile logic
  // if (filter === "phone")
  //   filteredParticipants = filteredParticipants.filter(
  //     (p) => p.attributes?.isHost === "true"
  //   ); // Placeholder: replace with actual phone logic
  if (filter === "raised")
    filteredParticipants = filteredParticipants.filter(
      (p) => raiseHandSettings?.raisedHands?.includes(p.attributes.username)
    ); // Placeholder: replace with actual raised hand logic
  filteredParticipants = filteredParticipants.sort((a, b) =>
    sort === "az"
      ? a.attributes.username.localeCompare(b.attributes.username)
      : b.attributes.username.localeCompare(a.attributes.username)
  );
  const uniqueParticipants = participants && participants.filter(
  (participant, index, array) =>
    !participant.userId?.includes("-screen") && 
    index ===
      array.findIndex(
        (p) =>
          p.participant?.id === participant.participant?.id &&
          p.userId === participant.userId
  ));
  // filteredParticipants = filteredParticipants.filter(item => !item.capabilities.has("publish")); // Exclude local participant from the list
  return (
    <div
      ref={sidebarRef}
      className={cn(
        "h-[calc(100vh-65px)] border-l bg-background flex flex-col transition-all duration-300 ease-in-out",
        activeTab === "pollquiz" && "sidebar-poll-quiz" // Add a class for styling
      )}
      style={{
        width: isSidebarOpen ? `${width}px` : "0px",
        overflow: isSidebarOpen ? "visible" : "hidden",
        opacity: isSidebarOpen ? 1 : 0,
      }}
    >
      {/* Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "absolute -left-8 top-4 h-8 w-8 z-10",
          "bg-white border rounded-full shadow-md",
          "hover:bg-accent hover:text-primary",
          "transition-all duration-300",
          isSidebarOpen && "rotate-180"
        )}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

        <>
          <ResizeHandle onResize={handleResize} />
          <div className="h-full flex flex-col">
            <div className="flex border-b">
            <SidebarTabButton
              icon={<Users className="h-4 w-4" />}
              label="Participants"
              isActive={activeTab === "participants"}
              onClick={() => setActiveTab("participants")}
              tooltip="People"
              badge={
                <div className="absolute -top-2 -right-2 text-[10px] font-medium bg-primary/10 text-primary rounded-full px-1">
                  {hasAccess(role, "features", FEATURES.PARTICIPANT_LIST_COUNT) && (
                    <span>{totalParticipantCount}</span>
                  )}
                </div>
              }
            />
            <SidebarTabButton
              icon={<MessageSquare className="h-4 w-4" />}
              label="Chat"
              isActive={activeTab === "chat"}
              onClick={() => setActiveTab("chat")}
              tooltip="Chat"
            />
            {hasAccess(role, "features", FEATURES.POLL) && mode !== "LIVE" && <SidebarTabButton
              icon={<ClipboardList className="h-4 w-4" />}
              label="Poll"
              isActive={activeTab === "pollquiz"}
              onClick={() => setActiveTab("pollquiz")}
              tooltip="Poll"
            />}
            {/* <SidebarTabButton
              icon={<FileText className="h-4 w-4" />}
              label="Live Notes"
              isActive={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
              tooltip="Live Notes"
            />
            <SidebarTabButton
              icon={<HelpCircle className="h-4 w-4" />}
              label="Live Q&A"
              isActive={activeTab === "qna"}
              onClick={() => setActiveTab("qna")}
              tooltip="Live Q&A"
            /> */}
            </div>
            <div className="flex-1 overflow-hidden flex flex-col relative">
              {/* Search, sort, filter, and layout controls in single row */}
                  {activeTab === "participants" && <div className="flex items-center gap-1 p-2 pb-0">
                    <ParticipantSearch value={search} onChange={setSearch} />
                    <ParticipantSortFilter
                      sort={sort}
                      onSortChange={setSort}
                      filter={filter}
                      onFilterChange={setFilter}
                    />
                    {/* <LayoutToggle layout={layout} onLayoutChange={setLayout} /> */}
                  </div>}
                      {/* {filteredParticipants.map((participant) => (
                        <ParticipantCard
                          key={participant.id}
                          participant={participant}
                          layout={layout}
                          streamsToDisplay={participant.streams}
                        />
                      ))} */}
                      <ChatPanel
                        participants={filteredParticipants}
                        stageInfo={stageInfo}
                        handleLeaveStage={handleLeaveStage}
                        handleRemoveUser={handleRemoveUser}
                        isStageOwner={isStageOwner}
                        stageJoined={stageJoined}
                        handleMetadataInBroadcast={handleMetadataInBroadcast}
                        handleScreenShareParticipant={
                          handleScreenShareParticipant
                        }
                        setWhiteboardActive={setWhiteboardActive}
                        chatPanelOpen={chatPanelOpen}
                        toggleChatPanel={toggleChatPanel}
                        activeTab={activeTab}
                        layout={layout}
                        setActiveTab={setActiveTab}
                        setChatRoomData={setChatRoomData}
                        setIsModerator={setIsModerator}
                        setChatSessionDetails={setChatSessionDetails}
                        setIsRecordingInProgress={setIsRecordingInProgress}
                        isSidebarOpen={isSidebarOpen}
                        setIsSidebarOpen={setIsSidebarOpen}
                        setActiveTitleTab={setActiveTitleTab}
                        activeTitleTab={activeTitleTab}
                        audioVideoIssueUsers={audioVideoIssueUsers}
                        setAudioVideoIssueUsers={setAudioVideoIssueUsers}
                        setScreenShareAnnotationActive={setScreenShareAnnotationActive}
                        setTotalParticipantCount={setTotalParticipantCount}
                      />
            </div>
          {activeTab === "participants" && hasAccess(role, "features", FEATURES.MODIFY_AV_CONTROLS) && mode!=="LIVE" && (
            <div className="shrink-0">
              <ParticipantActionBar
                onInvite={handleInvite}
                onMuteAll={handleMuteAll}
                moreOptions={moreOptions}
                onToggleOption={handleToggleOption}
                onRequestUnmute={handleRequestUnmute}
              />
            </div>
          )}
          </div>

          {/* Broadcast Confirmation Dialog */}
          <Dialog
            open={broadcastDialog.show}
            onOpenChange={(open) =>
              !open && setBroadcastDialog({ show: false, item: null })
            }
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <BellRing className="h-5 w-5 text-primary" />
                  Broadcast{" "}
                  {broadcastDialog.item?.type === "poll" ? "Poll" : "Quiz"}
                </DialogTitle>
                <DialogDescription>
                  This will send the {broadcastDialog.item?.type} to all
                  participants in the session.
                </DialogDescription>
              </DialogHeader>

              {broadcastDialog.item && (
                <div className="p-4 bg-muted/20 rounded-lg border my-2">
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className={cn(
                        "text-xs font-medium py-0.5 px-2 rounded-full",
                        broadcastDialog.item.type === "poll"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-purple-50 text-purple-700"
                      )}
                    >
                      {broadcastDialog.item.type === "poll" ? "Poll" : "Quiz"}
                    </div>
                    <h4 className="font-medium text-sm">
                      {broadcastDialog.item.title}
                    </h4>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {broadcastDialog.item.questions.length} question
                    {broadcastDialog.item.questions.length !== 1 ? "s" : ""}
                  </p>
                  {broadcastDialog.item.questions.length > 0 && (
                    <div className="text-xs text-muted-foreground line-clamp-1">
                      First question: {broadcastDialog.item.questions[0].text}
                    </div>
                  )}
                </div>
              )}

              <DialogFooter className="flex sm:justify-between">
                <Button
                  variant="outline"
                  onClick={() =>
                    setBroadcastDialog({ show: false, item: null })
                  }
                >
                  Cancel
                </Button>
                <Button className="gap-2" onClick={handleBroadcastPollQuiz}>
                  <Share className="h-4 w-4" />
                  Broadcast to All
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>

    </div>
  );
}