import { useState, useCallback, useEffect, useContext, useRef } from 'react'
import dayjs from 'dayjs'
import { useAuth } from 'src/providers/AuthTokenProvider'
import { ADD_PARTICIPANTS_ERROR, DATE_TIME_IN_PAST_ERROR, DUPLICATE_EMAILS_ERROR, FAILED_TO_SCHEDULE_MEETING_ERROR, INVALID_EMAILS_ERROR } from 'src/utils/constants'
import { createScheduledMeeting, updateScheduledMeeting } from 'src/api/scheduledMeetings'
import { useToast } from '@/components/ui/use-toast'
import { formatEmails, isEmailsUnique, isFutureDateInTimeZone, validateAndCleanEmails, normalizeTimezone } from 'src/utils/Helpers'
import { useNavigate } from 'react-router-dom'
import { useStartLiveClass } from './useStartLiveClass'
import { UserSettingsContext } from 'src/providers/UserSettingsContext'
import { NavigationBlockContext } from 'src/utils-hooks/useNavigationBlocker'

import { startSession } from 'src/api/session'

export interface MeetingData {
    title: string
    date: string
    scheduleStartTime: string
    scheduleEndTime: string
    timezone: string
    host: string
    description?: string
    sessionDuration: string
    maxActivePublishersCount?: number
    // Recurrence-related
    recurring: boolean
    recurrencePattern: string
    interval: string
    daysOfWeek: number[]
    monthlyBy: string
    occurrenceInMonth: string
    weekday: string
    recurrenceEndDate: string
}

export interface RecurrenceErrors {
    recurrencePattern: string
    interval: string
    daysOfWeek: string
    monthlyBy: string
    occurrenceInMonth: string
    weekday: string
    recurrenceEnd: string
}

interface UseScheduleClassOptions {
    participants?: any[]
    defaultDuration?: string
    autoSetEndTime?: boolean
    startType?: "schedule" | "now"
    isRedirect?: boolean
}

export const useScheduleClass = (options: UseScheduleClassOptions = {}) => {
    const {
        defaultDuration = "60",
        autoSetEndTime = true,
        startType,
        participants = [],
        isRedirect = true,
    } = options

    const { user, loading } = useAuth()
    const { toast } = useToast()
    const navigate = useNavigate()

    const [isEditing, setIsEditing] = useState(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [recordStream, setRecordStream] = useState(false)
    const [isStageBroadcast, setIsStageBroadcast] = useState(false)
    const [startTimeErrorMessage, setStartTimeErrorMessage] = useState("");
    const [focusMode, setFocusMode] = useState(false)

    const {
        setSessionId,
        setSessionStartTime,
        sessionId,
        setIngestEndpoint,
        setStreamKey,
        setIsStageOwner
    } = useContext(UserSettingsContext);

    const {
        setIsBlocking,
    } = useContext(NavigationBlockContext);

    const createInitialMeetingData = useCallback((ignoreEditing = false) => {
        if (!ignoreEditing && isEditing && isEditing.id) {
            return {
                ...meetingData,
                title: isEditing.topic,
                date: dayjs(isEditing.startTime).format("YYYY-MM-DD"),
                scheduleStartTime: dayjs(isEditing.startTime).format("HH:mm"),
                scheduleEndTime: dayjs(isEditing.endTime).format("HH:mm"),
                timezone: isEditing.timezone,
                sessionId: isEditing.sessionId,
                host: isEditing.host,
                participants: formatEmails(isEditing.participants),
                description: isEditing?.description ?? '',
                sessionDuration: isEditing.sessionDuration,
                maxActivePublishersCount: 8,
                meetingId: isEditing.id,
                // Recurrence-related
                recurring: isEditing.recurring ?? false,
                recurrencePattern: isEditing.recurrencePattern ?? "once",
                interval: isEditing.interval ?? "1",
                daysOfWeek: isEditing.daysOfWeek ?? [],
                monthlyBy: isEditing.monthlyBy ?? "",
                occurrenceInMonth: isEditing.occurrenceInMonth ?? "",
                weekday: isEditing.weekday ?? "",
                recurrenceEndDate: isEditing.recurrenceEndDate ?? "",
            };
        }
        const now = dayjs();
        const nextHour = now.add(1, 'hour').minute(0).second(0).millisecond(0);
        const startTime = nextHour;
        const endTime = autoSetEndTime
            ? startTime.add(parseInt(defaultDuration), "minute")
            : startTime.add(1, "hour")
        
        return {
            title: `${user?.name ?? ''} Meeting`,
            date: nextHour.format("YYYY-MM-DD"),
            scheduleStartTime: startTime.format("HH:mm"),
            scheduleEndTime: endTime.format("HH:mm"),
            timezone: dayjs.tz.guess(),
            host: user?.name || '',
            description: "",
            sessionDuration: defaultDuration,
            maxActivePublishersCount: 8,
            // Recurrence-related
            recurring: false,
            recurrencePattern: "once",
            interval: "1",
            daysOfWeek: [],
            monthlyBy: "",
            occurrenceInMonth: "",
            weekday: "",
            recurrenceEndDate: "",
        }
    }, [user, defaultDuration, autoSetEndTime, isEditing])

    const [meetingData, setMeetingData] = useState(() => createInitialMeetingData(true))
    const [recurrenceErrors, setRecurrenceErrors] = useState<RecurrenceErrors>({
        recurrencePattern: "",
        interval: "",
        daysOfWeek: "",
        monthlyBy: "",
        occurrenceInMonth: "",
        weekday: "",
        recurrenceEnd: "",
    })

    let scheduledSessionId;

    const { handleStartLiveClass } = useStartLiveClass({
        recordStream: recordStream,
        isStageBroadcast: isStageBroadcast,
    })

    // Update meetingData when user loads
    useEffect(() => {
        if (!loading && user) {
            if (isEditing && isEditing.id) {
                // Editing mode - load editing data
                setMeetingData(createInitialMeetingData())
            } else {
                // New meeting mode - either initialize or update user fields
                setMeetingData(prev => {
                    // If we have existing data, just update user-related fields
                    if (prev && prev.title) {
                        return {
                            ...prev,
                            title: `${user.name} Meeting`, // Only update if title is empty
                            host: user.name
                        }
                    }
                    return createInitialMeetingData(true)
                })
            }
        }
    }, [loading, user, isEditing, createInitialMeetingData])

    // Update specific field
    const updateField = useCallback((field: keyof MeetingData, value: any) => {
        setMeetingData(prev => ({ ...prev, [field]: value }))
    }, [])

    // Toggle day of week for recurrence
    const toggleDayOfWeek = useCallback((dayIndex: number) => {
        setMeetingData((prev) => {
            const currentDays = prev.daysOfWeek || []
            const newDays = currentDays.includes(dayIndex)
                ? currentDays.filter((d) => d !== dayIndex)
                : [...currentDays, dayIndex]

            return {
                ...prev,
                daysOfWeek: newDays.sort((a, b) => a - b),
            }
        })
    }, [])

    // Update recurrence errors
    const updateRecurrenceErrors = useCallback((errors: Partial<RecurrenceErrors>) => {
        setRecurrenceErrors(prev => ({ ...prev, ...errors }))
    }, [])

    // Clear specific recurrence error
    const clearRecurrenceError = useCallback((field: keyof RecurrenceErrors) => {
        setRecurrenceErrors(prev => ({ ...prev, [field]: "" }))
    }, [])

    // Reset all data to initial state
    // Reset function
    const resetMeetingData = useCallback(() => {
        const initialData = createInitialMeetingData(true)
        if (initialData) {
            setMeetingData(initialData)
        }
    }, [createInitialMeetingData])

    // Auto-update end time when start time or duration changes
    const updateStartTimeAndDuration = useCallback((startTime: string, duration?: string) => {
        const durationToUse = duration || meetingData.sessionDuration
        const start = dayjs(`${meetingData.date} ${startTime}`)
        const end = start.add(parseInt(durationToUse), "minute")

        setMeetingData(prev => ({
            ...prev,
            scheduleStartTime: startTime,
            scheduleEndTime: end.format("HH:mm"),
            ...(duration && { sessionDuration: duration })
        }))
    }, [meetingData.date, meetingData.sessionDuration])

    // Validate meeting data
    const validateMeetingData = useCallback(() => {
        const errors: string[] = []

        if (!meetingData.title.trim()) {
            errors.push("Title is required")
        }

        if (!meetingData.date) {
            errors.push("Date is required")
        }

        if (!meetingData.scheduleStartTime) {
            errors.push("Start time is required")
        }

        if (!meetingData.scheduleEndTime) {
            errors.push("End time is required")
        }

        // Validate that end time is after start time
        if (meetingData.scheduleStartTime && meetingData.scheduleEndTime) {
            const start = dayjs(`${meetingData.date} ${meetingData.scheduleStartTime}`)
            const end = dayjs(`${meetingData.date} ${meetingData.scheduleEndTime}`)

            if (end.isBefore(start) || end.isSame(start)) {
                errors.push("End time must be after start time")
            }
        }

        // Validate recurrence if enabled
        if (meetingData.recurring) {
            if (!meetingData.recurrencePattern) {
                errors.push("Recurrence pattern is required")
            }

            if (meetingData.recurrencePattern === "WEEKLY" && meetingData.daysOfWeek.length === 0) {
                errors.push("At least one day of the week must be selected for weekly recurrence")
            }
        }

        return errors
    }, [meetingData])

    const handleStartTimeError = () => {
        // Combine date with scheduleStartTime
        const startDateTime = `${meetingData.date}T${meetingData.scheduleStartTime}`;
        const startDayjs = dayjs.tz(startDateTime, meetingData.timezone);
        if (!isFutureDateInTimeZone(meetingData.timezone, startDayjs.format())) {
            setStartTimeErrorMessage(DATE_TIME_IN_PAST_ERROR);
            return;
        } else {
            setStartTimeErrorMessage("");
        }
    };

    const handleParticipantsError = () => {
        let validatedEmails;
        try {
            // Validate and clean the emails; this function will throw an error if any email is invalid
            validatedEmails = validateAndCleanEmails(participants.filter(ptp => ptp.role !== "host").map((participant) => participant.email));
        } catch (error) {
            console.error("Email validation error:", error);
            toast({
                variant: "destructive",
                title: "Invalid Email/s",
                description: error?.message || INVALID_EMAILS_ERROR,
            });
            return; // Stop submission if invalid emails are found
        }

        if (!isEmailsUnique(validatedEmails)) {
            toast({
                variant: "destructive",
                title: "Duplicate Email",
                description: DUPLICATE_EMAILS_ERROR,
            });
            return;
        }
    };

    const validateRecurrenceFields = ({ recurring,
        date,
        scheduleStartTime,
        timezone,
        recurrencePattern,
        interval,
        daysOfWeek,
        monthlyBy,
        occurrenceInMonth,
        weekday,
        recurrenceEndDate,
    }) => {
        const errors = {
            recurrencePattern: "",
            interval: "",
            daysOfWeek: "",
            monthlyBy: "",
            occurrenceInMonth: "",
            weekday: "",
            recurrenceEnd: "",
        };

        if (!recurring) {
            setRecurrenceErrors(errors);
            return true;
        }

        let hasError = false;

        // 1) Pattern
        if (!recurrencePattern) {
            errors.recurrencePattern = "Recurrence pattern is required.";
            hasError = true;
        }

        // 2) Interval
        const iv = Number(interval);
        if (!interval || isNaN(iv) || iv < 1) {
            errors.interval = "Interval must be a number ≥ 1.";
            hasError = true;
        }

        // 3) Weekly
        if (recurrencePattern === "WEEKLY") {
            if (!daysOfWeek || daysOfWeek.length === 0) {
                errors.daysOfWeek = "Select at least one day of the week.";
                hasError = true;
            }
        }

        // 4) Monthly
        if (recurrencePattern === "MONTHLY") {
            if (!monthlyBy) {
                errors.monthlyBy = "“Repeat By” is required.";
                hasError = true;
            }
            if (monthlyBy === "WEEKDAY") {
                const occ = Number(occurrenceInMonth);
                if (
                    occurrenceInMonth === undefined ||
                    isNaN(occ) ||
                    occ < 1 ||
                    occ > 5
                ) {
                    errors.occurrenceInMonth =
                        "Occurrence must be an integer between 1 and 5.";
                    hasError = true;
                }
                if (weekday === undefined || weekday < 0 || weekday > 6) {
                    errors.weekday = "Weekday is required.";
                    hasError = true;
                }
            }
        }

        // 5) End condition
        if (!recurrenceEndDate) {
            errors.recurrenceEnd =
                "Please specify an end date";
            hasError = true;
        }

        // 6) End date must be after start
        if (recurrenceEndDate) {
            const startDT = dayjs.tz(`${date}T${scheduleStartTime}`, timezone);
            // treat end at start of that day
            const endDT = dayjs.tz(recurrenceEndDate, timezone).endOf("day");
            if (!endDT.isAfter(startDT)) {
                errors.recurrenceEnd =
                    "End date must be after the event’s start date/time.";
                hasError = true;
            }
        }

        setRecurrenceErrors(errors);
        return !hasError;
    };

    const startLiveSession = useCallback(async () => {
        try {
            if (!sessionId) {
                let { result } = await startSession("Broadcast", "", "");
                console.log(result, 'start session');
                const { sessionId: newSessionId, streamKey, ingestEndpoint } = result;
                setIngestEndpoint(ingestEndpoint);
                setStreamKey(streamKey);
                setSessionId(newSessionId);
                setSessionStartTime(new Date());
                setIsStageOwner(true);
                navigate(`/livesession/${newSessionId}`)
            } else {
                navigate(`/livesession/${sessionId}`)
            }
            setIsBlocking(true);
        } catch (error) {
            console.error(error);
        }
    }, [sessionId, navigate, setIsBlocking]);



    const handleSubmit = async (e) => {
        e.preventDefault();
        let {
            title,
            date,
            scheduleStartTime,
            scheduleEndTime,
            timezone,
            host,
            description,
            sessionDuration,
            maxActivePublishersCount,
            recurring,
            recurrencePattern,
            interval,
            daysOfWeek,
            monthlyBy,
            occurrenceInMonth,
            weekday,
            recurrenceEndDate,
        } = meetingData;

        // TODO: Verify start now focus mode with schedule calendar
        if (startType === "now" && focusMode) {
            return await startLiveSession();
        }

        // If "now", override date/time with current time and +1 hour
        if (startType === "now") {
            const now = dayjs().tz(timezone);
            date = now.format("YYYY-MM-DD");
            scheduleStartTime = now.add(5, "second").format("HH:mm:ss");
            scheduleEndTime = now.add(1, "hour").add(1, "minute").format("HH:mm:ss");
        }
        handleParticipantsError();
        handleStartTimeError();
        // Combine date with scheduleStartTime and scheduleEndTime
        const startDateTime = `${date}T${scheduleStartTime}`;
        const endDateTime = `${date}T${scheduleEndTime}`;

        // Create dayjs objects with the combined date and time in the selected timezone
        const startDayjs = dayjs.tz(startDateTime, timezone);
        const endDayjs = dayjs.tz(endDateTime, timezone);

        let validatedEmails;
        try {
            // Validate and clean the emails; this function will throw an error if any email is invalid
            validatedEmails = validateAndCleanEmails(participants.filter(ptp => ptp.role !== "host").map((participant) => participant.email));;
        } catch (error) {
            console.error("Email validation error:", error);
            return; // Stop submission if invalid emails are found
        }
        // Check if the start time is in the past
        if (startType !== "now" && !isFutureDateInTimeZone(timezone, startDayjs.format())) {
            return;
        }

        if (!isEmailsUnique(validatedEmails)) {
            return;
        }
        const isRecurrenceValid = validateRecurrenceFields({
            recurring,
            date,
            scheduleStartTime,
            timezone,
            recurrencePattern,
            interval,
            daysOfWeek,
            monthlyBy,
            occurrenceInMonth,
            weekday,
            recurrenceEndDate,
        });
        if (!isRecurrenceValid) {
            return;
        }

        // Prepare the payload
        const payload: any = {
            topic: title,
            startTime: startDayjs.format(),
            endTime: endDayjs.format(),
            timezone: normalizeTimezone(timezone),
            status: "scheduled",
            sessionId: null,
            host,
            participants: validatedEmails, // use the cleaned emails here
            description,
            sessionDuration,
            maxActivePublishersCount,
            recurring
        };

        // Recurrence Fields (conditionally added)
        if (recurring) {
            payload.recurrencePattern = recurrencePattern;
            if (interval) {
                payload.interval = Number(interval);
            }

            if (recurrencePattern === "WEEKLY" && daysOfWeek?.length) {
                payload.daysOfWeek = daysOfWeek;
            }

            if (recurrencePattern === "MONTHLY") {
                if (monthlyBy) {
                    payload.monthlyBy = monthlyBy;
                }

                if (
                    monthlyBy === "WEEKDAY" &&
                    occurrenceInMonth &&
                    weekday !== undefined
                ) {
                    payload.occurrenceInMonth = Number(occurrenceInMonth);
                    payload.weekday = Number(weekday);
                }
            }

            if (recurrenceEndDate) {
                payload.recurrenceEndDate = recurrenceEndDate;
            }

        }
        try {
            setIsSubmitting(true)
            if (isEditing) {
                await updateScheduledMeeting({
                    meetingId: isEditing.id,
                    recurrenceId: isEditing.recurrenceId,
                    ...payload,
                });
                scheduledSessionId = isEditing.id;
            }
            else {
                const { result, error } = await createScheduledMeeting(payload);
                if (error) {
                    // If the API returns an error, show it via the toast
                    toast({
                        variant: "destructive",
                        title: "Error",
                        description: error?.message || FAILED_TO_SCHEDULE_MEETING_ERROR,
                    });
                    setIsSubmitting(false)
                    return
                }
                if (result?.scheduledSessionId || result.recurrenceId) {
                    scheduledSessionId = result.scheduledSessionId || result.recurrenceId;
                }
            }
        } catch (apiError) {
            setIsSubmitting(false)
            console.error("API error scheduling meeting:", apiError);
            toast({
                variant: "destructive",
                title: "Error",
                description:
                    apiError?.response?.data?.message ||
                    apiError?.message ||
                    FAILED_TO_SCHEDULE_MEETING_ERROR,
            });
            return;
        }

        // if (!isEditing) {
        // const meetingId = Math.random().toString(36).substring(7);
        // TODO - does not work for Customer integration
        if (startType === "now") {

            await handleStartLiveClass(scheduledSessionId);

        } else if (scheduledSessionId) {
            resetMeetingData()
            // const url = `/meeting/h/${scheduledSessionId}`;
            // setMeetingUrl(url);
            if (isRedirect) {
                setIsSubmitting(false)
                navigate('/schedule');
            }
            return 'success'
        }
    };

    if (loading) {
        return {
            loading: true,
        }
    }

    return {
        // State
        meetingData,
        recurrenceErrors,
        isSubmitting,
        recordStream,
        isStageBroadcast,
        startTimeErrorMessage,
        isEditing,

        //live-session
        focusMode,
        setFocusMode,

        // Setters
        handleSubmit,
        setMeetingData,
        setRecordStream,
        setIsSubmitting,
        setRecurrenceErrors,
        setIsStageBroadcast,
        setIsEditing,

        // Actions
        updateField,
        toggleDayOfWeek,
        updateRecurrenceErrors,
        clearRecurrenceError,
        resetMeetingData,
        updateStartTimeAndDuration,
        validateMeetingData,
    }
}
