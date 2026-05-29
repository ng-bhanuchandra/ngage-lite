import { useContext, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import {
  createScheduledMeeting,
  updateScheduledMeeting,
} from "../../api/scheduledMeetings";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { useLocation } from "react-router-dom";
import {
  generateDurationOptions,
  validateAndCleanEmails,
  formatEmails,
  isFutureDateInTimeZone,
  isEmailsUnique,
  normalizeTimezone
} from "../../utils/Helpers";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TextArea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth0 } from "@auth0/auth0-react";
import { useToast } from "@/components/ui/use-toast";
import {
  DATE_TIME_IN_PAST_ERROR,
  DUPLICATE_EMAILS_ERROR,
  FAILED_TO_SCHEDULE_MEETING_ERROR,
  INVALID_EMAILS_ERROR,
} from "../../utils/constants";
import "./styles.css";
import { useAuth } from "../../providers/AuthTokenProvider";
import ErrorMessage from "../../components/Input/InputErrorMessage";
import { useNavigate } from 'react-router-dom';
import { Switch } from "../../shadcn/components/ui/switch";

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);

const ScheduleMeeting = () => {
  const { authToken, user } = useAuth();
  const username = user?.name;
  const location = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const [startTimeErrorMessage, setStartTimeErrorMessage] = useState("");
  const [participantsErrorMessage, setParticipantsErrorMessage] = useState("");
  const [recurrenceErrors, setRecurrenceErrors] = useState({
    recurrencePattern: "",
    interval: "",
    daysOfWeek: "",
    monthlyBy: "",
    occurrenceInMonth: "",
    weekday: "",
    recurrenceEnd: "",
  });
  // State for toast notification using Radix Toast
  const { toast } = useToast();
  const navigate = useNavigate();

  const [meetingData, setMeetingData] = useState(() => {
    if (location.state?.meetingDetails) {
      setIsEditing(true);
      const { meetingDetails } = location.state;
      return {
        title: meetingDetails.topic,
        date: dayjs(meetingDetails.startTime).format("YYYY-MM-DD"),
        scheduleStartTime: dayjs(meetingDetails.startTime).format("HH:mm"),
        scheduleEndTime: dayjs(meetingDetails.endTime).format("HH:mm"),
        timezone: meetingDetails.timezone,
        sessionId: meetingDetails.sessionId,
        host: meetingDetails.host,
        participants: formatEmails(meetingDetails.participants),
        description: meetingDetails?.description,
        sessionDuration: meetingDetails?.sessionDuration,
      };
    } else {
      return {
        title: `${user?.name}'s Meeting`,
        date: dayjs().format("YYYY-MM-DD"),
        scheduleStartTime: dayjs()
          .hour(dayjs().hour() + 1)
          .minute(0)
          .format("HH:mm"),
        scheduleEndTime: dayjs()
          .hour(dayjs().hour() + 1)
          .minute(0)
          .add(1, "hour")
          .format("HH:mm"),
        timezone: dayjs.tz.guess(),
        host: user?.name,
        participants: "",
        description: "",
        sessionDuration: "60",
        // Recurrence-related
        recurring: false,
        recurrencePattern: "DAILY",
        interval: "",
        daysOfWeek: [],
        monthlyBy: "",
        occurrenceInMonth: "",
        weekday: "",
        recurrenceEndDate: "",
      };
    }
  });

  
  useEffect(() => {
    handleEndDate();
  }, [
    meetingData.date,
    meetingData.scheduleStartTime,
    meetingData.sessionDuration,
    meetingData.scheduleEndTime,
  ]);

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
        setMeetingData((prev) => ({
          ...prev,
          scheduleEndTime: newEndTime,
        }));
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setMeetingData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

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
      validatedEmails = validateAndCleanEmails(meetingData.participants);
      setParticipantsErrorMessage("");
    } catch (error) {
      console.error("Email validation error:", error);
      setParticipantsErrorMessage(error?.message || INVALID_EMAILS_ERROR);
      return; // Stop submission if invalid emails are found
    }

    if (!isEmailsUnique(validatedEmails)) {
      setParticipantsErrorMessage(DUPLICATE_EMAILS_ERROR);
      return;
    } else {
      setParticipantsErrorMessage("");
    }
  };

  const handleGoBack = () => {
    navigate(-1); // This will go back one step in the history stack
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const {
      title,
      date,
      scheduleStartTime,
      scheduleEndTime,
      timezone,
      host,
      participants,
      description,
      sessionDuration,
      recurring,
      recurrencePattern,
      interval,
      daysOfWeek,
      monthlyBy,
      occurrenceInMonth,
      weekday,
      recurrenceEndDate,
    } = meetingData;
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
      validatedEmails = validateAndCleanEmails(participants);
      console.log("validatedEmails", validatedEmails);
    } catch (error) {
      console.error("Email validation error:", error);
      return; // Stop submission if invalid emails are found
    }
    // Check if the start time is in the past
    if (!isFutureDateInTimeZone(timezone, startDayjs.format())) {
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
    const payload = {
      topic: title,
      startTime: startDayjs.format(),
      endTime: endDayjs.format(),
      timezone: normalizeTimezone(timezone),
      status: "scheduled",
      sessionId: isEditing ? meetingData.sessionId : null,
      host,
      participants: validatedEmails, // use the cleaned emails here
      description,
      sessionDuration,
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
    let scheduledSessionId;
    try {
      if (isEditing) {
        await updateScheduledMeeting({
          meetingId: location.state.meetingDetails.id,
          ...payload,
        });
        scheduledSessionId = location.state.meetingDetails.id;
      } else {
        const { result, error } = await createScheduledMeeting(payload);
        if (result?.scheduledSessionId || result.recurrenceId) {
          scheduledSessionId = result.scheduledSessionId || result.recurrenceId;
        } else {
          // If the API returns an error, show it via the toast
          toast({
            variant: "destructive",
            title: "Error",
            description: error?.message || FAILED_TO_SCHEDULE_MEETING_ERROR,
          });
          return;
        }
      }
    } catch (apiError) {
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
    if (scheduledSessionId) {
      // const url = `/meeting/h/${scheduledSessionId}`;
      // setMeetingUrl(url);
      navigate('/schedules-list');
    }
    setIsEditing(false);
  };

  // Toggle day selection for Weekly recurrence
  const toggleDayOfWeek = (dayIndex) => {
    setMeetingData((prev) => {
      const currentDays = prev.daysOfWeek || [];
      const newDays = currentDays.includes(dayIndex)
        ? currentDays.filter((d) => d !== dayIndex)
        : [...currentDays, dayIndex];
      return {
        ...prev,
        daysOfWeek: newDays.sort((a, b) => a - b),
      };
    });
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

  return (
    <div className="w-full px-4 py-6 sm:px-6 md:px-8 lg:px-12">
      {/* Center container on larger screens */}
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-center md:text-left">
            Schedule Session
          </h2>
        </div>

        <Card className="shadow-lg transition-all duration-300 hover:shadow-2xl">
          <CardContent className="pt-6 pb-8 px-6 md:px-8">
            <form
              onSubmit={handleSubmit}
              className="space-y-6"
              data-scheduler-form
            >
              <div>
                <Label htmlFor="title" className="mb-1">
                  Topic
                </Label>
                <Input
                  id="title"
                  name="title"
                  value={meetingData.title}
                  onChange={handleInputChange}
                  required
                  className="w-full"
                />
              </div>

              {/* Meeting Description */}
              <div>
                <Label htmlFor="description" className="mb-1">
                  Description
                </Label>
                <TextArea
                  id="description"
                  name="description"
                  value={meetingData.description}
                  onChange={handleInputChange}
                  placeholder="Enter meeting description..."
                  required
                  className="w-full"
                />
              </div>

              {/* Date, Start Time, Duration */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="date" className="mb-1">
                    Date
                  </Label>
                  <div className="relative w-full">
                    <Input
                      type="date"
                      id="date"
                      name="date"
                      value={meetingData.date}
                      onChange={handleInputChange}
                      min={dayjs().format("YYYY-MM-DD")}
                      required
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="flex-1">
                  <Label htmlFor="scheduleStartTime" className="mb-1">
                    Start Time
                  </Label>
                  <div className="relative w-full">
                    <Input
                      type="time"
                      id="scheduleStartTime"
                      name="scheduleStartTime"
                      value={meetingData.scheduleStartTime}
                      onChange={handleInputChange}
                      required
                      className={`w-full ${
                        startTimeErrorMessage ? "border-red-500" : ""
                      }`}
                    />
                  </div>
                  {startTimeErrorMessage && (
                    <span className="text-sm text-red-500 mt-1">
                      <ErrorMessage error={startTimeErrorMessage} />
                    </span>
                  )}
                </div>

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
                    id="sessionDuration"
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
              </div>

              {/* End Time & Timezone */}
              <div className="flex flex-col sm:flex-row gap-4">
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

                <div className="flex-1">
                  <Label htmlFor="timezone" className="mb-1">
                    Timezone
                  </Label>
                  <Select
                    value={meetingData.timezone}
                    onValueChange={(value) =>
                      handleInputChange({ target: { name: "timezone", value } })
                    }
                  >
                    <SelectTrigger id="timezone" className="w-full">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {Intl.supportedValuesOf("timeZone").map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Host */}
              <div className="w-full sm:w-1/2">
                <Label htmlFor="host" className="mb-1">
                  Host
                </Label>
                <Input
                  id="host"
                  name="host"
                  value={meetingData.host}
                  onChange={handleInputChange}
                  required
                  disabled
                  className="w-full"
                />
              </div>

              {/* Participants */}
              <div className="w-full sm:w-2/3">
                <Label htmlFor="participants" className="mb-1">
                  Participants
                </Label>
                <Input
                  id="participants"
                  name="participants"
                  value={meetingData.participants}
                  onChange={handleInputChange}
                  required
                  className={`w-full ${
                    participantsErrorMessage ? "border-red-500" : ""
                  }`}
                />
                {participantsErrorMessage && (
                  <span className="text-sm text-red-500 mt-1">
                    <ErrorMessage error={participantsErrorMessage} />
                  </span>
                )}
              </div>

              {/* Recurrence Section */}
              <div className="pt-2 mt-6">
                <div className="flex items-center space-x-4">
                  <Label htmlFor="recurring" className="mb-1">
                    Is this a recurring event?
                  </Label>
                  <Switch
                    id="recurring"
                    name="recurring"
                    checked={meetingData.recurring}
                    onCheckedChange={(checked) =>
                      handleInputChange({ target: { name: "recurring", value: checked } })
                    }
                  />
                </div>

                {meetingData.recurring && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label htmlFor="recurrencePattern" className="mb-1">
                        Recurrence Pattern
                      </Label>
                      <Select
                        value={meetingData.recurrencePattern || ""}
                        onValueChange={(value) =>
                          handleInputChange({
                            target: { name: "recurrencePattern", value },
                          })
                        }
                        id="recurrencePattern"
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select pattern" />
                        </SelectTrigger>
                        <SelectContent>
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

                    <div>
                      <Label htmlFor="interval" className="mb-1">
                        Interval
                      </Label>
                      <Input
                        type="number"
                        id="interval"
                        name="interval"
                        min={1}
                        placeholder="e.g. every 2 weeks"
                        value={meetingData.interval || ""}
                        onChange={handleInputChange}
                        className="w-full"
                      />
                      {recurrenceErrors.interval && (
                        <span className="text-sm text-red-500 mt-1">
                          <ErrorMessage error={recurrenceErrors.interval} />
                        </span>
                      )}
                    </div>

                    {/* Weekly specific */}
                    {meetingData.recurrencePattern === "WEEKLY" && (
                      <div className="md:col-span-2">
                        <Label className="mb-1 block">Days of Week</Label>
                        <div className="flex flex-wrap gap-2">
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                            (day, index) => (
                              <Button
                                type="button"
                                key={index}
                                variant={
                                  meetingData.daysOfWeek?.includes(index)
                                    ? "default"
                                    : "outline"
                                }
                                onClick={() => toggleDayOfWeek(index)}
                                className="px-3 py-1 text-sm"
                              >
                                {day}
                              </Button>
                            )
                          )}
                        </div>
                        {recurrenceErrors.daysOfWeek && (
                          <span className="text-sm text-red-500 mt-1">
                            <ErrorMessage error={recurrenceErrors.daysOfWeek} />
                          </span>
                        )}
                      </div>
                    )}

                    {/* Monthly specific */}
                    {meetingData.recurrencePattern === "MONTHLY" && (
                      <>
                        <div>
                          <Label htmlFor="monthlyBy" className="mb-1">
                            Repeat By
                          </Label>
                          <Select
                            value={meetingData.monthlyBy || ""}
                            onValueChange={(value) =>
                              handleInputChange({
                                target: { name: "monthlyBy", value },
                              })
                            }
                            id="monthlyBy"
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="DAY_OF_MONTH">Day of Month</SelectItem>
                              <SelectItem value="WEEKDAY">Weekday Pattern</SelectItem>
                            </SelectContent>
                          </Select>
                          {recurrenceErrors.monthlyBy && (
                            <span className="text-sm text-red-500 mt-1">
                              <ErrorMessage error={recurrenceErrors.monthlyBy} />
                            </span>
                          )}
                        </div>

                        {meetingData.monthlyBy === "WEEKDAY" && (
                          <>
                            <div>
                              <Label htmlFor="occurrenceInMonth" className="mb-1">
                                Occurrence (e.g. 1st, 2nd)
                              </Label>
                              <Input
                                type="number"
                                id="occurrenceInMonth"
                                name="occurrenceInMonth"
                                min={1}
                                max={5}
                                value={meetingData.occurrenceInMonth || ""}
                                onChange={handleInputChange}
                                className="w-full"
                              />
                              {recurrenceErrors.occurrenceInMonth && (
                                <span className="text-sm text-red-500 mt-1">
                                  <ErrorMessage
                                    error={recurrenceErrors.occurrenceInMonth}
                                  />
                                </span>
                              )}
                            </div>

                            <div>
                              <Label htmlFor="weekday" className="mb-1">
                                Weekday
                              </Label>
                              <Select
                                value={
                                  meetingData.weekday !== undefined
                                    ? String(meetingData.weekday)
                                    : ""
                                }
                                onValueChange={(value) =>
                                  handleInputChange({
                                    target: { name: "weekday", value: Number(value) },
                                  })
                                }
                                id="weekday"
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select weekday" />
                                </SelectTrigger>
                                <SelectContent>
                                  {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(
                                    (day, index) => (
                                      <SelectItem key={index} value={String(index)}>
                                        {day}
                                      </SelectItem>
                                    )
                                  )}
                                </SelectContent>
                              </Select>
                              {recurrenceErrors.weekday && (
                                <span className="text-sm text-red-500 mt-1">
                                  <ErrorMessage error={recurrenceErrors.weekday} />
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {/* End Options */}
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
                          className="w-full"
                        />
                      </div>
                      {recurrenceErrors.recurrenceEnd && (
                        <div className="md:col-span-2">
                          <span className="text-sm text-red-500">
                            <ErrorMessage error={recurrenceErrors.recurrenceEnd} />
                          </span>
                        </div>
                      )}
                    </div> 
                  </div>
                )}
              </div>
              {/* Submit Button */}
              <div className="flex justify-center gap-4">
                 <Button className="w-full sm:w-auto px-8 py-2" onClick={handleGoBack}>
                  Cancel
                </Button>
                <Button type="submit" className="w-full sm:w-auto px-8 py-2">
                  {isEditing ? "Update Meeting" : "Schedule Meeting"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ScheduleMeeting;
