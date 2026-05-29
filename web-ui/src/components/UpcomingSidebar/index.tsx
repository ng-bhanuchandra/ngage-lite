import { Video, Calendar, Clock, BookOpen, Bell, Loader2 } from 'lucide-react'
import dayjs from 'dayjs'

// import { Button } from '@/componentsv2/ui/button'
// import { Input } from '@/componentsv2/ui/input'
import { Badge } from '@/componentsv2/ui/badge'
// import { Card, CardContent } from '@/componentsv2/ui/card'

import { SessionType } from 'src/pages/Upcoming'
// import { useStartLiveClass } from 'src/hooks/useStartLiveClass'
import { SessionDetailsPopover } from './SessionDetailsPopover'
import { cn } from '@/lib/utils'

interface UpcomingSidebarProps {
    upcomingSchedules: SessionType[]
    loadingSchedules: boolean
    handleConfirmDelete: (eventId: string) => void
    onEditEvent: (session: any) => void
}

/**
 * Schedule sidebar component
 * Displays upcoming events and quick actions
 */
export function UpcomingSidebar({ upcomingSchedules, loadingSchedules, handleConfirmDelete, onEditEvent }: UpcomingSidebarProps) {
    // const { handleStartLiveClass, isSubmitting } = useStartLiveClass({
    //     recordStream: false,
    //     isStageBroadcast: false
    // })

    return (
        <div className="h-full flex flex-col">

            {/* Scrollable content area */}
            <div className="flex-1 overflow-y-auto pr-1 pb-4">

                {/* Upcoming session section */}
                <div className="mb-12">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium">Upcoming Sessions</h3>
                        <Badge variant="outline" className="text-xs font-normal bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border-none px-2.5 py-0.5">
                            {upcomingSchedules.length} sessions
                        </Badge>
                    </div>

                    {loadingSchedules ? <div className='flex items-center justify-center py-8'> <Loader2 className={cn('animate-spin text-primary', 'h-5 w-5')} /></div> : (upcomingSchedules.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground text-sm bg-muted/20 rounded-lg">
                            <Bell className="h-5 w-5 mx-auto mb-2 text-muted-foreground/70" />
                            No upcoming sessions
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {upcomingSchedules.map((event) => {
                                const colors = {
                                    dot: 'bg-green-500',
                                    text: 'text-green-700 dark:text-green-400',
                                    badge: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
                                    border: 'border-green-200 dark:border-green-800/30'
                                }

                                return (
                                    <SessionDetailsPopover
                                        key={event.id}
                                        event={event}
                                        onEditEvent={onEditEvent}
                                        onDeleteEvent={handleConfirmDelete}
                                    >
                                        <div
                                            key={event.id}
                                            className={`relative flex items-center pl-3 pr-2 py-2 rounded-lg border ${colors.border} bg-white dark:bg-gray-950 hover:shadow-sm transition-all duration-200 cursor-pointer`}
                                        >
                                            {/* Left color indicator */}
                                            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${colors.dot}`} />

                                                {/* Content */}
                                                <div className="flex-1 min-w-0 mr-2">
                                                    <div className="flex items-center gap-1 mb-0.5">
                                                        <h4 className={`font-medium text-sm truncate ${colors.text}`}>{event?.topic ?? ''}</h4>
                                                        <Badge variant="outline" className={`text-xs font-normal px-1.5 py-0 h-4 border-none ${colors.badge}`}>
                                                            {event?.sessionDuration ?? 'N/A'}m
                                                        </Badge>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground truncate">{event?.description ?? ""}</p>
                                                </div>

                                                {/* Date/Time */}
                                                <div className="flex flex-col items-end text-xs text-muted-foreground">
                                                    <div className="flex items-center gap-1">
                                                        <Calendar className="h-3 w-3" />
                                                        <span>{dayjs(event?.startTime).format('MMM D')}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        <span>{dayjs(event?.startTime).format('h:mm A')}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </SessionDetailsPopover>
                                    );
                                })}
                            </div>
                        ))}
                </div>

                {/* Quick class creation section (for TEACHERs only) */}
                {/* {userType === 'TEACHER' && (
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-medium">Quick Meeting Creation</h3>
                            <Badge variant="secondary" className="text-xs font-normal bg-indigo-100 text-indigo-700 border-none">
                                <BookOpen className="h-3 w-3 mr-1" />
                                Teacher
                            </Badge>
                        </div>
                        <Card className="border-none shadow-sm bg-orange-50/50 dark:bg-orange-950/10 rounded-xl overflow-hidden">
                            <CardContent className="p-4">
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-sm font-medium block mb-1">Stream Title</label>
                                        <Input
                                            placeholder="e.g. Advanced Mathematics"
                                            className="h-9 border border-input/30 bg-white dark:bg-black/10"
                                        />
                                    </div>
                                    <div className="space-y-2 pt-1">
                                        <Button
                                            disabled={isSubmitting}
                                            onClick={()=> handleStartLiveClass("")}
                                            className="w-full h-9 gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-purple-600 hover:from-orange-600 hover:to-purple-700 border-none">
                                            <Video className="h-3.5 w-3.5" />
                                            Create & Go Live
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )} */}
            </div>
        </div>
    )
}
