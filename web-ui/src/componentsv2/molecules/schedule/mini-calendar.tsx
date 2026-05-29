import { useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import dayjs from 'dayjs'
import weekday from 'dayjs/plugin/weekday'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import weekOfYear from 'dayjs/plugin/weekOfYear'

dayjs.extend(weekday)
dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(weekOfYear)

interface MiniCalendarProps {
    currentDate: Date
    selectedDate: Date
    displayMonth: dayjs.Dayjs
    onDateSelect: (date: Date) => void
    // onMonthChange: (date: Date) => void
    setDisplayMonth: (date: dayjs.Dayjs) => void
    handlePrevMonth: () => void
    handleNextMonth: () => void
}

/**
 * Mini calendar component for the left sidebar
 * Shows a small month view calendar for date selection
 */
export function MiniCalendar({
    currentDate,
    selectedDate,
    displayMonth,
    onDateSelect,
    // onMonthChange,
    setDisplayMonth,
    handlePrevMonth,
    handleNextMonth,
}: MiniCalendarProps) {
    // State for the month being displayed in the mini calendar

    // Update the display month when the current date changes
    useEffect(() => {
        setDisplayMonth(dayjs(currentDate).startOf('month'))
    }, [currentDate])

    // Generate the days to display in the calendar
    const getDaysToDisplay = () => {
        const monthStart = displayMonth.startOf('month')
        const monthEnd = displayMonth.endOf('month')
        const calendarStart = monthStart.startOf('week')
        const calendarEnd = monthEnd.endOf('week')

        const days = []
        let day = calendarStart
        while (day.isSameOrBefore(calendarEnd)) {
            days.push(day)
            day = day.add(1, 'day')
        }
        return days
    }

    // Get the days of the week
    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

    // Get the days to display
    const daysToDisplay = getDaysToDisplay()

    return (
        <div className="mini-calendar">
            {/* Calendar header with month/year and navigation */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium">
                    {displayMonth.format('MMMM YYYY')}
                </h3>
                <div className="flex items-center">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={handlePrevMonth}
                    >
                        <ChevronLeft className="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={handleNextMonth}
                    >
                        <ChevronRight className="h-3 w-3" />
                    </Button>
                </div>
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1 text-center">
                {/* Week day headers */}
                {weekDays.map((day) => (
                    <div key={day} className="text-xs text-muted-foreground font-medium py-1">
                        {day}
                    </div>
                ))}

                {/* Calendar days */}
                {daysToDisplay.map((day, index) => {
                    const isCurrentMonth = day.isSame(displayMonth, 'month')
                    const isSelected = day.isSame(dayjs(selectedDate), 'day')
                    const isToday = day.isSame(dayjs(), 'day')

                    return (
                        <button
                            key={index}
                            className={cn(
                                "text-xs rounded-full w-7 h-7 flex items-center justify-center",
                                !isCurrentMonth && "text-muted-foreground opacity-50",
                                isSelected && "bg-primary text-primary-foreground",
                                isToday && !isSelected && "border border-primary text-primary",
                                !isSelected && "hover:bg-muted"
                            )}
                            onClick={() => onDateSelect(day.toDate())}
                        >
                            {day.format('D')}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}