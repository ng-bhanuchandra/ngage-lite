import { useState, useEffect, useMemo, useCallback, useContext } from 'react'
import dayjs from "dayjs";
import { Plus, ChevronLeft, ChevronRight, Calendar, Clock, List, Menu, Filter, Loader2 } from 'lucide-react'

import { Input } from "@/componentsv2/ui/input"
import { Label } from "@/componentsv2/ui/label"
import { Button } from '@/componentsv2/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/componentsv2/ui/tabs'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/componentsv2/ui/sheet'
import { Dialog, DialogContent, DialogTitle } from '@/componentsv2/ui/dialog'

import { useToast } from '@/components/ui/use-toast'
import { CalendarView } from '../../components/CalendarView'
import { UpcomingSidebar } from '../../components/UpcomingSidebar'
import { MiniCalendar } from '@/componentsv2/molecules/schedule/mini-calendar'
import { deleteScheduledMeeting, getScheduledMeetingsByHost, getScheduledMeetingsByParticipant } from 'src/api/scheduledMeetings'
import { ScheduleOccurrence } from 'src/components/DateTimePicker';
import { useScheduleClass } from 'src/hooks/useScheduleClass';
import { DateTimeWithTimezone } from 'src/components/DateTimePicker/DateTimeWithTimezone';
import { BottomNav } from '@/componentsv2/molecules/navigation/bottom-nav';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogHeader, AlertDialogFooter } from '@/componentsv2/ui/alert-dialog';
import { Textarea } from '@/componentsv2/ui/textarea';
import { FEATURES, hasAccess } from 'src/constants';
import { UserSettingsContext } from 'src/providers/UserSettingsContext';
import useDeviceType from 'src/hooks/useDeviceType';

// View types for the calendar
export type UpcomingType = 'day' | 'week' | 'month'

export interface SessionType {
    id: string
    topic: string
    description: string
    startTime: Date
    endTime: Date
    sessionDuration: string
    isHost: boolean
}

/**
 * Main layout component for the schedule feature
 * Implements a 3-column layout with mini calendar, main calendar view, and sidebar
 */
export function Upcoming() {
    const { toast } = useToast();
    const { isMobile } = useDeviceType()
    const { role } = useContext(UserSettingsContext);

    const [view, setView] = useState<UpcomingType>(isMobile ? 'day' : 'week');
    const [upcomingSchedules, setUpcomingSchedules] = useState([]);
    const [loadingSchedules, setLoadingSchedules] = useState(false);
    const [currentDate, setCurrentDate] = useState<Date>(new Date())
    const [selectedDate, setSelectedDate] = useState<Date>(new Date())
    const [displayMonth, setDisplayMonth] = useState(dayjs(currentDate).startOf('month'))
    const [isNewEventDialogOpen, setIsNewEventDialogOpen] = useState(false)
    const [participants, setParticipants] = useState("");
    const [selectedSession, setSelectedSession] = useState(null);
    const [loading, setLoading] = useState(false)

    const {
        meetingData,
        isEditing,
        recurrenceErrors,
        isSubmitting,
        setMeetingData,
        toggleDayOfWeek,
        startTimeErrorMessage,
        handleSubmit,
        resetMeetingData,
        setIsEditing,
        setIsSubmitting
    } = useScheduleClass({
        startType: "schedule",
        participants: participants.trim().length ? participants.split(',').map(email => ({ email, role: "participant" })) : [],
        isRedirect: false
    })

    const canScheduleClass = hasAccess(role, "features", FEATURES.CREATE_SCHEDULE);
    // Listen for date selection events from the calendar
    useEffect(() => {
        const handleDateSelect = (e: CustomEvent) => {
            if (e.detail) {
                setSelectedDate(e.detail)
            }
        }

        window.addEventListener('update-selected-date', handleDateSelect as EventListener)

        return () => {
            window.removeEventListener('update-selected-date', handleDateSelect as EventListener)
        }
    }, [])

    // Handler for navigating to previous period
    const handlePrevious = () => {
        const newDate = new Date(selectedDate)

        if (view === 'day') {
            newDate.setDate(newDate.getDate() - 1)
        } else if (view === 'week') {
            newDate.setDate(newDate.getDate() - 7)
        } else {
            newDate.setMonth(newDate.getMonth() - 1)
        }
        if (newDate.getMonth() !== selectedDate.getMonth()) {
            const newMonth = displayMonth.subtract(1, 'month')
            setDisplayMonth(newMonth)
        }
        setSelectedDate(newDate)
    }

    // Handler for navigating to next period
    const handleNext = () => {
        const newDate = new Date(selectedDate)

        if (view === 'day') {
            newDate.setDate(newDate.getDate() + 1)
        } else if (view === 'week') {
            newDate.setDate(newDate.getDate() + 7)
        } else {
            newDate.setMonth(newDate.getMonth() + 1)
        }
        if (newDate.getMonth() !== selectedDate.getMonth()) {
            const newMonth = displayMonth.add(1, 'month')
            setDisplayMonth(newMonth)
        }
        setSelectedDate(newDate)
    }

    // Handler for navigating to the previous month
    const handlePrevMonth = () => {
        const newMonth = displayMonth.subtract(1, 'month')
        setDisplayMonth(newMonth)
        setSelectedDate(newMonth.toDate())
    }

    // Handler for navigating to the next month
    const handleNextMonth = () => {
        const newMonth = displayMonth.add(1, 'month')
        setDisplayMonth(newMonth)
        setSelectedDate(newMonth.toDate())
    }

    // Handler for navigating to today
    const handleToday = () => {
        setCurrentDate(new Date())
        setSelectedDate(new Date())
    }

    // Format the current period for display
    const formatPeriod = useMemo(() => {
        if (view === 'day') {
            return dayjs(selectedDate).format('MMMM D, YYYY')
        } else if (view === 'week') {
            // For week view, we show the month and year
            return dayjs(selectedDate).format('MMMM D, YYYY')
        } else {
            // For month view, we show the month and year
            return dayjs(selectedDate).format('MMMM YYYY')
        }
    }, [selectedDate, view])

    const fetchUpcomingSchedules = useCallback(async () => {
        setLoadingSchedules(true);
        try {
            const [hostedResponse, participatingResponse] = await Promise.all([
                getScheduledMeetingsByHost(),
                getScheduledMeetingsByParticipant()
            ]);

            const hostedMeetings = hostedResponse.result;
            const participatingMeetings = participatingResponse.result;

            let allMeetings = [];
            if (hostedMeetings?.length) {
                allMeetings = [...allMeetings, ...hostedMeetings.map(meeting => ({
                    ...meeting,
                    isHost: true,
                }))];
            }

            if (participatingMeetings?.length) {
                allMeetings = [...allMeetings, ...participatingMeetings.map(meeting => ({
                    ...meeting,
                    isHost: false,
                }))];
            }

            const sortedSessions = [...allMeetings]
                .sort((a, b) => {
                    const aTime = dayjs(a.startTime);
                    const bTime = dayjs(b.startTime);
                    return aTime.diff(bTime);
                });
            setUpcomingSchedules(sortedSessions);
        } catch (error) {
            console.error("Failed to fetch upcoming schedules:", error);
            toast({
                title: "Error",
                description: "Failed to fetch upcoming sessions",
                variant: "destructive",
            });
        } finally {
            setLoadingSchedules(false);
        }
    }, []);

    const handleInputChange = (e: { target: { name: any; value: any; }; }) => {
        const { name, value } = e.target;

        setMeetingData((prevData) => ({
            ...prevData,
            [name]: name === "date" ? dayjs(value).format("YYYY-MM-DD") : value,
        }));
    };

    const handleConfirmDelete = (session: any) => {
        setSelectedSession(session);
    };

    const handleEdit = (session: any) => {
        setIsNewEventDialogOpen(true);
        setIsEditing(session)
    }

    const handleDeleteSession = async () => {
        setLoading(true)
        try {
            await deleteScheduledMeeting(selectedSession);
            toast({
                title: "Session cancelled",
                description: "The session has been successfully cancelled.",
                variant: "default",
            });
            await fetchUpcomingSchedules()
            setSelectedSession(null);
        } catch (error) {
            toast({
                title: "Failed to cancel session",
                description: "There was an error cancelling the session. Please try again.",
                variant: "destructive",
            });
        }
        finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUpcomingSchedules();
    }, [fetchUpcomingSchedules]);

    useEffect(() => {
        if (meetingData?.participants?.length)
            setParticipants(meetingData?.participants)
        setView(isMobile ? "day" : "week")
    }, [meetingData?.participants, isMobile])

    return (
        <>
            <BottomNav />
            <div className="min-h-screen bg-background pb-16 md:pb-0">
                <div className="max-w-[1500px] mx-auto h-[calc(100vh-6rem)] rounded-[1.25rem] border border-gray-200 bg-white dark:bg-gray-950 shadow-[1px_4px_1px_1px_#000] dark:shadow-[1px_8px_1px_1px_rgba(0,0,0,0.8)] dark:border-gray-800 overflow-hidden">
                    {/* Top navigation bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b gap-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-semibold">Schedule</h1>
                                {canScheduleClass && (
                                    <Button size="sm" className="gap-1"
                                        onClick={() => setIsNewEventDialogOpen(true)}>
                                        <Plus className="h-4 w-4" />
                                        <span className="hidden sm:inline">New Session</span>
                                    </Button>
                                )}
                            </div>

                            {/* Mobile menu buttons */}
                            <div className="flex items-center gap-2 sm:hidden">
                                <Sheet>
                                    <SheetTrigger asChild>
                                        <Button variant="outline" size="icon">
                                            <Filter className="h-4 w-4" />
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side="left" className="w-[300px] sm:w-[400px]">
                                        <div className="p-5 mt-4">
                                            <MiniCalendar
                                                currentDate={currentDate}
                                                selectedDate={selectedDate}
                                                displayMonth={displayMonth}
                                                onDateSelect={setSelectedDate}
                                                // onMonthChange={setCurrentDate}
                                                setDisplayMonth={setDisplayMonth}
                                                handlePrevMonth={handlePrevMonth}
                                                handleNextMonth={handleNextMonth}
                                            />
                                        </div>
                                    </SheetContent>
                                </Sheet>

                                <Sheet>
                                    <SheetTrigger asChild>
                                        <Button variant="outline" size="icon">
                                            <Menu className="h-4 w-4" />
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                                        <div className="p-5 mt-4">
                                            <UpcomingSidebar
                                                upcomingSchedules={upcomingSchedules.filter(event => dayjs(event.startTime).isAfter(dayjs().startOf('day')))}
                                                loadingSchedules={loadingSchedules}
                                                handleConfirmDelete={handleConfirmDelete}
                                                onEditEvent={handleEdit}
                                            />
                                        </div>
                                    </SheetContent>
                                </Sheet>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2">
                            <div className="flex items-center justify-between w-full sm:w-auto">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleToday}
                                >
                                    Today
                                </Button>

                                <div className="flex items-center">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={handlePrevious}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <span className="text-sm font-medium mx-2 w-32 text-center">
                                        {formatPeriod}
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={handleNext}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            <Tabs
                                value={view}
                                onValueChange={(value) => setView(value as UpcomingType)}
                                className="w-full sm:w-auto"
                            >
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="day" className="flex items-center gap-1">
                                        <Clock className="h-4 w-4" />
                                        <span>Day</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="week" className="flex items-center gap-1">
                                        <List className="h-4 w-4" />
                                        <span>Week</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="month" className="flex items-center gap-1">
                                        <Calendar className="h-4 w-4" />
                                        <span>Month</span>
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                        </div>
                    </div>

                    {/* Main content area with 3-column layout */}
                    <div className="flex h-[calc(100%-4rem)]">
                        {/* Left column - Mini calendar and filters */}
                        <div className="w-64 border-r p-4 hidden md:block">
                            <MiniCalendar
                                currentDate={currentDate}
                                selectedDate={selectedDate}
                                displayMonth={displayMonth}
                                onDateSelect={setSelectedDate}
                                setDisplayMonth={setDisplayMonth}
                                handlePrevMonth={handlePrevMonth}
                                handleNextMonth={handleNextMonth}
                            />
                        </div>

                        {/* Middle column - Main calendar view */}
                        <div className="flex-1 overflow-auto">
                            <CalendarView
                                view={view}
                                currentDate={currentDate}
                                selectedDate={selectedDate}
                                upcomingSchedules={upcomingSchedules}
                                handleNext={handleNext}
                                handlePrevious={handlePrevious}
                                handleConfirmDelete={handleConfirmDelete}
                                onEditEvent={handleEdit}
                            />
                        </div>

                        {/* Right column - Sidebar with upcoming events and quick actions */}
                        <div className="w-80 border-l p-4 hidden lg:block">
                            <UpcomingSidebar
                                upcomingSchedules={upcomingSchedules.filter(event => dayjs(event.startTime).isAfter(dayjs().startOf('day')))}
                                loadingSchedules={loadingSchedules}
                                handleConfirmDelete={handleConfirmDelete}
                                onEditEvent={handleEdit}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <AlertDialog open={selectedSession} onOpenChange={() => setSelectedSession(selectedSession ? false : true)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Session</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete?{" "}
                            This action cannot be undone and will permanently remove the session.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className='cursor-pointer'>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={loading}
                            onClick={handleDeleteSession}
                            className="bg-destructive hover:bg-destructive/70 text-white cursor-pointer"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* New Event Drawer - CONVERTED FROM DIALOG */}
            <Sheet open={isNewEventDialogOpen} onOpenChange={open => {
                setIsNewEventDialogOpen(open)
                if (!open) {
                    resetMeetingData()
                    setParticipants("")
                    isEditing && setIsEditing(null)
                }
            }}>
                <SheetContent side="right" className="w-full sm:max-w-2xl p-0 overflow-y-auto"
                >
                    <SheetHeader className="border-b">
                        <SheetTitle className="text-left">{isEditing ? 'Edit Session' : 'Schedule New Session'}</SheetTitle>
                    </SheetHeader>

                    <div className='p-5'>

                        <div className='mb-4'>
                            <Label htmlFor="title" className="text-base font-semibold">Stream Title</Label>
                            <Input
                                required
                                id="title"
                                name="title"
                                value={meetingData?.title}
                                onChange={handleInputChange}
                                disabled={isSubmitting}
                                placeholder="Enter stream title"
                                className="mt-2 h-12 sm:h-10 text-base sm:text-sm"
                            />
                        </div>

                        <div className='mb-4'>
                            <Label htmlFor="description" className="mb-1">
                                Description
                            </Label>
                            <Textarea
                                id="description"
                                name="description"
                                value={meetingData?.description}
                                onChange={handleInputChange}
                                disabled={isSubmitting}
                                placeholder="Enter meeting description..."
                                className="w-full mt-2"
                            />
                        </div>
                        <DateTimeWithTimezone
                            disabled={isSubmitting}
                            meetingData={meetingData}
                            startTimeErrorMessage={startTimeErrorMessage}
                            handleInputChange={handleInputChange}
                        />

                        <div className="w-full my-4">
                            <Label htmlFor="participants" className="mb-2">
                                Participants
                            </Label>
                            <Input
                                id="participants"
                                name="participants"
                                value={participants}
                                onChange={e => setParticipants(e.target.value)}
                                required
                                className={`w-full`}
                            />
                        </div>

                        <ScheduleOccurrence
                            disabled={isSubmitting}
                            meetingData={meetingData}
                            recurrenceErrors={recurrenceErrors}
                            handleInputChange={handleInputChange}
                            toggleDayOfWeek={toggleDayOfWeek}
                        />

                        <Button
                            onClick={async (e) => {
                                try {
                                    const res = await handleSubmit(e)
                                    if (res === 'success') {
                                        await fetchUpcomingSchedules()
                                        setIsSubmitting(false)
                                        setIsNewEventDialogOpen(false)
                                        setIsEditing(null)
                                        setParticipants("")
                                    }
                                } catch (error) {
                                    console.error('Error submitting event:', error)
                                }
                            }}
                            size="lg"
                            className="w-full h-14 sm:h-11 text-lg sm:text-base mt-4"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="h-5 w-5 sm:h-4 sm:w-4 mr-2 animate-spin" />
                                    {isEditing ? 'Updating Session' : 'Scheduling Session..'}
                                </>
                            ) : (
                                <>
                                    <Calendar className="h-5 w-5 sm:h-4 sm:w-4 mr-2" />
                                    {isEditing ? 'Update Session' : 'Schedule Session'}
                                </>
                            )}
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>

        </>
    )
}
