import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../componentsv2/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {  MoreHorizontal, Grid, Video, Maximize2 } from "lucide-react";
import { useContext } from "react";
import { hasAccess, FEATURES } from "src/constants";
import { UserSettingsContext } from "src/providers/UserSettingsContext";

interface MoreOptionsMenuProps {
  setShowWhiteboard: (value: boolean) => void;
  setShowDocs: (value: boolean) => void;
  setShowCode: (value: boolean) => void;
  setShowBreakdown: (value: boolean) => void;
  setShowQA: (value: boolean) => void;
  handleMuteAll: () => void;
  handleFullScreen: () => void;
  handleLockMeeting: () => void;
  recodingEnabled: boolean;
  parentId?: string;
}

export default function MoreOptionsMenu({
  setShowWhiteboard,
  setShowDocs,
  setShowCode,
  setShowQA,
  handleMuteAll,
  handleFullScreen,
  handleLockMeeting,
  recodingEnabled,
  parentId
}: MoreOptionsMenuProps) {
  const { isStageOwner, role } = useContext(UserSettingsContext);
  const hasCollaborationTools = hasAccess(role, "features", FEATURES.START_BREAKOUT_ROOM) && !parentId;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full h-10 w-10"
          aria-label="More options"
        >
          <MoreHorizontal className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        sideOffset={5}
        alignOffset={0}
        className={`${hasCollaborationTools ? `w-[600px]` : `w-[400px]`} max-w-[94vw] p-2 bg-white/90 backdrop-blur-sm border-none shadow-2xl rounded-xl`}
      >
        <div className={`grid ${hasCollaborationTools ? `grid-cols-3`: `grid-cols-2`} gap-2`}>
          {/* Collaboration Tools Column */}
          {hasCollaborationTools && <div>
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground mb-1">Collaboration Tools</div>
            <div className="space-y-1">
              {/* <DropdownMenuItem onClick={() => setShowWhiteboard(true)} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 group-hover:from-blue-500/20 group-hover:to-purple-500/20 transition-all">
                  <Share2 className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Whiteboard</span>
                  <span className="text-xs text-muted-foreground truncate">Share whiteboard</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => setShowDocs(true)} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500/10 to-teal-500/10 group-hover:from-emerald-500/20 group-hover:to-teal-500/20 transition-all">
                  <FileText className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Documents</span>
                  <span className="text-xs text-muted-foreground truncate">Share docs</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => setShowCode(true)} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/10 to-blue-500/10 group-hover:from-cyan-500/20 group-hover:to-blue-500/20 transition-all">
                  <FileText className="w-4 h-4 text-cyan-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Code Editor</span>
                  <span className="text-xs text-muted-foreground truncate">Live coding</span>
                </div>
              </DropdownMenuItem> */}
              <DropdownMenuItem disabled className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500/10 to-purple-500/10 group-hover:from-violet-500/20 group-hover:to-purple-500/20 transition-all">
                  <Grid className="w-4 h-4 text-violet-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Breakout</span>
                  <span className="text-xs text-muted-foreground truncate">Group rooms</span>
                </div>
              </DropdownMenuItem>
            </div>
          </div>}

          {/* Room Controls Column */}
          <div>
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground mb-1">Room Controls</div>
            <div className="space-y-1">
              <DropdownMenuItem disabled className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500/10 to-red-500/10 group-hover:from-rose-500/20 group-hover:to-red-500/20 transition-all">
                  <Video className="w-4 h-4 text-rose-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">{recodingEnabled ? "Recording" : "Record"}</span>
                  <span className="text-xs text-muted-foreground truncate">Session</span>
                </div>
              </DropdownMenuItem>
              {/* <DropdownMenuItem onClick={handleMuteAll} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-red-500/10 to-pink-500/10 group-hover:from-red-500/20 group-hover:to-pink-500/20 transition-all">
                  <Video className="w-4 h-4 text-red-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Mute All</span>
                  <span className="text-xs text-muted-foreground truncate">Audio control</span>
                </div>
              </DropdownMenuItem> */}

              

              {/* <DropdownMenuItem onClick={() => setShowQA(true)} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500/10 to-yellow-500/10 group-hover:from-amber-500/20 group-hover:to-yellow-500/20 transition-all">
                  <ClipboardList className="w-4 h-4 text-amber-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Q&A Queue</span>
                  <span className="text-xs text-muted-foreground truncate">Questions</span>
                </div>
              </DropdownMenuItem> */}
            </div>
          </div>

          {/* Meeting Controls Column */}
          <div>
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground mb-1">Meeting Controls</div>
            <div className="space-y-1">
              <DropdownMenuItem onClick={handleFullScreen} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500/10 to-blue-500/10 group-hover:from-indigo-500/20 group-hover:to-blue-500/20 transition-all">
                  <Maximize2 className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Fullscreen</span>
                  <span className="text-xs text-muted-foreground truncate">View mode</span>
                </div>
              </DropdownMenuItem>

              {/* <DropdownMenuItem onClick={handleLockMeeting} className="group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-slate-500/10 to-gray-500/10 group-hover:from-slate-500/20 group-hover:to-gray-500/20 transition-all">
                  <Lock className="w-4 h-4 text-slate-600" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium truncate">Lock</span>
                  <span className="text-xs text-muted-foreground truncate">Meeting</span>
                </div>
              </DropdownMenuItem> */}
            </div>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}