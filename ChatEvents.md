# Chat Events Documentation

This document describes the custom chat events used in the `Chat` component, including their title, description, payload structure, and notes.

---

## **Message Events**

| Event Name            | Description                                      | Payload / Attributes         |
|-----------------------|--------------------------------------------------|-----------------------------|
| `aws:DELETE_MESSAGE`  | System event for deleting a message.             | `{ MessageId }`             |
| `app:DELETE_BY_USER`  | Deletes all messages by a specific user.         | `{ userId }`                |
| `app:NOTICE`          | Sends a notice to chat or video.                 | `{ messageType, message, title }` |

---

## **Audio/Video & Connection Events**

| Event Name                         | Description                                            | Payload / Attributes           |
|------------------------------------|--------------------------------------------------------|-------------------------------|
| `app:USER_AUDIO_TOGGLE`            | Toggles the audio (mic) for a participant.             | `{ userId }`                  |
| `app:USER_VIDEO_TOGGLE`            | Toggles the video (camera) for a participant.          | `{ userId }`                  |
| `app:AUDIO_VIDEO_CONNECTION_ISSUE` | Indicates a participant has audio/video connection issues. | `{ userId }`              |
| `app:RECORDING_STATUS_CHANGED`     | Indicates that recording status has changed.           | `{ isRecording, userId }`     |

---

## **Stage & Participation Events**

| Event Name                        | Description                                                    | Payload / Attributes         |
|-----------------------------------|----------------------------------------------------------------|-----------------------------|
| `app:INVITE_TO_STAGE`             | Invites a participant to join the stage.                       | `{ userId }`                |
| `app:ACCEPT_INVITE_TO_STAGE`      | A participant accepts the invite to join the stage.            | `{ userId }`                |
| `app:DECLINE_INVITE_TO_STAGE`     | A participant declines the invite to join the stage.           | `{ userId }`                |
| `app:RAISE_HAND_TO_JOIN_STAGE`    | A participant requests to join the stage by raising their hand.| `{ userId }`                |
| `app:LOWER_HAND_TO_JOIN_STAGE`    | A participant withdraws their request to join the stage.       | `{ userId }`                |
| `app:ACCEPT_RAISE_HAND_REQUEST`   | Moderator accepts a participant's hand raise request.          | `{ userId }`                |
| `app:DECLINE_RAISE_HAND_REQUEST`  | Moderator declines a participant's hand raise request.         | `{ userId }`                |
| `app:REMOVE_USER_FROM_STAGE`      | Removes a user from the stage.                                 | `{ removedUsername, sessionId }` |

---

## **User Events**

| Event Name              | Description                               | Payload / Attributes         |
|-------------------------|-------------------------------------------|-----------------------------|
| `app:USER_JOIN`         | A user joins the chat room/session.       | `{ joinedUsername }`        |
| `app:USER_LEAVE`        | A user leaves the chat room/session.      | `{ leftUsername }`          |
| `app:NOTIFY_ALL_USERS`  | Notifies all users of the participant list and stage owner. | `{ participantList, stageOwner }` |
| `app:CLASS_ENDED`       | Indicates the class/session has ended.    | N/A                         |

---

## **Quiz & Poll Events**

| Event Name         | Description                               | Payload / Attributes         |
|--------------------|-------------------------------------------|-----------------------------|
| `app:QUIZ`         | Sends quiz metadata to participants.      | Custom quiz data             |
| `app:END_POLL`     | Ends an active poll.                      | `{ pollData }`               |

---

## **Breakout Events**

| Event Name             | Description                                         | Payload / Attributes         |
|------------------------|-----------------------------------------------------|-----------------------------|
| `app:JOIN_BREAKOUT`    | Joins a breakout session.                           | `{ brParticipants, breakoutSessionId }` |
| `app:LEAVE_BREAKOUT`   | Leaves the breakout session and returns to main session. | N/A                    |

---

## **Screen Share & Whiteboard Events**

| Event Name               | Description                                    | Payload / Attributes         |
|--------------------------|------------------------------------------------|-----------------------------|
| `app:SCREENSHARE_STARTED`| Indicates that screen sharing has started.     | `{ screenSharer }`          |
| `app:SCREENSHARE_STOPPED`| Indicates that screen sharing has stopped.     | N/A                         |
| `app:WHITEBOARD_STARTED` | Indicates that whiteboard sharing has started. | `{ userId, screenSharer }`  |
| `app:WHITEBOARD_STOPPED` | Indicates that whiteboard sharing has stopped. | N/A                         |
| `app:PAGE_CHANGE`        | Changes the active page in whiteboard.         | `{ page }`                  |
| `app:SHARE_WHITEBOARD`   | Shares the whiteboard with participants.       | `{ userId }`                |

---

## **General Hand Raise/Lower Events**

| Event Name         | Description                                         | Payload / Attributes         |
|--------------------|-----------------------------------------------------|-----------------------------|
| `app:LOWER_HAND`   | Participant lowers their hand (general).            | `{ userId }`                |
| `app:RAISE_HAND`   | Participant raises their hand (general).            | `{ userId }`                |

---

## Example Payloads

```json
// app:USER_JOIN
{
  "eventName": "app:USER_JOIN",
  "eventAttributes": {
    "joinedUsername": "john_doe"
  }
}

// app:NOTICE
{
  "eventName": "app:NOTICE",
  "eventAttributes": {
    "messageType": "chat",
    "message": "Welcome to the session!",
    "title": "Announcement"
  }
}

// app:REMOVE_USER_FROM_STAGE
{
  "eventName": "app:REMOVE_USER_FROM_STAGE",
  "eventAttributes": {
    "removedUsername": "jane_doe",
    "sessionId": "abc123"
  }
}
```

---

## Notes

- All events are sent via the `sendEvent` function and should include `sessionId` in `eventAttributes` when possible.
- Most events use `userId` or `username` to identify the target participant.
- List management events (e.g., `app:NOTIFY_ALL_USERS`) use comma-separated values for participant lists.
- Some events (e.g., `app:RAISE_HAND`, `app:LOWER_HAND`) update UI state and may also trigger notifications.
- System events (`aws:*`) are handled internally by Amazon IVS Chat SDK and may not require custom payloads.
