import React, { useContext, useState } from 'react'
import dayjs from 'dayjs'
import { Clock, Video, Pencil, Trash2, Calendar, Copy, Check, Link2 } from 'lucide-react'

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/componentsv2/ui/popover"
import { Button } from '@/componentsv2/ui/button'
import { Separator } from '@/componentsv2/ui/separator'
import { useNavigate } from 'react-router-dom'
import { FEATURES, hasAccess } from 'src/constants'
import { UserSettingsContext } from 'src/providers/UserSettingsContext'

interface SessionDetailsPopoverProps {
    event: {
        id: string
        topic: string
        description: string
        startTime: Date
        endTime: Date
        isHost: boolean
    }
    children: React.ReactNode
    onEditEvent: (session: any) => void
    onDeleteEvent: (eventId: string) => void
}

export function SessionDetailsPopover({
    event,
    children,
    onEditEvent,
    onDeleteEvent
}: SessionDetailsPopoverProps) {
    const navigate = useNavigate()
    const { role } = useContext(UserSettingsContext);
    const canEditMeeting = hasAccess(role, "features", FEATURES.UPDATE_MEETING);
    const [copied, setCopied] = useState(false);

    const meetingLink = window.location.origin + `/waitingroom/s/${event.id}`;

    const handleCopyLink = () => {
        if (meetingLink) {
            navigator.clipboard.writeText(meetingLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                {children}
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-lg">{event?.topic ?? ''}</h3>
                        {canEditMeeting && event.isHost && dayjs(event.startTime).isAfter(dayjs().startOf('day')) && (
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                                    onClick={() => onEditEvent(event)}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => onDeleteEvent(event.id)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    <p className="text-sm text-muted-foreground">{event?.description ?? ''}</p>

                    <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{dayjs(event.startTime).format('dddd, MMMM D, YYYY')}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>
                                {dayjs(event.startTime).format('h:mm A')} - {dayjs(event.endTime).format('h:mm A')}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg justify-end w-full">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs flex items-center gap-1.5 px-2 py-0 hover:bg-gray-200 text-gray-700"
                            onClick={handleCopyLink}
                        >
                            <Link2 className="h-3 w-3" />
                            <span className="font-mono text-primary">{'Meeting Link'}</span>
                            {copied ? (
                                <Check className="h-3 w-3 text-green-500" />
                            ) : (
                                <Copy className="h-3 w-3 opacity-60" />
                            )}
                        </Button>
                    </div>

                    <Separator className="my-2" />

                    {dayjs(event.startTime).isAfter(dayjs().startOf('day')) && <Button
                        className="w-full"
                        onClick={() => navigate(`/waitingroom/h/${event.id}`)}
                    >
                        <Video className="h-4 w-4 mr-2" />
                        Join Session
                    </Button>}
                </div>
            </PopoverContent>
        </Popover>
    )
} 