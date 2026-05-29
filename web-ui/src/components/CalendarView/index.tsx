import React from 'react'
import dayjs from 'dayjs'
import { cn } from '@/lib/utils'
import isToday from 'dayjs/plugin/isToday'
import weekday from 'dayjs/plugin/weekday'
import isoWeek from 'dayjs/plugin/isoWeek'
import weekOfYear from 'dayjs/plugin/weekOfYear'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import localizedFormat from 'dayjs/plugin/localizedFormat'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Extend dayjs with needed plugins
dayjs.extend(isToday)
dayjs.extend(weekday)
dayjs.extend(weekOfYear)
dayjs.extend(advancedFormat)
dayjs.extend(isoWeek)
dayjs.extend(localizedFormat)

import { Button } from '@/componentsv2/ui/button'
import { Card, CardContent } from '@/componentsv2/ui/card'

import { SessionType, UpcomingType } from '../../pages/Upcoming'
import { SessionDetailsPopover } from '../UpcomingSidebar/SessionDetailsPopover'

interface CalendarViewProps {
    view: UpcomingType
    currentDate: Date
    selectedDate: Date
    upcomingSchedules: SessionType[]
    handlePrevious: () => void
    handleNext: () => void,
    handleConfirmDelete: (sessionId: string) => void
    onEditEvent: (session: any) => void
}

/**
 * Main calendar view component
 * Displays the calendar in day, week, or month view
 */
export function CalendarView({
    view,
    selectedDate,
    upcomingSchedules,
    handlePrevious,
    handleNext,
    handleConfirmDelete,
    onEditEvent
}: CalendarViewProps) {
    // Generate time slots for the day view (from 12 AM to 11 PM)
    const timeSlots = Array.from({ length: 24 }, (_, i) => i)
    // Get events for the current view
    const getEventsForDay = (day: Date) => {
        return upcomingSchedules.filter(event => dayjs(event.startTime).isSame(dayjs(day), 'day')
        )
    }

    // Add this helper function at the top of your component
    const calculateEventLayout = (events: SessionType[]) => {
        if (events.length === 0) return []

        // Sort events by start time
        const sortedEvents = events.sort((a, b) =>
            dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf()
        )

        // Group overlapping events
        const eventGroups: SessionType[][] = []

        sortedEvents.forEach(event => {
            const eventStart = dayjs(event.startTime)
            const eventEnd = dayjs(event.endTime)

            // Find a group where this event overlaps with any event in the group
            let addedToGroup = false

            for (let group of eventGroups) {
                const hasOverlap = group.some(groupEvent => {
                    const groupStart = dayjs(groupEvent.startTime)
                    const groupEnd = dayjs(groupEvent.endTime)

                    // Check if events overlap (start before other ends and end after other starts)
                    return eventStart.isBefore(groupEnd) && eventEnd.isAfter(groupStart)
                })

                if (hasOverlap) {
                    group.push(event)
                    addedToGroup = true
                    break
                }
            }

            // If no overlapping group found, create new group
            if (!addedToGroup) {
                eventGroups.push([event])
            }
        })

        // Calculate layout for each event
        const eventLayouts = []

        eventGroups.forEach(group => {
            const groupSize = group.length

            group.forEach((event, index) => {
                eventLayouts.push({
                    ...event,
                    column: index,
                    totalColumns: groupSize,
                    widthPercent: 100 / groupSize,
                    leftPercent: (index * 100) / groupSize
                })
            })
        })

        return eventLayouts
    }

    // Ref for auto-scrolling to current time
    const dayScrollRef = React.useRef<HTMLDivElement>(null)
    const weekScrollRef = React.useRef<HTMLDivElement>(null)

    // Helper to animate scroll
    function smoothScrollTo(element: HTMLElement, to: number, duration = 400) {
        const start = element.scrollTop
        const change = to - start
        const startTime = performance.now()
        function animateScroll(currentTime: number) {
            const elapsed = currentTime - startTime
            const progress = Math.min(elapsed / duration, 1)
            element.scrollTop = start + change * progress
            if (progress < 1) {
                requestAnimationFrame(animateScroll)
            }
        }
        requestAnimationFrame(animateScroll)
    }

    // Scroll to current time in day view
    React.useEffect(() => {
        if (view === 'day' && dayjs(selectedDate).isSame(dayjs(), 'day') && dayScrollRef.current) {
            const now = dayjs()
            const nowTop = now.hour() * 60 + now.minute()
            smoothScrollTo(dayScrollRef.current, Math.max(nowTop - 120, 0))
        }
    }, [view, selectedDate])

    // Scroll to current time in week view
    React.useEffect(() => {
        if (view === 'week' && weekScrollRef.current) {
            // Only scroll if current week contains today
            const weekStart = dayjs(selectedDate).startOf('week')
            const weekEnd = dayjs(selectedDate).endOf('week')
            if (dayjs().isSameOrAfter(weekStart, 'day') && dayjs().isSameOrBefore(weekEnd, 'day')) {
                const now = dayjs()
                const nowTop = now.hour() * 60 + now.minute()
                smoothScrollTo(weekScrollRef.current, Math.max(nowTop - 120, 0))
            }
        }
    }, [view, selectedDate])

    // Render the day view
    const renderDayView = () => {
        const events = getEventsForDay(selectedDate)
        const eventLayouts = calculateEventLayout(events)

        // Calculate if today and current time position
        const isToday = dayjs(selectedDate).isSame(dayjs(), 'day')
        let nowTop = null
        if (isToday) {
            const now = dayjs()
            nowTop = now.hour() * 60 + now.minute()
        }

        return (
            <div className="h-full overflow-y-auto" ref={dayScrollRef}>
                <div className="relative grid grid-cols-[80px_1fr] grid-rows-[auto_1fr]">
                    {/* Day header */}
                    <div className="sticky top-0 z-50 bg-background border-b col-span-2">
                        <div className="grid grid-cols-1 py-2">
                            <div className="text-center">
                                <div className="text-sm font-medium">
                                    {dayjs(selectedDate).format('dddd')}
                                </div>
                                <div className={cn(
                                    "flex items-center justify-center h-8 w-8 mx-auto rounded-full text-sm",
                                    dayjs(selectedDate).isSame(dayjs(), 'day') && "bg-primary text-primary-foreground"
                                )}>
                                    {dayjs(selectedDate).format('D')}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Time slots */}
                    <div className="relative min-h-[1400px] border-r">
                        {timeSlots.map((hour) => (
                            <div
                                key={hour}
                                className="absolute w-full border-t border-gray-200 dark:border-gray-800 flex items-center justify-end pr-2"
                                style={{ top: `${(hour) * 60}px`, height: '60px' }}
                            >
                                <div className="text-xs text-gray-500 font-medium">
                                    {hour === 0 ? '12 AM' : hour === 12 ? '12 PM' : hour < 12 ? `${hour} AM` : `${hour - 12} PM`}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Events container */}
                    <div className="relative min-h-[1200px] px-2">
                        {/* Horizontal grid lines */}
                        {timeSlots.map((hour) => (
                            <div
                                key={hour}
                                className="absolute w-full border-t border-gray-200 dark:border-gray-800 left-0"
                                style={{ top: `${(hour) * 60}px` }}
                            />
                        ))}

                        {/* Current time red line (moved here, above events) */}
                        {isToday && nowTop !== null && (
                            <div
                                className="absolute left-0 w-full z-40 pointer-events-none"
                                style={{ top: `${nowTop}px` }}
                            >
                                <div className="flex items-center">
                                    <div className="w-2 h-2 bg-pink-600 rounded-full shadow" />
                                    <div className="h-0.5 bg-pink-600 flex-1 ml-1" style={{ minWidth: 0 }} />
                                </div>
                            </div>
                        )}

                        {/* Events */}
                        {eventLayouts.map((event) => {
                            const startHour = dayjs(event.startTime).hour()
                            const startMinute = dayjs(event.startTime).minute()
                            const endHour = dayjs(event.endTime).hour()
                            const endMinute = dayjs(event.endTime).minute()

                            const topPosition = (startHour * 60) + startMinute
                            const duration = ((endHour * 60) + endMinute) - ((startHour * 60) + startMinute)

                            return (
                                <SessionDetailsPopover
                                    key={event.id}
                                    event={event}
                                    onEditEvent={onEditEvent}
                                    onDeleteEvent={handleConfirmDelete}
                                >

                                    <div
                                        className={cn(
                                            "absolute rounded-md p-2 overflow-hidden shadow-sm border-l-4 cursor-pointer z-10",
                                            "bg-green-50 border-green-500 dark:bg-green-900/20 hover:shadow-md transition-shadow"
                                        )}
                                        style={{
                                            top: `${topPosition}px`,
                                            height: `${Math.max(duration, 30)}px`, // Minimum height of 30px
                                            left: `${event.leftPercent}%`,
                                            width: `${event.widthPercent - 0.8}%`, // -1% for small gap between events
                                            minWidth: event.totalColumns > 1 ? '80px' : 'auto'
                                        }}
                                    >
                                        <div className="font-medium text-sm truncate" title={event?.topic}>
                                            {event?.topic ?? ''}
                                        </div>

                                        <div className="text-xs opacity-70">
                                            {dayjs(event.startTime).format('h:mm A')}
                                            {event.totalColumns <= 2 && ` - ${dayjs(event.endTime).format('h:mm A')}`}
                                        </div>
                                    </div>
                                </SessionDetailsPopover>
                            )
                        })}
                    </div>
                </div>
            </div>
        )
    }

    // Render the week view
    const renderWeekView = () => {
        // Get the start and end of the week
        const weekStart = dayjs(selectedDate).startOf('week') // Start on Sunday
        const weekEnd = dayjs(selectedDate).endOf('week')

        // Get all days in the week
        const daysInWeek = []
        let current = weekStart
        while (current.isSameOrBefore(weekEnd, 'day')) {
            daysInWeek.push(current.toDate())
            current = current.add(1, 'day')
        }

        // Get events for each day with layout calculations
        const weekData = daysInWeek.map(day => ({
            date: day,
            events: calculateEventLayout(getEventsForDay(day))
        }))

        // Current time indicator for week view
        const todayIndex = daysInWeek.findIndex(day => dayjs(day).isSame(dayjs(), 'day'))
        let nowTop = null
        if (todayIndex !== -1) {
            const now = dayjs()
            nowTop = now.hour() * 60 + now.minute()
        }

        return (
            <div className="h-full overflow-y-auto" ref={weekScrollRef}>
                <div className="grid grid-cols-[80px_1fr] h-full">
                    {/* Empty cell in top-left corner */}
                    <div className="sticky top-0 z-20 bg-background border-b border-r"></div>

                    {/* Week day headers */}
                    <div className="grid grid-cols-7 border-b sticky top-0 bg-background z-30">
                        {weekData.map(({ date }) => {
                            const isCurrentDay = dayjs(date).isSame(dayjs(), 'day')
                            const isSelectedDay = dayjs(date).isSame(dayjs(selectedDate), 'day')

                            return (
                                <div
                                    key={date.toISOString()}
                                    className={cn(
                                        "text-center py-2 border-r last:border-r-0",
                                        isSelectedDay && "bg-primary/5"
                                    )}
                                    onClick={() => window.dispatchEvent(new CustomEvent('select-date', { detail: date }))}
                                >
                                    <div className="text-xs text-muted-foreground">
                                        {dayjs(date).format('ddd')}
                                    </div>
                                    <div className={cn(
                                        "flex items-center justify-center h-8 w-8 mx-auto text-sm",
                                        isCurrentDay && "bg-primary text-primary-foreground rounded-full"
                                    )}>
                                        {dayjs(date).format('D')}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Time slots on the left */}
                    <div className="relative min-h-[1430px] border-r">
                        {timeSlots.map((hour) => (
                            <div
                                key={hour}
                                className="absolute w-full border-t border-gray-200 dark:border-gray-800 flex items-center justify-end pr-2"
                                style={{ top: `${(hour) * 60}px`, height: '60px' }}
                            >
                                <div className="text-xs text-gray-500 font-medium">
                                    {hour === 0 ? '12 AM' : hour === 12 ? '12 PM' : hour < 12 ? `${hour} AM` : `${hour - 12} PM`}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Week grid with events */}
                    <div className="grid grid-cols-7 relative min-h-[700px]">
                        {/* Horizontal grid lines */}
                        {timeSlots.map((hour) => (
                            <div
                                key={hour}
                                className="border-t border-gray-200 dark:border-gray-800 absolute w-full"
                                style={{ top: `${(hour) * 60}px` }}
                            />
                        ))}

                        {/* Current time red line for today */}
                        {todayIndex !== -1 && nowTop !== null && (
                            <div
                                className="absolute z-50 pointer-events-none"
                                style={{
                                    top: `${nowTop}px`,
                                    left: `calc(${(100 / 7) * todayIndex}% )`,
                                    width: `calc(100% / 7)`
                                }}
                            >
                                <div className="flex items-center">
                                    <div className="w-2 h-2 bg-pink-600 rounded-full shadow" />
                                    <div className="h-0.5 bg-pink-600 flex-1 ml-1" style={{ minWidth: 0 }} />
                                </div>
                            </div>
                        )}

                        {/* Events for each day */}
                        {weekData.map(({ date, events }, dayIndex) => {
                            const isSelectedDay = dayjs(date).isSame(dayjs(selectedDate), 'day')

                            return (
                                <div
                                    key={date.toISOString()}
                                    className={cn(
                                        "border-r last:border-r-0 relative px-1",
                                        isSelectedDay && "bg-primary/5"
                                    )}
                                    style={{ gridColumn: dayIndex + 1 }}
                                >
                                    {events.map((event) => {
                                        // Calculate position and height based on event time
                                        const startHour = dayjs(event?.startTime).hour() + dayjs(event?.startTime).minute() / 60
                                        const endHour = dayjs(event?.endTime).hour() + dayjs(event?.endTime).minute() / 60
                                        const top = (startHour) * 60 // 12 is the start hour (12 AM)
                                        const height = Math.max((endHour - startHour) * 60, 20) // Minimum height

                                        return (
                                            <SessionDetailsPopover
                                                key={event.id}
                                                event={event}
                                                onEditEvent={onEditEvent}
                                                onDeleteEvent={handleConfirmDelete}
                                            >
                                                <div
                                                    className={cn(
                                                        "absolute rounded-md p-1 text-xs overflow-hidden border-l-2 cursor-pointer z-10",
                                                        "bg-green-50 border-green-500 dark:bg-green-900/20 hover:shadow-sm transition-shadow"
                                                    )}
                                                    style={{
                                                        top: `${top}px`,
                                                        height: `${height}px`,
                                                        left: `${event.leftPercent}%`,
                                                        width: `${event.widthPercent - 2}%`, // -2% for gap
                                                        minWidth: event.totalColumns > 1 ? '40px' : 'auto'
                                                    }}
                                                >
                                                    <div className="font-medium truncate" title={event?.topic}>
                                                        {event?.topic}
                                                    </div>
                                                    <div className="text-xs opacity-80 truncate">
                                                        {dayjs(event.startTime).format('h:mm A')}
                                                    </div>
                                                </div>
                                            </SessionDetailsPopover>
                                        )
                                    })}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        )
    }

    // Render the month view
    const renderMonthView = () => {
        // Generate calendar data for month view
        const generateCalendarDays = () => {
            const firstDayOfMonth = dayjs(selectedDate).startOf('month')
            const lastDayOfMonth = dayjs(selectedDate).endOf('month')

            // Get days from previous month to fill the first week
            const startDate = firstDayOfMonth.startOf('week') // Sunday by default
            // Get days from next month to fill the last week
            const endDate = lastDayOfMonth.endOf('week')

            // Get all days to display on the calendar
            const allDays = []
            let current = startDate
            while (current.isSameOrBefore(endDate, 'day')) {
                allDays.push(current.toDate())
                current = current.add(1, 'day')
            }

            // Group days into weeks
            const weeks = []
            let week = []

            for (const day of allDays) {
                week.push(day)
                if (week.length === 7) {
                    weeks.push(week)
                    week = []
                }
            }

            return weeks
        }

        const weeks = generateCalendarDays()
        const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

        return (
            <div className="h-full overflow-y-auto p-4">
                {/* Month header */}
                <div className="flex items-center justify-between mb-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handlePrevious}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="text-lg font-medium">
                        {dayjs(selectedDate).format('MMMM YYYY')}
                    </h2>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleNext}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-gray-800 rounded-lg overflow-hidden">
                    {/* Day headers */}
                    {weekDays.map((day) => (
                        <div key={day} className="bg-white dark:bg-gray-950 text-center py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                            {day}
                        </div>
                    ))}

                    {/* Calendar days */}
                    {weeks.map((week, weekIndex) => (
                        <React.Fragment key={weekIndex}>
                            {week.map((day) => {
                                const isCurrentMonth = dayjs(day).month() === dayjs(selectedDate).month()
                                const isCurrentDay = dayjs(day).isSame(dayjs(), 'day')
                                const isSelected = dayjs(day).isSame(dayjs(selectedDate), 'day')
                                const dayEvents = getEventsForDay(day)

                                return (
                                    <div
                                        key={day.toISOString()}
                                        className={cn(
                                            "bg-white dark:bg-gray-950 min-h-[100px] p-1 relative",
                                            !isCurrentMonth && "text-gray-400 dark:text-gray-600",
                                            isSelected && "bg-primary/5"
                                        )}
                                        onClick={() => window.dispatchEvent(new CustomEvent('select-date', { detail: day }))}
                                    >
                                        <div className="text-right">
                                            <span className={cn(
                                                "inline-flex items-center justify-center h-7 w-7 text-sm",
                                                isCurrentDay && "bg-primary text-primary-foreground rounded-full"
                                            )}>
                                                {dayjs(day).format('D')}
                                            </span>
                                        </div>

                                        <div className="mt-1 space-y-1">
                                            {dayEvents.slice(0, isSelected ? dayEvents.length : 2).map((event) => (

                                                <SessionDetailsPopover
                                                    key={event.id}
                                                    event={event}
                                                    onEditEvent={onEditEvent}
                                                    onDeleteEvent={handleConfirmDelete}
                                                >
                                                    <div
                                                        key={event.id}
                                                        className={cn(
                                                            "text-xs p-1 rounded truncate border-l-2 cursor-pointer",
                                                            "bg-green-50 border-green-500 dark:bg-green-900/20",

                                                        )}
                                                    >
                                                        {dayjs(event.startTime).format('h:mm A')} - {event?.topic}
                                                    </div>
                                                </SessionDetailsPopover>
                                            ))}

                                            {dayEvents.length > 2 && !isSelected && (
                                                <div className="text-xs text-center text-muted-foreground">
                                                    +{dayEvents.length - 2} more
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </React.Fragment>
                    ))}
                </div>

                {/* Events for selected date (for mobile) */}
                <div className="mt-4 md:hidden">
                    <h3 className="text-lg font-medium mb-2">
                        Events for {dayjs(selectedDate).format('MMMM D, YYYY')}
                    </h3>

                    {getEventsForDay(selectedDate).length === 0 ? (
                        <div className="text-center py-4 text-muted-foreground">
                            No events scheduled for this day
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {getEventsForDay(selectedDate).map((event) => (
                                <Card key={event.id}>
                                    <CardContent className="p-3">
                                        <div className="flex gap-2">
                                            <div className={cn(
                                                "w-1 self-stretch rounded-full",
                                                "bg-green-500",

                                            )} />
                                            <div>
                                                <h4 className="font-medium">{event.topic}</h4>
                                                <p className="text-sm text-muted-foreground">{event.description}</p>
                                                <div className="text-xs mt-1 text-muted-foreground">
                                                    {dayjs(event.startTime).format('h:mm A')} - {dayjs(event.endTime).format('h:mm A')}
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // Listen for date selection events
    React.useEffect(() => {
        const handleDateSelect = (e: CustomEvent) => {
            if (e.detail) {
                window.dispatchEvent(new CustomEvent('update-selected-date', { detail: e.detail }))
            }
        }

        window.addEventListener('select-date', handleDateSelect as EventListener)

        return () => {
            window.removeEventListener('select-date', handleDateSelect as EventListener)
        }
    }, [])

    // Render the appropriate view
    return (
        <div className="h-full">
            {view === 'day' && renderDayView()}
            {view === 'week' && renderWeekView()}
            {view === 'month' && renderMonthView()}
        </div>
    )
}

