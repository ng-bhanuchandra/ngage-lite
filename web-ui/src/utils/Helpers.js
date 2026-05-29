import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import duration from "dayjs/plugin/duration";

// Extend dayjs with the needed plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(duration);

export function debounce(func, timeout = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      func.apply(this, args);
    }, timeout);
  };
}

export const generateDurationOptions = () => {
  const options = [
    { value: "15", label: '15 mins' },
    { value: "30", label: '30 mins' },
    { value: "45", label: '45 mins' }
  ];

  // For durations >= 1hr, use 30-minute increments up to 24 hours.
  for (let minutes = 60; minutes <= 24 * 60; minutes += 30) {
    // Calculate the hours and remaining minutes for better labeling
    const hr = Math.floor(minutes / 60);
    const min = minutes % 60;
    let label = '';

    if (min === 0) {
      label = hr === 1 ? '1 hr' : `${hr} hrs`;
    } else {
      label = `${hr} hr ${min} mins`;
    }

    options.push({ value: String(minutes), label });
  }

  return options;
};

// validateEmails.ts

/**
 * Validates and cleans a comma-separated list of emails.
 *
 * @param rawEmails - The raw string of emails entered by the user.
 * @returns An array of cleaned emails if valid.
 * @throws Error if any email is not valid.
 */
export function validateAndCleanEmails(rawEmails) {
  // Define an email regex pattern (this is a standard pattern; adjust for your requirements)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Split the input by comma, trim each part, and filter out empty strings.
  const emails = rawEmails
    .map((email) => email.trim())
    .filter((email) => email.length > 0);

  // Check every email using the regex; if any fail, throw an error.
  const invalidEmails = emails.filter((email) => !emailRegex.test(email));

  if (invalidEmails.length > 0) {
    throw new Error(`Invalid email(s) detected: ${invalidEmails.join(", ")}`);
  }

  return emails;
}

/**
 * Formats an array of emails into a comma-separated string.
 *
 * @param emails - An array of email strings.
 * @returns A single string with emails separated by a comma and a space.
 */
export function formatEmails(emails) {
  return emails.join(", ");
}

/**
 * Checks if a given date is in the future based on a specified IANA time zone.
 *
 * @param timeZone - A valid IANA time zone from Intl.supportedValuesOf("timeZone").
 * @param inputDate - A date string (ISO format recommended) or a Date object.
 *                    If the date string includes an offset, it will be used.
 * @returns True if the input date is in the future relative to the current time in the specified time zone.
 * @throws Error if the time zone is invalid or the input date is not parsable.
 */
export function isFutureDateInTimeZone(timeZone, inputDate) {
  // Validate the time zone using Intl.supportedValuesOf.
  const supportedTimeZones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [];

  if (supportedTimeZones.length > 0 && !supportedTimeZones.includes(timeZone)) {
    throw new Error(`Invalid time zone: ${timeZone}`);
  }

  // Parse the input date
  let dtInput;
  if (inputDate instanceof Date) {
    dtInput = dayjs(inputDate);
  } else if (typeof inputDate === "string") {
    dtInput = dayjs(inputDate);
  } else {
    throw new Error(`Invalid date input type: ${typeof inputDate}`);
  }

  if (!dtInput.isValid()) {
    throw new Error(`Invalid date input: ${inputDate}`);
  }

  // If input does not have a time zone, apply the provided one
  const inputWithZone = dtInput.isUTC() ? dtInput : dtInput.tz(timeZone);

  const nowInTimeZone = dayjs().tz(timeZone);

  return inputWithZone.valueOf() > nowInTimeZone.valueOf();
}

/**
 * Checks if all emails in the array are unique.
 * All emails are first converted to lowercase to ensure case-insensitive comparison.
 *
 * @param emails - An array of email strings.
 * @returns True if all emails (after converting to lower case) are unique, false otherwise.
 */
export function isEmailsUnique(emails) {
  // Convert each email to lowercase.
  const lowerEmails = emails.map(email => email.toLowerCase());
  // Create a Set from the lowercased emails.
  const uniqueEmails = new Set(lowerEmails);
  return uniqueEmails.size === lowerEmails.length;
}

export function isValuePresent(valueToCheck, list, options = { ignoreCase: true, trim: true }) {
  if (typeof valueToCheck !== "string") return false;

  const normalize = (val) => {
    if (typeof val !== "string") return "";
    let result = val;
    if (options.trim) result = result.trim();
    if (options.ignoreCase) result = result.toLowerCase();
    return result;
  };

  const normalizedSet = new Set(list.map(normalize));
  return normalizedSet.has(normalize(valueToCheck));
}

/**
 * Normalizes timezone names to backend-compatible values
 * @param {string} timezone - IANA timezone name
 * @returns {string} Normalized timezone name
 */
export function normalizeTimezone(timezone) {
  const timezoneMap = {
    'Asia/Kolkata': 'Asia/Calcutta'
  };
  return timezoneMap[timezone] || timezone;
}


/**
 * Parses an S3 URI (bucketName/key…) into its components.
 *
 * @param {string} s3Path - The S3 path, e.g. "my-bucket/path/to/object.json"
 * @returns {{ bucketName: string, key: string }}
 * @throws {Error} If the input is not a valid "bucket/key" S3 path.
 */
export function parseS3Url(s3Path) {
  if (typeof s3Path !== 'string' || s3Path.trim().length === 0) {
    throw new Error('parseS3Path: s3Path must be a non-empty string');
  }

  // Remove any leading "s3://" if provided
  const normalized = s3Path.replace(/^s3:\/\//i, '').trim();

  // Split into bucket and key
  const slashIndex = normalized.indexOf('/');
  if (slashIndex === -1 || slashIndex === normalized.length - 1) {
    throw new Error(
      `parseS3Path: invalid S3 path "${s3Path}". Expected "bucketName/key…"`
    );
  }

  const bucketName = normalized.slice(0, slashIndex);
  const key = normalized.slice(slashIndex + 1);

  return { bucketName, key };
}

/**
 * Fetches a presigned S3 URL and returns its raw text content.
 *
 * @param {string} presignedUrl - A valid presigned S3 GET URL.
 * @returns {Promise<string>} The response body as text.
 * @throws {Error} If the fetch fails or returns a non-2xx status.
 */
export async function fetchAsText(presignedUrl) {
  const res = await fetch(presignedUrl, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
  }
  try {
    return await res.json();
  } catch (err) {
    throw new Error(`JSON parse error: ${err.message}`);
  }
}

export function generate10DigitNumber() {
  const min = 1_000_000_000; // smallest 10-digit number
  const max = 9_999_999_999; // largest 10-digit number
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
export function formatDate(timestamp) {
  return dayjs.unix(timestamp).format("DD-MM-YYYY hh:mm:ss");
}

export function extractAuth0Id(name) {
  return name.split('|')?.[1];
}

export function extractShortSessionIdFromWindow() {
  const url = window.location.href;
  const match = url.match(/\/([0-9a-fA-F\-]{36})$/);
  if (!match) return null;
  return match[1].slice(0, 8);
}

/**
 * Converts a string to Title Case (capitalizing the first letter of each word).
 *
 * @param {string} input - The string to convert.
 * @param {string} [locale=en] - Optional BCP 47 language tag for locale-aware casing.
 * @returns {string} The title-cased string.
 * @throws {TypeError} If the input is not a string.
 */
export function toTitleCase(input, locale = 'en') {
  if (typeof input !== 'string') {
    throw new TypeError(`toTitleCase: expected a string but received ${typeof input}`);
  }

  return input
    .trim()                                      // remove leading/trailing whitespace
    .toLocaleLowerCase(locale)                  // make the whole string lowercase in a locale-aware way
    .replace(/\b\p{L}/gu, char =>               // Find each word-boundary letter (Unicode-aware)
      char.toLocaleUpperCase(locale)            //   and uppercase it in a locale-aware way
    )
    .replace(/\s+/g, ' ');                      // collapse multiple spaces into one
}

export function extractSessionIdFromUrl() {
  const match = window.location.pathname.match(/\/stagesession\/([^\/\?]+)/);
  return match ? match[1] : "";
}

export function formatDuration (seconds) {
    if (!seconds || seconds <= 0) return 'N/A';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

/**
 * Extracts the substring before the first hyphen.
 * @param {string} input - The input string (e.g., "roshan12345-screen").
 * @returns {string} - The extracted prefix before the first hyphen.
 * @throws {TypeError} - If the input is not a string.
 */
export function extractPrefix(input) {
  if (typeof input !== 'string') {
    return "";
  }

  const hyphenIndex = input.indexOf('-screen');

  // If there's no hyphen, return the entire string
  if (hyphenIndex === -1) {
    return input;
  }

  return input.slice(0, hyphenIndex);
}


// Helper to format elapsed time as mm:ss or hh:mm:ss using dayjs
export const formatElapsedTime = (ms) => {
  if (!ms || ms < 0) return "00:00";
  const dur = dayjs.duration(ms);
  const hours = dur.hours();
  const minutes = dur.minutes();
  const seconds = dur.seconds();
  if (dur.asHours() >= 1) {
    // Show hh:mm:ss
    return [
      String(hours).padStart(1, "0"),
      String(minutes).padStart(2, "0"),
      String(seconds).padStart(2, "0"),
    ].join(":");
  }
  // Show mm:ss
  return [
    String(minutes + hours * 60).padStart(2, "0"),
    String(seconds).padStart(2, "0"),
  ].join(":");
};