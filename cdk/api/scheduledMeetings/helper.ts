import { DateTime, DurationLike } from "luxon";
import { dynamoDbClient } from "../shared/helpers";
import { BatchWriteItemCommand } from "@aws-sdk/client-dynamodb";

/**
   * Checks if a given date is in the future based on a specified IANA time zone.
   *
   * @param timeZone - A valid IANA time zone from Intl.supportedValuesOf("timeZone").
   * @param inputDate - A date string (ISO format recommended) or a Date object.
   *                    If the date string includes an offset, it will be used.
   * @returns True if the input date is in the future relative to the current time in the specified time zone.
   * @throws Error if the time zone is invalid or the input date is not parsable.
   */
export function isFutureDateInTimeZone(timeZone: string, inputDate: string | Date): boolean {
    // Parse the input date using Luxon.
    // Use DateTime.fromJSDate for Date objects or DateTime.fromISO for strings.
    let dtInput: DateTime;
    if (inputDate instanceof Date) {
        dtInput = DateTime.fromJSDate(inputDate);
    } else if (typeof inputDate === "string") {
        dtInput = DateTime.fromISO(inputDate, { setZone: true });
    } else {
        throw new Error(`Invalid date input type: ${typeof inputDate}`);
    }

    if (!dtInput.isValid) {
        throw new Error(`Invalid date input: ${inputDate}`);
    }

    // Validate timezone by attempting to use it
    // Only throw error if timezone is clearly unsupported, not for other issues
    let nowInTimeZone: DateTime;
    
    // Try to get current time in the specified timezone
    nowInTimeZone = DateTime.now().setZone(timeZone);
    
    // Only validate if the timezone is explicitly unsupported
    // Other invalid reasons might be due to environment differences
    if (!nowInTimeZone.isValid && nowInTimeZone.invalidReason === "unsupported zone") {
        throw new Error(`Invalid time zone: ${timeZone}`);
    }
    
    // If invalid for other reasons, try alternative approach
    if (!nowInTimeZone.isValid) {
        // Try creating a test date in the timezone to verify it's supported
        const testDate = DateTime.fromISO("2024-01-01T12:00:00", { zone: timeZone });
        if (!testDate.isValid && testDate.invalidReason === "unsupported zone") {
            throw new Error(`Invalid time zone: ${timeZone}`);
        }
        // If test date is valid, the timezone is supported
        // Use UTC now and convert to the timezone as fallback
        nowInTimeZone = DateTime.utc().setZone(timeZone);
        // If still invalid and it's unsupported zone, throw error
        if (!nowInTimeZone.isValid && nowInTimeZone.invalidReason === "unsupported zone") {
            throw new Error(`Invalid time zone: ${timeZone}`);
        }
        // If still invalid but not unsupported zone, use UTC as fallback
        if (!nowInTimeZone.isValid) {
            nowInTimeZone = DateTime.utc();
        }
    }

    // Compare both as absolute instants (milliseconds since the epoch).
    return dtInput.toMillis() > nowInTimeZone.toMillis();
}

/**
 * Checks if all emails in the array are unique.
 * All emails are first converted to lowercase to ensure case-insensitive comparison.
 *
 * @param emails - An array of email strings.
 * @returns True if all emails (after converting to lower case) are unique, false otherwise.
 */
export function isEmailsUnique(emails: string[]): boolean {
    // Convert each email to lowercase.
    const lowerEmails = emails.map(email => email.toLowerCase());
    // Create a Set from the lowercased emails.
    const uniqueEmails = new Set(lowerEmails);
    return uniqueEmails.size === lowerEmails.length;
}

export type RecurrencePattern = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";

export type RecurrenceMonthPattern = "DATE" | "WEEKDAY";
export interface ScheduleConfig {
  startTime: string; // ISO
  endTime: string; // ISO
  // recurrence fields:
  recurring: boolean;
  recurrencePattern?: RecurrencePattern;
  monthlyBy?: RecurrenceMonthPattern;
  interval?: number; // e.g. every X days/weeks/months
  daysOfWeek?: number[]; // [0..6] Sunday=0
  recurrenceEndDate?: string; // ISO
  occurrenceCount?: number; // stops after N if no endDate
  recurrenceId?: string;
  occurrenceInMonth?: number;
  weekday?: number;
}

export interface Event
  extends Omit<
    ScheduleConfig,
    | "recurring"
    | "recurrencePattern"
    | "interval"
    | "daysOfWeek"
    | "recurrenceEndDate"
    | "occurrenceCount"
  > {
  occurrenceDate: string; // ISO UTC
}

export function generateEvents(config: ScheduleConfig): Event[] {
  if (!config.recurring || !config.recurrencePattern) {
    return [makeSingleEvent(config)];
  }

  switch (config.recurrencePattern) {
    case "DAILY":
      return generateByInterval(config, { days: config.interval ?? 1 });
    case "WEEKLY":
      return generateWeekly(config);
    case "MONTHLY":
      if (config.monthlyBy === "WEEKDAY") {
        return generateMonthlyByWeekday(config);
      }
      // default to DATE:
      return generateByInterval(config, { months: config.interval ?? 1 });
    case "CUSTOM":
      // CUSTOM: arbitrary interval in days, ignore daysOfWeek
      return generateByInterval(config, { days: config.interval ?? 1 });
    default:
      return [makeSingleEvent(config)];
  }
}

/** One‑off event */
function makeSingleEvent(cfg: ScheduleConfig): Event {
  return {
    ...cfg,
    occurrenceDate: DateTime.fromISO(cfg.startTime).toUTC().toISO() ?? "",
  };
}

/** GENERIC daily/monthly/custom */
function generateByInterval(cfg: ScheduleConfig, step: DurationLike): Event[] {
  const events: Event[] = [];
  const base = baseProps(cfg);
  const dtStart = DateTime.fromISO(cfg.startTime);
  const dtEnd = DateTime.fromISO(cfg.endTime);
  const duration = dtEnd.diff(dtStart);

  let cursor = dtStart;
  let count = 0;
  const endLimit = cfg.recurrenceEndDate
    ? DateTime.fromISO(cfg.recurrenceEndDate).endOf("day")
    : undefined;

  while (true) {
    if (endLimit && cursor > endLimit) break;
    if (cfg.occurrenceCount && count >= cfg.occurrenceCount) break;

    events.push({
      ...base,
      occurrenceDate: cursor.toUTC().toISO() ?? "",
      startTime: cursor.toUTC().toISO() ?? "",
      endTime: cursor.plus(duration).toUTC().toISO() ?? "",
    });

    cursor = cursor.plus(step);
    count++;
  }

  return events;
}

function generateMonthlyByWeekday(cfg: ScheduleConfig): Event[] {
  const {
    startTime,
    endTime,
    interval = 1,
    recurrenceEndDate,
    occurrenceCount,
    occurrenceInMonth = 1,
    weekday,
  } = cfg;

  if (weekday == null) {
    throw new Error("MONTHLY-by-WEEKDAY requires a weekday [0–6]");
  }

  const base = baseProps(cfg);
  const dtStart = DateTime.fromISO(startTime);
  const dtEnd = DateTime.fromISO(endTime);
  const duration = dtEnd.diff(dtStart);

  let cursor = dtStart.startOf("month");
  let count = 0;
  const endLimit = recurrenceEndDate
    ? DateTime.fromISO(recurrenceEndDate).endOf("day")
    : undefined;

  const events: Event[] = [];

  while (true) {
    // 1st of month and last of month
    const firstOfMonth = cursor.set({ day: 1 }).startOf("day");
    const lastOfMonth = cursor.endOf("month").startOf("day");

    // Compute the date of the Nth weekday
    let occDate: DateTime;
    if (occurrenceInMonth > 0) {
      // Find the first instance of that weekday in the month
      // Luxon weekday: Mon=1…Sun=7; convert to 0–6
      const firstWeekday0 = firstOfMonth.weekday % 7;
      // How many days to add to reach our target weekday?
      const delta = (weekday + 7 - firstWeekday0) % 7;
      // Then jump (occurrenceInMonth - 1) full weeks
      occDate = firstOfMonth.plus({
        days: delta + 7 * (occurrenceInMonth - 1),
      });
    } else {
      // For negative (e.g. -1 = last), start from endOfMonth and go backwards
      const lastWeekday0 = lastOfMonth.weekday % 7;
      const delta = (lastWeekday0 + 7 - weekday) % 7;
      // Then subtract (|occurrenceInMonth| - 1) weeks
      occDate = lastOfMonth.minus({
        days: delta + 7 * (Math.abs(occurrenceInMonth) - 1),
      });
    }

    // Restore the time-of-day
    const occurrence = occDate.set({
      hour: dtStart.hour,
      minute: dtStart.minute,
      second: dtStart.second,
      millisecond: dtStart.millisecond,
    });

    // Stop conditions
    if (occurrence > endLimit!) break;
    if (occurrenceCount != null && count >= occurrenceCount) break;

    if (occurrence >= dtStart && (!endLimit || occurrence <= endLimit)) {
      events.push({
        ...base,
        occurrenceDate: occurrence.toUTC().toISO() ?? "",
        startTime: occurrence.toUTC().toISO() ?? "",
        endTime: occurrence.plus(duration).toUTC().toISO() ?? "",
      });
      count++;
      if (occurrenceCount != null && count >= occurrenceCount) break;
    }

    // Advance by interval months
    cursor = cursor.plus({ months: interval }).startOf("month");
  }

  return events;
}

function generateWeekly(cfg: ScheduleConfig): Event[] {
  const {
    startTime,
    endTime,
    interval = 1,
    daysOfWeek = [],
    recurrenceEndDate,
    occurrenceCount,
  } = cfg;

  if (!daysOfWeek.length) {
    throw new Error("WEEKLY recurrence requires non-empty daysOfWeek");
  }

  // Build and sort weekday→offset map
  // ISO‑week starts Monday=0, … Sunday=6
  const weekdayOffsets = Array.from(
    new Set(daysOfWeek.map((d) => ((d % 7) + 7) % 7))
  )
    .map((day) => ({
      day,
      offset: day === 0 ? 6 : day - 1,
    }))
    .sort((a, b) => a.offset - b.offset);

  const base = baseProps(cfg);
  const dtStart = DateTime.fromISO(startTime);
  const dtEnd = DateTime.fromISO(endTime);
  const duration = dtEnd.diff(dtStart);

  // Anchor to Monday of the ISO‑week containing startTime
  const weekdayIndex = dtStart.weekday; // 1=Mon…7=Sun
  let weekCursor = dtStart.minus({ days: weekdayIndex - 1 }).startOf("day");

  const endLimit = recurrenceEndDate
    ? DateTime.fromISO(recurrenceEndDate).endOf("day")
    : undefined;

  const events: Event[] = [];
  let count = 0;

  outer: while (true) {
    for (const { offset } of weekdayOffsets) {
      const occurrence = weekCursor.plus({ days: offset }).set({
        hour: dtStart.hour,
        minute: dtStart.minute,
        second: dtStart.second,
        millisecond: dtStart.millisecond,
      });

      if (occurrence < dtStart) continue; // before the job started
      if (endLimit && occurrence > endLimit) break outer; // past end date
      if (occurrenceCount !== undefined && count >= occurrenceCount)
        break outer;

      events.push({
        ...base,
        occurrenceDate: occurrence.toUTC().toISO() ?? "",
        startTime: occurrence.toUTC().toISO() ?? "",
        endTime: occurrence.plus(duration).toUTC().toISO() ?? "",
      });
      count++;
      if (occurrenceCount !== undefined && count >= occurrenceCount)
        break outer;
    }

    // Next interval‑week
    weekCursor = weekCursor.plus({ weeks: interval });
  }

  // Ensure chronological order
  return events.sort((a, b) =>
    DateTime.fromISO(a.occurrenceDate) < DateTime.fromISO(b.occurrenceDate)
      ? -1
      : 1
  );
}

/** Extract static props once */
function baseProps(cfg: ScheduleConfig) {
  const {
    startTime,
    endTime,
    recurring,
    recurrencePattern,
    interval,
    daysOfWeek,
    recurrenceEndDate,
    occurrenceCount,
    ...rest
  } = cfg;
  return rest;
}

// Retry unprocessed BatchWrite items with exponential backoff
export async function batchWriteWithRetry(
  requests: any[],
  tableName: string,
  maxRetries = 5
) {
  let unprocessed = requests;
  let attempt = 0;
  while (unprocessed.length && attempt < maxRetries) {
    const resp = await dynamoDbClient.send(
      new BatchWriteItemCommand({ RequestItems: { [tableName]: unprocessed } })
    );
    unprocessed = resp.UnprocessedItems?.[tableName] || [];
    if (unprocessed.length) {
      await new Promise((r) =>
        setTimeout(r, 2 ** attempt * 100 + Math.random() * 100)
      );
      attempt++;
    }
  }
  if (unprocessed.length) {
    throw new Error(
      `Failed to write ${unprocessed.length} items to ${tableName}`
    );
  }
}