import { useState } from "react"
import dayjs from "dayjs";
import { Calendar, Clock, Loader2 } from "lucide-react"

// Use only @ui primitives for all UI elements
import { Button } from "@/componentsv2/ui/button"
import { Input } from "@/componentsv2/ui/input"
import { Label } from "@/componentsv2/ui/label"
import { Switch } from "@/componentsv2/ui/switch"
import { Card, CardContent } from "@/componentsv2/ui/card"
import { Separator } from "@/componentsv2/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/componentsv2/ui/radio-group"
import { CollapsibleSection } from "@/componentsv2/atoms/CollapsibleSection"

import { AudioSettings } from "@/componentsv2/atoms/AudioSettings"
import { CameraPreview } from "../../components/Settings/CameraPreview"
import { ScheduleOccurrence } from "../../components/DateTimePicker"
import { DateTimeWithTimezone } from "../../components/DateTimePicker/DateTimeWithTimezone"
import { StreamQualitySelector, StreamQuality } from "@/componentsv2/atoms/StreamQualitySelector"

import { Participant } from "src/components/ParticipantSection";
import { useScheduleClass } from "src/hooks/useScheduleClass";
import { Textarea } from "@/componentsv2/ui/textarea";

export type StreamType = "presentation" | "interactive" | "workshop"

interface QuickStartFormProps {
    participants?: Participant[]
}

export function QuickStartForm({ participants }: QuickStartFormProps) {
    const [allowChat, setAllowChat] = useState(true)
    const [quality, setQuality] = useState<StreamQuality>("auto")
    const [allowViewerVideo, setAllowViewerVideo] = useState(false)
    const [startType, setStartType] = useState<"now" | "schedule">("now")
    const [streamType, setStreamType] = useState<StreamType>("presentation")

    const {
        meetingData,
        recordStream,
        isStageBroadcast,
        recurrenceErrors,
        isSubmitting,
        startTimeErrorMessage,
        focusMode,
        setFocusMode,
        setMeetingData,
        toggleDayOfWeek,
        handleSubmit,
        setRecordStream,
        setIsStageBroadcast
    } = useScheduleClass({
        startType,
        participants: participants,
    })

    const handleInputChange = (e: { target: { name: any; value: any; }; }) => {
        const { name, value } = e.target;

        setMeetingData((prevData) => ({
            ...prevData,
            [name]: name === "date" ? dayjs(value).format("YYYY-MM-DD") : value,
        }));
    };

    return (
        <form onSubmit={handleSubmit}>
            <Card className="bg-gradient-to-b from-white to-orange-200/20 dark:bg-gradient-to-b dark:from-zinc-950 dark:to-zinc-800 rounded-[1.25rem] border border-gray-200 bg-white dark:bg-gray-950 shadow-[1px_4px_1px_1px_#000] dark:shadow-[1px_8px_1px_1px_rgba(0,0,0,0.8)] dark:border-gray-800 overflow-hidden">
                <CardContent className="p-4 sm:p-8 pt-4">
                    <div className="grid gap-4 sm:gap-8 lg:grid-cols-[1fr_400px]">
                        {/* Left Column - Main Settings */}
                        <div className="space-y-4 sm:space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="title" className="text-base font-semibold">Stream Title</Label>
                                    <Input
                                        required
                                        id="title"
                                        name="title"
                                        value={meetingData.title}
                                        onChange={handleInputChange}
                                        disabled={isSubmitting}
                                        placeholder="Enter stream title"
                                        className="mt-2 h-12 sm:h-10 text-base sm:text-sm"
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="description" className="mb-1">
                                        Description
                                    </Label>
                                    <Textarea
                                        id="description"
                                        name="description"
                                        value={meetingData.description}
                                        onChange={handleInputChange}
                                        placeholder="Enter meeting description..."
                                        className="w-full mt-2"
                                    />
                                </div>
                                {/* Max Active Publishers Count */}
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <div className="flex-1">
                                        <Label htmlFor="maxActivePublishersCount" className="mb-1">
                                            Active Publishers Count
                                        </Label>
                                        <Input
                                            type="number"
                                            id="maxActivePublishersCount"
                                            name="maxActivePublishersCount"
                                            value={8}
                                            disabled
                                            min="1"
                                            max="10"
                                            className="w-full"
                                        />
                                    </div>
                                </div>
                                {/* <div>
                                    <Label className="text-base font-semibold">Stream Type</Label>
                                    <div className="mt-2 overflow-x-auto pb-2 -mx-4 px-4 sm:overflow-x-visible sm:pb-0 sm:mx-0 sm:px-0">
                                        <div className="min-w-[400px] sm:min-w-0">
                                            <StreamTypeTabs value={streamType} onChange={setStreamType} disabled={isSubmitting} />
                                        </div>
                                    </div>
                                </div> */}

                                {/* <div>
                                    <Label className="text-base font-semibold">Stream Quality</Label>
                                    <div className="mt-2 overflow-x-auto pb-2 -mx-4 px-4 sm:overflow-x-visible sm:pb-0 sm:mx-0 sm:px-0">
                                        <div className="min-w-[400px] sm:min-w-0">
                                            <StreamQualitySelector
                                                currentQuality={quality}
                                                onQualityChange={setQuality}
                                            />
                                        </div>
                                    </div>
                                </div> */}
                            </div>

                            <CollapsibleSection
                                title="Stream Settings"
                                description="Configure recording, chat, and viewer permissions"
                                defaultOpen={false}
                            >
                                <div className="grid gap-6 sm:gap-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                                        <div className="space-y-0.5">
                                            <Label htmlFor="record" className="text-base sm:text-sm">Record Stream</Label>
                                            <p className="text-sm text-muted-foreground">Save this session for later viewing</p>
                                        </div>
                                        <Switch
                                            id="record"
                                            checked={recordStream}
                                            onCheckedChange={setRecordStream}
                                            disabled={isSubmitting}
                                        />
                                    </div>
                                    {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                                        <div className="space-y-0.5">
                                            <Label htmlFor="chat" className="text-base sm:text-sm">Allow Chat</Label>
                                            <p className="text-sm text-muted-foreground">Enable viewer chat during stream</p>
                                        </div>
                                        <Switch
                                            id="chat"
                                            checked={allowChat}
                                            onCheckedChange={setAllowChat}
                                            disabled={isSubmitting || focusMode}
                                        />
                                    </div>
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                                        <div className="space-y-0.5">
                                            <Label htmlFor="viewerVideo" className="text-base sm:text-sm">Allow Viewer Video</Label>
                                            <p className="text-sm text-muted-foreground">Let viewers share their video</p>
                                        </div>
                                        <Switch
                                            id="viewerVideo"
                                            checked={allowViewerVideo}
                                            onCheckedChange={setAllowViewerVideo}
                                            disabled={isSubmitting || focusMode}
                                        />
                                    </div> */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                                        <div className="space-y-0.5">
                                            <Label htmlFor="broadcast" className="text-base sm:text-sm">Allow Broadcast</Label>
                                            <p className="text-sm text-muted-foreground">Broadcast your live class</p>
                                        </div>
                                        <Switch
                                            id="broadcast"
                                            checked={isStageBroadcast}
                                            onCheckedChange={setIsStageBroadcast}
                                            disabled={isSubmitting || focusMode}
                                        />
                                    </div>
                                    <Separator className="my-2 sm:my-1" />
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <Label htmlFor="focusMode" className="text-base sm:text-sm">Focus Mode</Label>
                                                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-primary/10 text-primary">Host Only</span>
                                            </div>
                                            <p className="text-sm text-muted-foreground">Disable all participant controls and focus on host</p>
                                        </div>
                                        <Switch
                                            id="focusMode"
                                            checked={focusMode}
                                            onCheckedChange={(checked: boolean) => {
                                                setFocusMode(checked);
                                                if (checked) {
                                                    setAllowChat(false);
                                                    setAllowViewerVideo(false);
                                                    setIsStageBroadcast(false);
                                                }
                                            }}
                                            disabled={isSubmitting}
                                        />
                                    </div>
                                </div>
                            </CollapsibleSection>

                            <div className="space-y-4">
                                <div>
                                    <Label className="text-base font-semibold">Start Options</Label>
                                    <RadioGroup
                                        value={startType}
                                        onValueChange={(value: string) => setStartType(value as "now" | "schedule")}
                                        className="mt-4 sm:mt-2 space-y-4 sm:space-y-2"
                                    >
                                        <div className="flex items-center space-x-3 sm:space-x-2">
                                            <RadioGroupItem value="now" id="now" className="h-5 w-5 sm:h-4 sm:w-4" />
                                            <Label htmlFor="now" className="text-base sm:text-sm">Start Immediately</Label>
                                        </div>
                                        <div className="flex items-center space-x-3 sm:space-x-2">
                                            <RadioGroupItem value="schedule" id="schedule" className="h-5 w-5 sm:h-4 sm:w-4" />
                                            <Label htmlFor="schedule" className="text-base sm:text-sm">Schedule for Later</Label>
                                        </div>
                                    </RadioGroup>
                                </div>

                                {startType === "schedule" && (
                                    <div className="space-y-4 rounded-lg border p-4">
                                        <DateTimeWithTimezone
                                            disabled={isSubmitting}
                                            meetingData={meetingData}
                                            startTimeErrorMessage={startTimeErrorMessage}
                                            handleInputChange={handleInputChange}
                                        />

                                        <ScheduleOccurrence
                                            disabled={isSubmitting}
                                            meetingData={meetingData}
                                            recurrenceErrors={recurrenceErrors}
                                            handleInputChange={handleInputChange}
                                            toggleDayOfWeek={toggleDayOfWeek}
                                        />
                                    </div>
                                )}

                                <Button
                                    type="submit"
                                    size="lg"
                                    className="w-full h-14 sm:h-11 text-lg sm:text-base"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-5 w-5 sm:h-4 sm:w-4 mr-2 animate-spin" />
                                            {startType === "now" ? "Starting Stream..." : "Scheduling Stream..."}
                                        </>
                                    ) : (
                                        <>
                                            {startType === "now" ? (
                                                <Clock className="h-5 w-5 sm:h-4 sm:w-4 mr-2" />
                                            ) : (
                                                <Calendar className="h-5 w-5 sm:h-4 sm:w-4 mr-2" />
                                            )}
                                            {startType === "now" ? "Start Now" : "Schedule Stream"}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>

                        {/* Right Column - Camera Preview */}
                        <div className="space-y-4 sm:space-y-6">
                            <div>
                                <Label className="text-base font-semibold">Camera Preview</Label>
                                <div className="mt-2 aspect-video">
                                    <CameraPreview />
                                </div>
                            </div>
                            <div>
                                <AudioSettings />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </form>
    )
}
