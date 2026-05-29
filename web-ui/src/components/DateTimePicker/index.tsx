import { Label } from "@/componentsv2/ui/label"
import { Switch } from "@/componentsv2/ui/switch"
import { Input } from "@/componentsv2/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/componentsv2/ui/select"

import ErrorMessage from "../Input/InputErrorMessage"

export type OccurrenceType = "once" | "DAILY" | "WEEKLY" | "MONTHLY"
export type WeekDay = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday"

interface ScheduleOccurrenceProps {
    disabled?: boolean
    meetingData: any
    recurrenceErrors: any
    handleInputChange: (data: any) => void
    toggleDayOfWeek: (data: any) => void
}

export function ScheduleOccurrence({ disabled = false, meetingData, recurrenceErrors, handleInputChange, toggleDayOfWeek }: ScheduleOccurrenceProps) {

    const weekDays: string[] = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ]

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label>Repeat</Label>
                <Select
                    value={meetingData.recurrencePattern}
                    onValueChange={(type: OccurrenceType) => {
                        handleInputChange({ target: { name: "recurring", value: type === "once" ? false : true } })
                        handleInputChange({ target: { name: "recurrencePattern", value: type } })
                        if (type === "MONTHLY")
                            handleInputChange({ target: { name: "monthlyBy", value: "DAY_OF_MONTH" } })
                    }}
                    disabled={disabled}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select occurrence" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="once">Once</SelectItem>
                        <SelectItem value="DAILY">Daily</SelectItem>
                        <SelectItem value="WEEKLY">Weekly</SelectItem>
                        <SelectItem value="MONTHLY">Monthly</SelectItem>
                    </SelectContent>
                </Select>
                {recurrenceErrors.recurrencePattern && (
                    <span className="text-sm text-red-500 mt-1">
                        <ErrorMessage error={recurrenceErrors.recurrencePattern} />
                    </span>)}
            </div>

            {meetingData.recurrencePattern === "WEEKLY" && (
                <div className="space-y-2">
                    <Label>Select Days</Label>
                    <div className="grid grid-cols-2 gap-2">
                        {weekDays.map((day, i) => (
                            <div key={day} className="flex items-center space-x-2">
                                <Switch
                                    id={day}
                                    checked={meetingData.daysOfWeek.length ? meetingData.daysOfWeek.includes(i) : false}
                                    onCheckedChange={() => toggleDayOfWeek(i)} disabled={disabled}
                                />
                                <Label htmlFor={day}>{day}</Label>
                            </div>
                        ))}
                    </div>
                    {recurrenceErrors.daysOfWeek && (
                        <span className="text-sm text-red-500 mt-1">
                            <ErrorMessage error={recurrenceErrors.daysOfWeek} />
                        </span>
                    )}
                </div>
            )}
            {meetingData.recurring &&
                <div className="flex-1">
                    <Label htmlFor="recurrenceEndDate" className="mb-1">
                        End Date
                    </Label>
                    <div className="relative w-full">
                        <Input
                            type="date"
                            id="recurrenceEndDate"
                            name="recurrenceEndDate"
                            min={meetingData.date}
                            value={meetingData.recurrenceEndDate || ""}
                            onChange={handleInputChange}
                            className="w-full bg-white"
                        />
                    </div>
                    {recurrenceErrors.recurrenceEnd && (
                        <div className="md:col-span-2">
                            <span className="text-sm text-red-500">
                                <ErrorMessage error={recurrenceErrors.recurrenceEnd} />
                            </span>
                        </div>
                    )}
                </div>}

            {meetingData.recurrencePattern !== "once" && (
                <div className="space-y-2">
                    <Label>Number of occurrences</Label>
                    <Input
                        min={1}
                        max={52}
                        className="w-full bg-white"
                        type="number"
                        id="interval"
                        name="interval"
                        disabled={disabled}
                        value={meetingData.interval || ""}
                        placeholder="Enter number of occurrences"
                        onChange={handleInputChange}
                    />
                </div>
            )}
            {recurrenceErrors.interval && (
                <span className="text-sm text-red-500 mt-1">
                    <ErrorMessage error={recurrenceErrors.interval} />
                </span>
            )}
        </div>
    )
} 