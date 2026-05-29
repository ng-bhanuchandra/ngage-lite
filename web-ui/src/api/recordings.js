import { apiBaseUrl, authFetch } from "./utils";

export const generatePresignedUrl = async ({bucketName,key,expirySeconds}) => {
  return await authFetch({
    url: `${apiBaseUrl}/generate-presigned-url`, // Pass sessionId as a URL parameter
    method: "POST",
    body: { bucketName,key,expirySeconds },
    headers: {
      "Content-Type": "application/json", // Ensure proper content type for JSON
    },
  });
};


export const getScheduledMeetingBySessionId = async (sessionId, authToken) =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/getScheduledMeetingBySessionId`,
    method: "POST",
    body: { sessionId },
    authToken,
  });

export const searchRecordings = async (
  query,
  filterRecordingsLimit,
  lastEvaluatedKey
) =>
  await authFetch({
    method: "POST",
    url: `${apiBaseUrl}/session/searchRecordingSessions`,
    body: {
      summaryText: query.trim(),
      limit: filterRecordingsLimit,
      lastEvaluatedKey: lastEvaluatedKey ? lastEvaluatedKey : null,
    },
  });

/**
 * Get a presigned S3 PUT URL for video upload.
 * @param {Object} params
 * @param {string} params.bucketName - S3 bucket name
 * @param {string} params.key - S3 object key
 * @param {number} [params.expirySeconds=120] - Expiry in seconds
 * @param {string} [params.contentType] - MIME type of the file
 * @returns {Promise<{presignedUrl: string}>}
 */
export const fetchPresignedUploadUrl = async ({
  bucketName,
  key,
  expirySeconds = 120,
  contentType = "video/mp4",
}) => {
  return await authFetch({
    url: `${apiBaseUrl}/presigned-url`,
    method: "POST",
    body: { bucketName, key, expirySeconds, contentType },
    headers: {
      "Content-Type": "application/json",
    },
  });
};

/**
 * Register a video upload session after S3 upload.
 * @param {Object} params
 * @param {string} params.sessionId
 * @param {string} params.s3Key
 * @param {number} params.videoDuration
 * @param {string} params.sessionType
 * @returns {Promise<Object>}
 */
export const registerUploadedVideo = async ({
  sessionId,
  s3Key,
  videoDuration,
  sessionType,
}) => {
  return await authFetch({
    url: `${apiBaseUrl}/session/uploadVideo`,
    method: "POST",
    body: { sessionId, s3Key, videoDuration, sessionType },
    headers: {
      "Content-Type": "application/json",
    },
  });
};

export const getSessionsByUser = async () =>
  await authFetch({
    method: "POST",
    url: `${apiBaseUrl}/session/getSessionsByUser`,
  });

export const getSessionsByParticipant = async () =>
  authFetch({
    method: "POST",
    url: `${apiBaseUrl}/session/getSessionsByParticipant`,
  });