import { apiBaseUrl, authFetch } from "./utils";

const controller = new AbortController();
const signal = controller.signal;

export const createStage = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/createStage`,
    method: "POST",
    body: data,
    signal,
  });

export const joinStage = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/joinStage`,
    method: "POST",
    body: data,
    signal,
  });

export const disconnectStage = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/disconnectStage`,
    method: "POST",
    body: data,
    signal,
    keepalive: true,
  });

export const deleteStage = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/deleteStage`,
    method: "POST",
    body: data,
    signal,
  });

export const getActiveStageParticipants = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/getStageParticipants`,
    method: "POST",
    body: data,
    signal,
  });

export const getParticipantConnectionStatus = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/getParticipantStatus`,
    method: "POST",
    body: data,
    signal,
  });

export const getParticipantLogs = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/getParticipantLogs`,
    method: "POST",
    body: data,
    signal,
  });

export const createParticipantToken = async (data) =>
  await authFetch({
    url: `${apiBaseUrl}/stage/createParticipantToken`,
    method: "POST",
    body: data,
    signal,
  });
