export const DATE_TIME_IN_PAST_ERROR = "Start date and time must be in the future";
export const DUPLICATE_EMAILS_ERROR = "Duplicate emails found in the participants list";
export const INVALID_EMAILS_ERROR = "Invalid email addresses found in the participants list";
export const FAILED_TO_SCHEDULE_MEETING_ERROR = "Failed to schedule meeting. Please try again later.";
export const STATUS_ENDED="ended"
export const STATUS_SCHEDULED="scheduled"
export const PARTICIPANT_NOT_INVITED="You have not been invited to this meeting. Please reach out to the meeting host."
export const SESSION_TYPE_MEETING="Meeting"
export const ADD_PARTICIPANTS_ERROR="Add Participants to Meeting"
export const PARTICIPANT_GRID_VIEW="grid"
export const PARTICIPANT_LIST_VIEW="list"
export const CHAT_ACTIVE_TAB="chat"
export const PARTICIPANT_ACTIVE_TAB="participants"
export const isOnlineMessage = "You are back online!"
export const offlineMessage = "You are offline. Please check your internet connection."
export const MIN_RELOAD_INTERVAL = 5 * 1000; // 5 seconds

export const rightSideBarTabs = {
  people: "participants",
  chat: "chat",
  pollquiz: "pollquiz",
  livenotes: "notes",
  liveqna: "qna"
}  

export const emptyPollData = {
  question: "",
  options: [
    { id: 1, value: "", votes: 0, selected: false },
    { id: 2, value: "", votes: 0, selected: false },
  ],
  duration: 15,
  totalVotes: 0,
  title: "",
  description: "",
};

// Network Quality Enum Constants
export const NetworkQuality = {
  UNKNOWN: 'unknown',
  VERY_POOR: 'very-poor',
  POOR: 'poor',
  FAIR: 'fair',
  GOOD: 'good',
  EXCELLENT: 'excellent'
};

// Network Connection Type Enum Constants
export const ConnectionType = {
  SLOW_2G: 'slow-2g',
  TWO_G: '2g',
  THREE_G: '3g',
  FOUR_G: '4g',
  FIVE_G: '5g'
};

// Network Quality Levels (for numeric comparisons)
export const NetworkQualityLevels = {
  [NetworkQuality.UNKNOWN]: 0,
  [NetworkQuality.VERY_POOR]: 1,
  [NetworkQuality.POOR]: 2,
  [NetworkQuality.FAIR]: 3,
  [NetworkQuality.GOOD]: 4,
  [NetworkQuality.EXCELLENT]: 5
};

// Participant Role Enum Constants
export const ParticipantRole = {
  TEACHER: 'TEACHER',
  HOST: 'HOST',
  STUDENT: 'STUDENT',
  SCREEN_SHARE: 'SCREEN_SHARE',
  MODERATOR: 'MODERATOR',
  OBSERVER: 'OBSERVER'
};

// Participant Status Enum Constants
export const ParticipantStatus = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MUTED: 'muted',
  CAMERA_OFF: 'camera_off',
  DISCONNECTED: 'disconnected'
};

/**
 * Get numeric level for network quality
 * @param {string} quality - Network quality string
 * @returns {number} Numeric level (0-5)
 */
export const getNetworkQualityLevel = (quality) => {
  return NetworkQualityLevels[quality] || 0;
};

/**
 * Check if participant has teacher/host privileges
 * @param {Object} participant - Participant object
 * @returns {boolean} True if participant is teacher or host
 */
export const hasTeacherPrivileges = (participant) => {
  const isHost = participant?.attributes?.isHost === 'true';
  const role = participant?.attributes?.role;
  return isHost || role === ParticipantRole.TEACHER || role === ParticipantRole.HOST;
};

/**
 * Check if participant is a screen share
 * @param {Object} participant - Participant object  
 * @returns {boolean} True if participant is screen share
 */
export const isScreenShareParticipant = (participant) => {
  return participant?.attributes?.role === ParticipantRole.SCREEN_SHARE;
};  

