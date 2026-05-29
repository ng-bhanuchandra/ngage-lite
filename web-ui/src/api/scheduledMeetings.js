import { apiBaseUrl, authFetch } from "./utils";

export const createScheduledMeeting = async (payload) =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/createScheduledMeeting`,
    method: "POST",
    body: {
     ...payload
    },
  });

export const getScheduledMeetingsByHost = async () =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/getScheduledMeetingsByHost`,
    method: "GET",
  });

export const getScheduledMeetingsByParticipant = async () =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/getScheduledMeetingsByParticipant`,
    method: "GET",
  });

export const deleteScheduledMeeting = async (meetingId) =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/deleteScheduledMeeting`,
    method: "POST",
    body: { meetingId },
  });

export const updateScheduledMeeting = async (payload) =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/updateScheduledMeeting`,
    method: "POST",
    body: {
      ...payload
    },
  });

export const getScheduledMeeting = async (meetingId, authToken) =>
  await authFetch({
    url: `${apiBaseUrl}/scheduledMeetings/getScheduledMeeting`,
    method: "POST",
    body: { meetingId },
    authToken,
  });
