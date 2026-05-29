import { useState, useEffect } from "react"
import dayjs from "dayjs";
import { cn } from "@/lib/utils"
import { CalendarIcon, Clock } from "lucide-react"
import Popover from "../Popover"

import { Input } from "@/componentsv2/ui/input"
import { Label } from "@/componentsv2/ui/label"
import { Button } from "@/componentsv2/ui/button"
import { Calendar } from "@/componentsv2/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/componentsv2/ui/select"

import ErrorMessage from "../Input/InputErrorMessage"
import { generateDurationOptions } from "../../utils/Helpers"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/componentsv2/ui/dropdown-menu";
interface DateTimeWithTimezoneProps {
    selectedTimezone?: string
    disabled?: boolean
    meetingData: any
    handleInputChange: (data: any) => void
    startTimeErrorMessage: string
}

const popularTimezones = [
    "America/New_York",
    "America/Los_Angeles",
    "America/Chicago",
    "Europe/London",
    "Europe/Paris",
    "Asia/Dubai",
    "Asia/Singapore",
    "Asia/Tokyo",
    "Australia/Sydney",
    "Pacific/Auckland"
]

export function DateTimeWithTimezone({
    selectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone,
    disabled = false,
    meetingData,
    startTimeErrorMessage,
    handleInputChange
}: DateTimeWithTimezoneProps) {
    const [timezones, setTimezones] = useState<string[]>([])
    const [showAllTimezones, setShowAllTimezones] = useState(false)
    const [isOpen, setIsOpen] = useState(false)

    useEffect(() => {
        // Get all available timezones and sort them
        const zones = Intl.supportedValuesOf('timeZone')
        const sortedZones = [...zones].sort((a, b) => {
            // Put user's timezone first
            if (a === selectedTimezone) return -1
            if (b === selectedTimezone) return 1
            // Then popular timezones
            const aPopular = popularTimezones.includes(a)
            const bPopular = popularTimezones.includes(b)
            if (aPopular && !bPopular) return -1
            if (!aPopular && bPopular) return 1
            // Then alphabetically
            return a.localeCompare(b)
        })
        setTimezones(sortedZones)
    }, [selectedTimezone])

    useEffect(() => {
        handleEndDate();
    }, [
        meetingData.date,
        meetingData.scheduleStartTime,
        meetingData.sessionDuration,
        meetingData.scheduleEndTime,
    ]);

    const handleDateSelect = (date: Date | null) => {
        const newDate = new Date(date)
        handleInputChange({
            target: {
                name: "date",
                value: newDate,
            }
        })
        handleClose();
    }

    const handleEndDate = () => {
        if (
            meetingData.scheduleStartTime &&
            meetingData.sessionDuration &&
            meetingData.date
        ) {
            const durationMinutes = parseInt(meetingData.sessionDuration, 10);
            // Combine date and start time to create a proper datetime string.
            const startDateTime = dayjs(
                `${meetingData.date}T${meetingData.scheduleStartTime}`
            );
            // Add the sessionDuration minutes to the startDateTime.
            const newEndTime = startDateTime
                .add(durationMinutes, "minute")
                .format("HH:mm");
            // Only update if there's a change to avoid unnecessary re-renders.
            if (newEndTime !== meetingData.scheduleEndTime) {
                handleInputChange({
                    target: {
                        name: "scheduleEndTime",
                        value: newEndTime
                    }
                })
            }
        }
    };

    const handleClose = () => {
        setIsOpen(false);
    };

    return (
        <div className="space-y-4">
            <Label className="text-base font-semibold">Date and Time</Label>

            {/* Date and Time in same row */}
            <div className="flex flex-col sm:flex-row gap-3">
                {/* Date Field - takes more space */}
                <div className="flex-1 space-y-2">
                    <Label htmlFor="date" className="text-sm">Date</Label>
                    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="outline"
                                type="button"
                                className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !meetingData?.date && "text-muted-foreground"
                                )}
                                disabled={disabled}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {meetingData?.date ? dayjs(meetingData?.date).format("MMM D, YYYY") : <span>Pick a date</span>}
                            </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                            className="w-auto p-0"
                            align="start"
                            side="bottom"
                            sideOffset={4}
                        >
                            <div className="p-3">
                                <Calendar
                                    mode="single"
                                    selected={meetingData?.date ? new Date(meetingData?.date) : undefined}
                                    onSelect={(date) => {
                                        if (date) {
                                            handleDateSelect(date)
                                            setIsOpen(false) // Close dropdown after selection
                                        }
                                    }}
                                    disabled={disabled}
                                    initialFocus
                                    fromDate={new Date()}
                                    toDate={dayjs(new Date()).add(365, "day").toDate()}
                                    className="flex justify-center items-center border-0 rounded-lg bg-white"
                                    footer={
                                        <div className="mt-3 flex items-center justify-center text-sm border-t pt-3">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    handleDateSelect(new Date())
                                                    setIsOpen(false)
                                                }}
                                                disabled={disabled}
                                                type="button"
                                            >
                                                Use Today
                                            </Button>
                                        </div>
                                    }
                                />
                            </div>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Time Field - smaller width */}
                <div className="w-full sm:w-40 space-y-2">
                    <Label htmlFor="scheduleStartTime" className="text-sm">Start Time</Label>
                    <div className="relative">
                        <Input
                            required
                            type="time"
                            id="scheduleStartTime"
                            name="scheduleStartTime"
                            value={meetingData?.scheduleStartTime}
                            onChange={handleInputChange}
                            disabled={disabled}
                            className="w-full"
                        />
                    </div>
                </div>
            </div>
            <div className="flex gap-2 mt-1">
                <div className="flex-1">
                    <Label htmlFor="sessionDuration" className="mb-1">
                        Duration
                    </Label>
                    <Select
                        value={meetingData.sessionDuration}
                        onValueChange={(value) =>
                            handleInputChange({
                                target: { name: "sessionDuration", value },
                            })
                        }
                        name="sessionDuration"
                        required
                    >
                        <SelectTrigger id="sessionDuration" className="w-full">
                            <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                        <SelectContent>
                            {generateDurationOptions().map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex-1">
                    <Label htmlFor="scheduleEndTime" className="mb-1">
                        End Time
                    </Label>
                    <div className="relative w-full">
                        <Input
                            type="time"
                            id="scheduleEndTime"
                            name="scheduleEndTime"
                            value={meetingData.scheduleEndTime}
                            onChange={handleInputChange}
                            required
                            disabled
                            className="w-full"
                        />
                    </div>
                </div>
            </div>

            <div className="flex-1">
                <Label htmlFor="sessionDuration" className="mb-1">
                    Timezone
                </Label>
                <Select
                    value={meetingData.timezone}
                    onValueChange={(value) =>
                        handleInputChange({ target: { name: "timezone", value } })
                    }
                    disabled={disabled}
                >
                    <SelectTrigger className="w-full mt-2">
                        <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                        <div className="max-h-[300px] overflow-y-auto">
                            {timezones.slice(0, showAllTimezones ? undefined : popularTimezones.length + 1).map((zone) => (
                                <SelectItem key={zone} value={zone}>
                                    {zone.replace(/_/g, " ")}
                                </SelectItem>
                            ))}
                            {!showAllTimezones && timezones.length > popularTimezones.length + 1 && (
                                <Button
                                    variant="ghost"
                                    className="w-full text-xs"
                                    onClick={() => setShowAllTimezones(true)}
                                >
                                    Show all timezones
                                </Button>
                            )}
                        </div>
                    </SelectContent>
                </Select></div>


            {meetingData?.date && (
                <div className="text-sm text-muted-foreground">
                    Stream will start at {new Date(meetingData?.date).toDateString()}, {meetingData?.scheduleStartTime}
                </div>
            )}
        </div>
    )
}