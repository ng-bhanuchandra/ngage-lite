import React from "react"
import { UserPlus, MicOff, MoreVertical, Volume2, Share2, Mic } from "lucide-react"
import { Button } from "../../componentsv2/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../componentsv2/ui/dropdown-menu"

// ParticipantActionBar molecule: sleek action bar with icons for host controls
interface MoreOptions {
  playSound: boolean
  allowShare: boolean
  allowUnmute: boolean
}

interface ParticipantActionBarProps {
  onInvite: () => void
  onMuteAll: () => void
  moreOptions: MoreOptions
  onToggleOption: (option: keyof MoreOptions) => void
  onRequestUnmute: () => void
}

export const ParticipantActionBar: React.FC<ParticipantActionBarProps> = ({
  onInvite,
  onMuteAll,
  moreOptions,
  onToggleOption,
  onRequestUnmute
}) => (
  <div className="flex items-center justify-between border-t px-2 py-1.5 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75">
    {/* Action buttons */}
    <div className="flex gap-2">
      {/* <Button
        variant="ghost"
        size="xs"
        onClick={onInvite}
        className="h-7 px-2 text-xs"
      >
        <UserPlus className="h-3.5 w-3.5 mr-0" />
        Invite
      </Button> */}
      <Button
        variant="ghost"
        onClick={onMuteAll}
        className="h-7 px-2 text-xs"
      >
        <MicOff className="h-3.5 w-3.5 mr-0" />
        Mute All
      </Button>
    </div>

    {/* More menu */}
    {/* <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={onRequestUnmute} className="gap-2">
          <Mic className="h-3.5 w-3.5" />
          Request all to unmute
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onToggleOption('playSound')}
          className="gap-2"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Play entry/exit sound
          <div className="ml-auto">
            <div className={`h-3.5 w-3.5 rounded-sm border ${moreOptions.playSound ? 'bg-primary border-primary' : 'border-input'}`} />
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onToggleOption('allowShare')}
          className="gap-2"
        >
          <Share2 className="h-3.5 w-3.5" />
          Allow Share content
          <div className="ml-auto">
            <div className={`h-3.5 w-3.5 rounded-sm border ${moreOptions.allowShare ? 'bg-primary border-primary' : 'border-input'}`} />
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onToggleOption('allowUnmute')}
          className="gap-2"
        >
          <Mic className="h-3.5 w-3.5" />
          Allow Unmute themselves
          <div className="ml-auto">
            <div className={`h-3.5 w-3.5 rounded-sm border ${moreOptions.allowUnmute ? 'bg-primary border-primary' : 'border-input'}`} />
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu> */}
  </div>
) 