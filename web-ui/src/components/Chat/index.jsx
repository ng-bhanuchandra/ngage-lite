// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: MIT-0
import { cn } from "@/lib/utils"
import {
  useEffect,
  useState,
  useRef,
  createRef,
  useContext,
  useCallback,
} from "react";
import Linkify from "linkify-react";
import {
  ChatRoom,
  DeleteMessageRequest,
  DisconnectUserRequest,
  SendMessageRequest,
} from "amazon-ivs-chat-messaging";
import { getChatToken, sendChatEvent } from "../../api/channel";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { StageContext } from "../../providers/StageContext";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { useNavigate, useParams } from "react-router-dom";
import debounce from "../../helper/debounce";
import { Alert, AlertDescription, AlertTitle } from "@/componentsv2/ui/alert";
import { Input } from "@/componentsv2/ui/input";
import { ScrollArea } from "@/componentsv2/ui/scroll-area";
import {
  Frown,
  Trash,
  Reply,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ParticipantList } from "./ParticipantList";
import { getSessionDetails } from "../../api/session";
import { getChatLogs } from "../../api/chat";
import { FEATURES, hasAccess } from "../../constants";
import { Avatar, AvatarFallback } from "../../componentsv2/ui/avatar"
import { extractAuth0Id, toTitleCase } from "../../utils/Helpers";
import { StageLayoutContext } from "../../providers/StageLayoutContext";
import { AnnotationContext } from "../../providers/AnnotationContext";
import { useImperativeHandle, forwardRef } from "react";

import Tooltip from "../Tooltip";
import useDeviceType from "../../hooks/useDeviceType";
import { useAuth } from "../../providers/AuthTokenProvider";
import dayjs from 'dayjs';
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { rightSideBarTabs } from "src/utils/constants";
import PollQuizList from "../PollQuizList";
import { toast } from "sonner"
import { defaultPoll } from "src/providers/PollContext";

dayjs.extend(utc);
dayjs.extend(timezone);

const Chat = forwardRef(
  (
    {
      stageParticipants,
      mode,
      handleLeaveStage,
      handleRemoveStageUser,
      stageJoined,
      handleMetadataInBroadcast = undefined,
      handleScreenShareParticipant = undefined,
      setWhiteboardActive = undefined,
      toggleChatPanel = undefined,
      isParticipantListView = false,
      layout,
      setActiveTab,
      activeTab,
      setChatRoomData,
      setIsModerator,
      setChatSessionDetails,
      setIsRecordingInProgress,
      isSidebarOpen,
      setIsSidebarOpen,
      setActiveTitleTab,
      activeTitleTab,
      audioVideoIssueUsers,
      setAudioVideoIssueUsers,
      setScreenShareAnnotationActive = undefined,
      setTotalParticipantCount = undefined,
    },
    ref
  ) => {
    const { sessionId, setSessionId, role, raiseHandSettings, setRaiseHandSettings, micMuted, cameraActive, isStageOwner: userIsStageOwner } =
      useContext(UserSettingsContext);
    const { authToken, user } = useAuth();
    const { stageRef, moderatorsListRef, pendingJoinStatesRef, setParticipants: setStageParticipants } = useContext(StageContext);
    const { localAudioDeviceError, localVideoDeviceError } = useContext(LocalMediaContext);
    const username = user?.name;
    const userSub = extractAuth0Id(user?.sub);
    const { annotationReceiver, setWhiteboardOwner, setCurrentPage } =
      useContext(AnnotationContext); // TO DO

    const { handleMicMute, handleCameraMute } = useContext(StageLayoutContext);
    let navigate = useNavigate();

    const [moderator, setModerator] = useState(false);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);

    const [chatRoom, setChatRoom] = useState([]);
    const [participants, setParticipants] = useState([]);
    const [chatRoomToken, setChatRoomToken] = useState(
      sessionStorage.getItem("stage-token") || null
    );
    const [showRaiseHandPopup, setShowRaiseHandPopup] = useState(false);
    const [usernameRaisedHand, setUsernameRaisedHand] = useState(null);
    const [handRaised, setHandRaised] = useState(false);
    const [sessionDetails, setSessionDetails] = useState(null);
    const [pendingHandRaisedReqs, setPendingHandRaisedReqs] = useState([]);
    const [showInviteToStage, setShowInviteToStage] = useState(false);
    const [replyToMessage, setReplyToMessage] = useState(null);
    const [privateMessageToUser, setPrivateMessageToUser] = useState(null);
    const [stageOwner, setStageOwner] = useState(null);
    const [moderatorsList, setModeratorsList] = useState([]); // Track all moderators // TO DO
    // const [localStorageSessionId] = useLocalStorage("sessionId");
    const previousRaiseHandUsername = useRef(null);

    const hasDeleteMessageAccess = hasAccess(role, "features", FEATURES.DELETE_MESSAGE);
    const hasReplyMessageAccess = hasAccess(role, "features", FEATURES.REPLY_TO_MESSAGE);
    const hasRemoveParticipantAccess = hasAccess(role, "features", FEATURES.REMOVE_PARTICIPANT)

    const chatRef = createRef();
    const messagesEndRef = createRef();
    const chatMessagesRef = useRef([]);

    useEffect(() => {
      if (setTotalParticipantCount) {
        const filteredStageParticipants = stageParticipants?.filter(
          (each) => each.attributes?.role !== "SCREEN_SHARE"
        );

        const chatOnlyParticipants = participants?.filter(
          (n) => !stageParticipants?.map((s) => s.userId).includes(n)
          ) || [];

        const totalCount = (filteredStageParticipants?.length || 0) + chatOnlyParticipants.length; 
        setTotalParticipantCount(totalCount);
      }
    }, [stageParticipants, participants, setTotalParticipantCount]);

    // const { participants, joinStage } = useStage();
    const handleInviteToStage = useCallback(async () => {
      setShowInviteToStage(true);
    }, []);

    const removeDuplicates = (arr) => {
      return [...new Set(arr)];
    };

    // TO DO: check
    const syncModeratorsListRef = () => {
      if (!moderatorsListRef) return;

      const currentModerators = moderatorsListRef.current || [];
      const newModerators = [...moderatorsList];

      const isDifferent = currentModerators.length !== newModerators.length ||
        currentModerators.some(moderator => !newModerators.includes(moderator));

      if (isDifferent) {
        moderatorsListRef.current = newModerators;
      }
    };

    // TO DO: check
    useEffect(() => {
      if (userIsStageOwner && username && moderatorsListRef) {
        const currentModerators = moderatorsListRef.current || [];
        if (!currentModerators.includes(username)) {
          moderatorsListRef.current = [...currentModerators, username];
        }
      }
    }, [userIsStageOwner, username, moderatorsListRef]);

    // TO DO: check
    useEffect(() => {
      syncModeratorsListRef();
      if (stageRef?.current && typeof stageRef.current.refreshStrategy === 'function') {
        stageRef.current.refreshStrategy();
      }
    }, [moderatorsList, stageRef]);

    const debouncedLeaveStage = debounce(handleLeaveStage, 5000);

    const tokenProvider = async (chatRoomOwner, isModerator, avatarUrl) => {
      // const uuid = uuidv4();
      // const permissions = ["SEND_MESSAGE", "VIEW_MESSAGE"];

      // backend work
      // const data = {
      //   arn: config.CHAT_ROOM_ID, // get from session ID
      //   userId: `${chatRoomOwner}.${uuid}`, // get from decode jwt token
      //   attributes: {
      //     username: `${chatRoomOwner}`, // get from decode jwt token
      //     // avatar: `${avatarUrl.src}`, // ignore
      //   },
      //   capabilities: permissions,
      // };

      var token;
      try {
        const { result } = await getChatToken(chatRoomOwner, isModerator); // get from session ID
        token = {
          token: result.token,
          sessionExpirationTime: new Date(result.sessionExpirationTime),
          tokenExpirationTime: new Date(result.tokenExpirationTime),
        };
        setChatRoomToken(token?.token);
        // handleUserJoin moved to "connect" event listener to avoid race condition
        // joinStage(token);
      } catch (error) {
        console.error("Error:", error);
      }

      return token;
    };

    // // Fetches a chat token
    // const tokenProvider = async (chatRoomOwner, isModerator, avatarUrl) => {
    //   const uuid = uuidv4();
    //   const permissions = isModerator
    //     ? ["SEND_MESSAGE", "DELETE_MESSAGE", "DISCONNECT_USER"]
    //     : ["SEND_MESSAGE"];

    //   const data = {
    //     arn: config.CHAT_ROOM_ID,
    //     userId: `${chatRoomOwner}.${uuid}`,
    //     attributes: {
    //       username: `${chatRoomOwner}`,
    //       avatar: `${avatarUrl.src}`,
    //     },
    //     capabilities: permissions,
    //   };

    //   var token;
    //   try {
    //     // const response = ""; //await axios.post(`${config.API_URL}/auth`, data);
    //     const response = requestChatToken("Student2");
    //     token = {
    //       token: response.data.token,
    //       sessionExpirationTime: new Date(response.data.sessionExpirationTime),
    //       tokenExpirationTime: new Date(response.data.tokenExpirationTime),
    //     };
    //     setChatRoomToken(token?.token);
    //     handleUserJoin(chatRoomOwner);
    //     // joinStage(token);
    //   } catch (error) {
    //     console.error("Error:", error);
    //   }

    //   return token;
    // };

    const params = useParams();
    const currentSessionId = params?.sessionId || sessionId;
    const enterChatRoom = (chatRoomArn, isModerator = false, avatarUrl) => {
      // Set application state
      // setUsername(chatRoomOwner);

      setModerator(isModerator);
      setIsModerator(isModerator);

      if (isModerator && username) {
        setModeratorsList(prevModerators => {
          if (!prevModerators.includes(username)) {
            return [...prevModerators, username];
          }
          return prevModerators;
        });
      }

      // Instantiate a chat room
      const room = new ChatRoom({
        regionOrUrl: import.meta.env.VITE_CHAT_REGION || "us-east-1",
        maxReconnectAttempts: 3,
        tokenProvider: () => tokenProvider(chatRoomArn, isModerator, avatarUrl),
      });
      setChatRoom(room);
      setChatRoomData(room);

      // Connect to the chat room
      room.connect();
    };

    useEffect(() => {
      if (!sessionDetails) {
        return;
      }
      enterChatRoom(
        sessionDetails?.chatRoomArn,
        sessionDetails?.username === userSub
      );
    }, [sessionDetails, authToken]);

    // Sync annotation state for late joiners
    useEffect(() => {
      if (!currentSessionId || !setScreenShareAnnotationActive) {
        return;
      }

      const syncAnnotationStateFromHistory = async () => {
        try {
          const chatLogsResponse = await getChatLogs(currentSessionId);
          if (!chatLogsResponse?.result) {
            return;
          }

          const chatEventsArray = Object.values(chatLogsResponse?.result?.events);

          // Look for annotation-related events in history
          const annotationStartedEvents = chatEventsArray.filter(e => 
            e.type === 'EVENT' && 
            e.payload?.EventName === 'app:SCREENSHARE_WITH_ANNOTATION_STARTED'
          );

          const annotationStoppedEvents = chatEventsArray.filter(e => 
            e.type === 'EVENT' && 
            e.payload?.EventName === 'app:SCREENSHARE_WITH_ANNOTATION_STOPPED'
          );

          // Get the most recent annotation event
          const lastAnnotationStarted = annotationStartedEvents.length
            ? annotationStartedEvents.at(-1)
            : null;

          const lastAnnotationStopped = annotationStoppedEvents.length
            ? annotationStoppedEvents.at(-1)
            : null;

          // Determine if annotations are currently active
          const annotationsActive = lastAnnotationStarted && 
            (!lastAnnotationStopped ||
             new Date(lastAnnotationStarted.payload.SendTime) > new Date(lastAnnotationStopped.payload.SendTime));

          if (annotationsActive) {
            setScreenShareAnnotationActive(true);
          }
        } catch (error) {
          console.error('[STATE_SYNC] Error syncing annotation state:', error);
        }
      };

      // Delay sync slightly to allow chat room to be fully initialized
      const timer = setTimeout(() => {
        syncAnnotationStateFromHistory();
      }, 500);

      return () => clearTimeout(timer);
    }, [currentSessionId, setScreenShareAnnotationActive]);

    useEffect(() => {
      if (!currentSessionId) {
        return;
      }
      const getData = async () => {
        const sessionDetailsResponse = await getSessionDetails(
          currentSessionId
        );
        setSessionDetails(sessionDetailsResponse?.result);
        setChatSessionDetails(sessionDetailsResponse?.result);

        // To get chat history
        const chatLogsResponse = await getChatLogs(currentSessionId);

        if (!!chatLogsResponse?.result) {
          const chatEventsArray = Object.values(
            chatLogsResponse?.result?.events
          );

          // To filter out deleted messages from chat history
          const deletedMessageIds = chatEventsArray
            ?.filter?.(
              (e) =>
                e.type === "EVENT" &&
                e.payload.EventName === "aws:DELETE_MESSAGE"
            )
            .map((m) => m.payload.Attributes.MessageId);

          setMessages(
            chatEventsArray
              ?.filter?.(
                (e) =>
                  e.type === "MESSAGE" &&
                  !deletedMessageIds.includes(e.payload.Id) &&
                  e.payload?.Attributes?.type !== "app:Annotations"
              )
              .map?.((m) => ({
                type: "MESSAGE",
                timestamp: m.payload.SendTime,
                username: m.payload.Sender.UserId,
                userId: m.payload.Sender.UserId,
                avatar: "",
                message: m.payload.Content,
                attributes: m.payload.Attributes,
                messageId: m.payload.Id,
              }))
          );

          // To set participant list from chat history
          const tempParticipantList = chatEventsArray
            ?.filter?.(
              (e) =>
                e.type === "EVENT" &&
                e.payload.EventName === "app:NOTIFY_ALL_USERS"
            )
            ?.slice(-1)
            ?.pop()?.payload?.Attributes?.participantList;
          notifyAllUsers(tempParticipantList);

          // To set screenSharer from chat history
          const screenSharer = chatEventsArray
            ?.filter?.(
              (e) =>
                e.type === "EVENT" &&
                e.payload.EventName === "app:SCREENSHARE_STARTED"
            )
            ?.slice(-1)
            ?.pop()?.payload?.Attributes?.screenSharer;
          handleScreenShareParticipant &&
            handleScreenShareParticipant(screenSharer);
        }
      };
      getData();
    }, [currentSessionId]);

    useEffect(() => {
      // If chat room listeners are not available, do not continue
      if (!chatRoom.addListener) {
        return;
      }

      const unsubscribeOnConnected = chatRoom.addListener("connect", () => {
        // Connected to the chat room.
        renderConnect();
      });

      const unsubscribeOnDisconnected = chatRoom.addListener(
        "disconnect",
        (reason) => {
          handleUserLeave(username);
          // Disconnected from the chat room.
        }
      );

      const unsubscribeOnUserDisconnect = chatRoom.addListener(
        "userDisconnect",
        (disconnectUserEvent) => {
          handleUserLeave(username);
          /* Example event payload:
           * {
           *   id: "AYk6xKitV4On",
           *   userId": "R1BLTDN84zEO",
           *   reason": "Spam",
           *   sendTime": new Date("2022-10-11T12:56:41.113Z"),
           *   requestId": "b379050a-2324-497b-9604-575cb5a9c5cd",
           *   attributes": { UserId: "R1BLTDN84zEO", Reason: "Spam" }
           * }
           */
          renderDisconnect(disconnectUserEvent.reason);
        }
      );

      const unsubscribeOnConnecting = chatRoom.addListener("connecting", () => {
      });

      const unsubscribeOnConnect = chatRoom.addListener("connect", () => {
        // Send USER_JOIN after connection is established (prevents race condition)
        handleUserJoin(username);
      });

      const unsubscribeOnMessageReceived = chatRoom.addListener(
        "message",
        (message) => {
          // Received a message
          const messageType = message.attributes?.message_type || "MESSAGE";
          switch (messageType) {
            case "STICKER":
              handleSticker(message);
              break;
            default:
              handleMessage(message);
              break;
          }
        }
      );

      const unsubscribeOnEventReceived = chatRoom.addListener(
        "event",
        (event) => {
          // Received an event
          handleEvent(event, participants);
        }
      );

      const unsubscribeOnMessageDeleted = chatRoom.addListener(
        "messageDelete",
        (deleteEvent) => {
          // Received message delete event
          const messageIdToDelete = deleteEvent.messageId;
          setMessages((prevState) => {
            // Remove message that matches the MessageID to delete
            const newState = prevState.filter(
              (item) => item.messageId !== messageIdToDelete
            );
            return newState;
          });
        }
      );

      return () => {
        unsubscribeOnConnected();
        unsubscribeOnDisconnected();
        unsubscribeOnUserDisconnect();
        unsubscribeOnConnecting();
        unsubscribeOnConnect();
        unsubscribeOnMessageReceived();
        unsubscribeOnEventReceived();
        unsubscribeOnMessageDeleted();
      };
    }, [chatRoom, participants, annotationReceiver, activeTitleTab, activeTab, isSidebarOpen]);

    // useEffect(() => {
    //   const scrollToBottom = () => {
    //     messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    //   };
    //   scrollToBottom();
    // });

    useEffect(() => {
      previousRaiseHandUsername.current = usernameRaisedHand;
    }, [usernameRaisedHand]);

    // Handlers
    const handleError = (data) => {
      const username = "";
      const userId = "";
      const avatar = "";
      const message = `${data.errorCode === 404 ? "Chat has ended" : "Error sending message"
      }`;
      const messageId = "";
      const timestamp = `${Date.now()}`;

      const newMessage = {
        type: "ERROR",
        timestamp,
        username,
        userId,
        avatar,
        message,
        messageId,
      };

      setMessages((prevState) => {
        return [...prevState, newMessage];
      });
    };

    const handleMessage = useCallback(
      (data) => {
        const senderUsername = data.sender.attributes.displayName;
        const senderUserId = data.sender.userId;
        const avatar = data.sender.attributes.avatar;
        const message = data.content;
        const messageId = data.id;
        const timestamp = data.sendTime;
        const attributes = data.attributes;

        // Check if this message is from the current user by comparing displayName in attributes
        const isCurrentUserMessage = attributes?.displayName === username;

        if (attributes?.type === "app:Annotations") {
          annotationReceiver(message);
        } else if (
          !attributes ||
          !attributes?.privateMessageToUser ||
          attributes?.privateMessageToUser === username ||
          username === senderUsername ||
          isCurrentUserMessage
        ) {
          //if it is a private message, display only to the sender and only to the receiver
          const newMessage = {
            type: "MESSAGE",
            timestamp,
            username: senderUsername,
            userId: senderUserId,
            avatar,
            message,
            messageId,
            attributes,
          };

          setMessages((prevState) => {
            return [...prevState, newMessage];
          });

          if (document.fullscreenElement || activeTab !== rightSideBarTabs.chat || !isSidebarOpen) {
            toast.message(
              `✉️ You have received a new message from ${attributes.displayName}.`,
              {
                action: {
                  label: "View",
                  onClick: () => {
                    if (document.fullscreenElement) {
                      document.exitFullscreen().then(() => {
                        setActiveTab(rightSideBarTabs.chat);
                        setIsSidebarOpen(true);
                      });
                    } else {
                      setActiveTab(rightSideBarTabs.chat);
                      setIsSidebarOpen(true);
                    }
                  },
                },
              }
            );
          }
        }
      },
      [annotationReceiver, activeTab, isSidebarOpen]
    );

    const raiseHand = (event) => {
      const username = event?.attributes?.userId;
      setRaiseHandSettings(prevSettings => ({
        ...prevSettings,
        raisedHands: [...prevSettings?.raisedHands, username]
      }));
    }

    const lowerHand = (event) => {
      const username = event?.attributes?.userId;
      setRaiseHandSettings(prevSettings => ({
        ...prevSettings,
        raisedHands: prevSettings?.raisedHands.filter((e) => e !== username)
      }));
    }

    const lowerParticipantHand = async (userId) => {
      const eventPayload = {
        eventName: "app:LOWER_HAND",
        eventAttributes: {
          userId: userId, // sending the username as part of event attribute
        },
        roomId: sessionDetails?.chatRoomArn
      };
      try {
        const response = await sendChatEvent(eventPayload);
        return response;
      } catch (error) {
        console.error("Error sending raise hand event", error);
      }
    };

    const handleEvent = async (event, participants) => {
      const { eventName, attributes } = event;
      const {
        userId = undefined,
        joinedUsername = undefined,
        participantList = undefined,
        leftUsername = undefined,
        removedUsername = undefined,
        screenSharer = undefined,
        brParticipants = undefined,
        breakoutSessionId = undefined,
        messageType = undefined,
        message = undefined,
        title = undefined,
        micOn = undefined,
        camOn = undefined,
        question = undefined,
        duration = undefined,
        options = undefined,
        totalVotes = undefined,
      } = attributes;
      switch (eventName) {
        case "aws:DELETE_MESSAGE":
          // Ignore system delete message events, as they are handled
          // by the messageDelete listener on the room.
          break;
        case "app:DELETE_BY_USER":
          const userIdToDelete = event.attributes.userId;
          setMessages((prevState) => {
            // Remove message that matches the MessageID to delete
            const newState = prevState.filter(
              (item) => item.userId !== userIdToDelete
            );
            return newState;
          });
          break;
        case "app:USER_AUDIO_TOGGLE":
          if (username === userId && !userIsStageOwner && attributes?.hostInitiated === "true") {
            await handleMicMute(true); // Skip event sending to prevent infinite loop
          }
          // Sync toggle state to stageParticipants for remote users so
          // the SDK's handleParticipantMuteChange preservation logic sees
          // the correct authoritative value from the chat event.
          if (userId !== username && setStageParticipants) {
            const toggleIsMuted = attributes?.isMuted === "true";
            const toggleIsHost = attributes?.hostInitiated === "true";
            // Self-toggle sends the NEW muted state; host-toggle sends
            // the CURRENT state (before toggle) so we invert it.
            const newAudioMuted = toggleIsHost ? !toggleIsMuted : toggleIsMuted;
            setStageParticipants((prev) => prev.map((p) => {
                if (p.userId === userId || p.attributes?.username === userId) {
                  return { ...p, audioMuted: newAudioMuted };
                }
                return p;
            }));
          }
          break;
        case "app:USER_VIDEO_TOGGLE":
          if (username === userId && !userIsStageOwner && attributes?.hostInitiated === "true") {
            await handleCameraMute(true);
          }
          // Sync toggle state to stageParticipants for remote users so
          // the SDK's handleParticipantMuteChange preservation logic sees
          // the correct authoritative value from the chat event.
          if (userId !== username && setStageParticipants) {
            const toggleIsCameraOff = attributes?.isCameraOff === "true";
            setStageParticipants((prev) => prev.map((p) => {
                if (p.userId === userId || p.attributes?.username === userId) {
                  return { ...p, videoStopped: toggleIsCameraOff };
                }
                return p;
            }));
          }
          break;
        case "app:INVITE_TO_STAGE":
          if (username === userId) {
            handleInviteToStage();
          }
          break;
        case "app:ACCEPT_INVITE_TO_STAGE":
          if (moderator) {
            renderAcceptedInviteMod(userId);
          }
          break;
        case "app:DECLINE_INVITE_TO_STAGE":
          if (moderator) {
            renderDeclinedInviteMod(userId);
          }
          break;
        case "app:RAISE_HAND_TO_JOIN_STAGE":
          if (moderator) {
            setPendingHandRaisedReqs((curr) => [...new Set([...curr, userId])]);
          }
          break;
        case "app:LOWER_HAND_TO_JOIN_STAGE":
          if (moderator) {
            setPendingHandRaisedReqs((curr) =>
              curr.filter((c) => c !== userId)
            );
          }
          break;
        case "app:ACCEPT_RAISE_HAND_REQUEST":
          if (username === userId) {
            renderAcceptedHandRaise();
          }
          break;
        case "app:DECLINE_RAISE_HAND_REQUEST":
          if (username === userId) {
            renderDeclinedHandRaise();
          }
          break;
        case "app:CLASS_ENDED":
          if (!moderator) {
            toast.message("Class Ended", {
              description:
                "The class has been officially concluded by the instructor, and all participants will be automatically exited from the session.",
            });
            debouncedLeaveStage();
          }
          break;

        case "app:USER_JOIN":
          // Clear stale audioVideoIssueUsers entry when a user rejoins
          // with no device errors (e.g. after granting permissions & reloading).
          // If the join event carries errors, the entry will be re-added by
          // the AUDIO_VIDEO_CONNECTION_ISSUE event that follows.
          if (setAudioVideoIssueUsers && joinedUsername) {
            const joinAudioErr = attributes.hasAudioError === "true";
            const joinVideoErr = attributes.hasVideoError === "true";
            if (!joinAudioErr && !joinVideoErr) {
              setAudioVideoIssueUsers((prev) => prev.filter(u => u.userId !== joinedUsername));
            }
          }

          if (moderator) {
            let list = [];
            const tempList = participants;
            if (participants) {
              if (!tempList.includes(joinedUsername)) {
                setParticipants([...tempList, joinedUsername]);
                list = [...tempList, joinedUsername];
              } else {
                list = tempList; // User already in list
              }
            } else {
              setParticipants([joinedUsername]);
              list = [joinedUsername];
            }
            notifyAllUsers(list);
          } else {
            if (joinedUsername && !participants.includes(joinedUsername)) {
              setParticipants(prev => [...prev, joinedUsername]);
            }
            // Non-host: also track device errors in participantsMetaRef so
            // NOTIFY_ALL_USERS and ParticipantPagination filters work.
            // if (joinedUsername) {
            //   const joinAudioErr = attributes.hasAudioError === "true";
            //   const joinVideoErr = attributes.hasVideoError === "true";
            //   const existingIssue = audioVideoIssueUsers?.find(u => u.userId === joinedUsername);
            //   updateParticipantMeta(joinedUsername, {
            //     hasAudioError: joinAudioErr || !!existingIssue?.hasAudioError,
            //     hasVideoError: joinVideoErr || !!existingIssue?.hasVideoError,
            //   });
            // }
          }

          // Sync the joining user's mic/cam state to stageParticipants so
          // the video tile and participant list icons reflect the correct
          // initial state (the IVS SDK may report videoStopped=false even
          // when the user joined with their camera off).
          if (joinedUsername && joinedUsername !== username) {
            const isMicOff = micOn === "false" || micOn === false;
            const isCamOff = camOn === "false" || camOn === false;

            // Always store the joining user's declared mic/cam state in
            // pendingJoinStatesRef so handleParticipantJoin (and later
            // handleMediaAdded) can apply the correct values instead of
            // relying on the SDK's raw audioMuted/videoStopped which may
            // differ from the app-level state.
            if (pendingJoinStatesRef) {
              pendingJoinStatesRef.current.set(joinedUsername, {
                audioMuted: isMicOff,
                videoStopped: isCamOff,
                ts: Date.now(),
              });
            }

            if (isMicOff || isCamOff) {
              const applyJoinState = () => {
                if (setStageParticipants) {
                  setStageParticipants((prev) => {
                    const found = prev.some(
                      (p) => p.userId === joinedUsername || p.attributes?.username === joinedUsername
                    );
                    if (!found) return prev; // participant not in stage yet
                    return prev.map((p) => {
                      if (p.userId === joinedUsername || p.attributes?.username === joinedUsername) {
                        return {
                          ...p,
                          ...(isMicOff ? { audioMuted: true } : {}),
                          ...(isCamOff ? { videoStopped: true } : {}),
                        };
                      }
                      return p;
                    });
                  });
                }
              };
              // Apply immediately and also after a short delay (the SDK
              // participant may arrive after the chat event).
              applyJoinState();
              setTimeout(applyJoinState, 1500);
            }
          }

          // Resend device issue event if current user has errors (so new joiners see it)
          if ((localAudioDeviceError || localVideoDeviceError) && joinedUsername !== username) {
            sendEvent({
              eventName: "app:AUDIO_VIDEO_CONNECTION_ISSUE",
              eventAttributes: {
                userId: username,
                hasAudioError: String(!!localAudioDeviceError),
                hasVideoError: String(!!localVideoDeviceError),
              },
            });
          }
          break;

        case "app:USER_LEAVE":
          setParticipants((prevParticipants) => {
            const tempList = prevParticipants.filter(
              (item) => item !== leftUsername
            );

            if (moderator) {
              notifyAllUsers(tempList);
            }

            return tempList;
          });

          // Always update stageParticipants when a user leaves
          // Don't depend on stageRef.current as it may be null during cleanup
          if (setStageParticipants) {
            setStageParticipants((prevStageParticipants) => {
              const updated = prevStageParticipants.filter(p => p.userId !== leftUsername);
              return updated;
            });
          }

          // Clean up audioVideoIssueUsers for the leaving participant
          if (setAudioVideoIssueUsers) {
            setAudioVideoIssueUsers((prev) => prev.filter(u => u.userId !== leftUsername));
          }
          if (leftUsername) {
            setRaiseHandSettings(prevSettings => ({
              ...prevSettings,
              raisedHands: prevSettings.raisedHands.filter(u => u !== leftUsername)
            }));
          }
          break;
        case "app:NOTIFY_ALL_USERS":
          const list =
            participantList.length > 0 ? participantList.split(",") : [];
          const newParticipantsList = removeDuplicates(list) || [];

          if (userIsStageOwner) {
            const currentParticipants = participants || [];
            const joinedUsers = newParticipantsList.filter(user => !currentParticipants.includes(user));
            const leftUsers = currentParticipants.filter(user => !newParticipantsList.includes(user));
          }

          setParticipants(newParticipantsList);
          setStageOwner(event.attributes.stageOwner);

          // Apply device states from host so ALL users (including late
          // joiners and users who aren't subscribed to every participant)
          // see correct cam/mic icons in the participant list.
          if (!userIsStageOwner && event.attributes.deviceStates) {
            try {
              const deviceStates = JSON.parse(event.attributes.deviceStates);
              Object.entries(deviceStates).forEach(([userId, state]) => {
                if (userId === username) return; // skip self
                const isMicOff = state.micOn === false;
                const isCamOff = state.camOn === false;
                // Populate pendingJoinStatesRef so handleMediaAdded picks
                // up the correct state if/when the SDK subscribes later.
                if (pendingJoinStatesRef) {
                  pendingJoinStatesRef.current.set(userId, {
                    audioMuted: isMicOff,
                    videoStopped: isCamOff,
                    ts: Date.now(),
                  });
                }
              });

              // Single setStageParticipants call: update existing + add
              // missing participants so the SDK's maxSpeakers limit
              // doesn't leave users out of the participant list.
              if (setStageParticipants) {
                setStageParticipants((prev) => {
                  const updated = prev.map((p) => {
                    const uid = p.userId || p.attributes?.username;
                    const state = deviceStates[uid];
                    if (state && uid !== username) {
                      return {
                        ...p,
                        audioMuted: state.micOn === false,
                        videoStopped: state.camOn === false,
                      };
                    }
                    return p;
                  });

                  // Add participants that the SDK never subscribed to
                  const existingIds = new Set(
                    updated.map((p) => p.userId).filter(Boolean)
                  );
                  const toAdd = Object.entries(deviceStates)
                    .filter(([uid]) => {
                      if (uid === username || existingIds.has(uid)) return false;
                      // Don't add users with both device errors — they have
                      // no publishable streams and would be empty tiles.
                      const meta = participantsMetaRef?.current?.[uid];
                      if (meta?.hasAudioError && meta?.hasVideoError) return false;
                      return true;
                    })
                    .map(([uid, state]) => ({
                      userId: uid,
                      id: uid,
                      attributes: { username: uid },
                      streams: [],
                      audioMuted: state.micOn === false,
                      videoStopped: state.camOn === false,
                    }));

                  return toAdd.length > 0 ? [...updated, ...toAdd] : updated;
                });
              }
            } catch (e) {
              console.warn('[NOTIFY_ALL_USERS] Failed to parse deviceStates:', e);
            }
          }
          break;
        case "app:NOTICE":
          if (messageType === "chat") {
            renderNotice({ message, title });
          }
          if (messageType === "video") {
            handleMetadataInBroadcast &&
              handleMetadataInBroadcast(event, participants);
          }
          break;
        case "app:QUIZ":
          handleMetadataInBroadcast &&
            handleMetadataInBroadcast(event, participants);
          break;
        case "app:REMOVE_USER_FROM_STAGE":
          if (username === removedUsername && !moderator) {
            removeUser(removedUsername);
          }
          break;
        case "app:SCREENSHARE_STARTED":
          handleScreenShareParticipant(screenSharer);
          if (activeTitleTab === "whiteboard") {
            setActiveTitleTab("stream");
          }
          break;
        case "app:SCREENSHARE_STOPPED":
          handleScreenShareParticipant();
          break;
        case "app:SCREENSHARE_WITH_ANNOTATION_STARTED":
          console.log('[EVENT_HANDLER] Received SCREENSHARE_WITH_ANNOTATION_STARTED event');
          handleScreenShareParticipant(screenSharer);
          if (setScreenShareAnnotationActive) {
            console.log('[EVENT_HANDLER] Setting annotation active = true');
            setScreenShareAnnotationActive(true);
          }
          if(activeTitleTab === "whiteboard"){
            setActiveTitleTab("stream");
          }
          break;
        case "app:SCREENSHARE_WITH_ANNOTATION_STOPPED":
          console.log('[EVENT_HANDLER] Received SCREENSHARE_WITH_ANNOTATION_STOPPED event');
          handleScreenShareParticipant();
          if (setScreenShareAnnotationActive) {
            console.log('[EVENT_HANDLER] Setting annotation active = false');
            setScreenShareAnnotationActive(false);
          }
          break;

        case "app:WHITEBOARD_STARTED":
          setWhiteboardActive(true);
          setWhiteboardOwner(event.attributes.userId);
          handleScreenShareParticipant(screenSharer);

          break;
        case "app:WHITEBOARD_STOPPED":
          setWhiteboardActive(false);
          setWhiteboardOwner(null);
          handleScreenShareParticipant();

          break;
        case "app:PAGE_CHANGE":
          setCurrentPage(event.attributes.page);
          break;
        case "app:SHARE_WHITEBOARD":
          if (activeTitleTab !== "whiteboard") {
            setTimeout(() => {
              setActiveTitleTab("whiteboard");
            }, 500)
            toast.message("Whiteboard Shared", {
              description: `${event.attributes.userId} has shared the whiteboard.`,
            });
          }
          break;
        case "app:LOWER_HAND":
          if (username === userId) {
            setRaiseHandSettings({ ...raiseHandSettings, handRaise: false });
          }
          lowerHand(event);
          break;
        case "app:RAISE_HAND":
          raiseHand(event);
          if (
            moderator &&
            (document.fullscreenElement || activeTab !== rightSideBarTabs.people || !isSidebarOpen)
          ) {
            toast.message(`👋 ${event.attributes.userId} has raised hand.`, {
              action: {
                label: "View",
                onClick: () => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen().then(() => {
                      setActiveTab(rightSideBarTabs.people);
                      setIsSidebarOpen(true);
                    });
                  } else {
                    setActiveTab(rightSideBarTabs.people);
                    setIsSidebarOpen(true);
                  }
                },
              },
            });
          }
          break;
        case "app:AUDIO_VIDEO_CONNECTION_ISSUE":
          // Track audio/video issues for ALL participants (not just moderator)
          const hasAudioError = attributes.hasAudioError === "true";
          const hasVideoError = attributes.hasVideoError === "true";
          const hasBothErrors = hasAudioError && hasVideoError;

          setAudioVideoIssueUsers((prev) => {
            const existing = prev.find((u) => u.userId === userId);
            if (existing) {
              // Update existing entry with latest error flags
              return prev.map((u) => u.userId === userId ? {
                      ...u,
                      hasAudioError,
                      hasVideoError,
                      audioVideoIssue: hasBothErrors,
              } : u);
            }
            return [...prev, { 
                userId: userId,
                audioVideoIssue: hasBothErrors,
                hasAudioError,
                hasVideoError,
                audioMuted: false,
                videoMuted: false,
              attributes: { username: userId } 
            }];
          });

          if (
            moderator
          ) {
            // Just notify moderator - user will handle conversion themselves
            const isUserOnStage = stageParticipants?.some(
              (p) => p.userId === userId || p.attributes?.username === userId
            );

            const issueDescription = hasBothErrors
              ? "Audio & Video"
              : hasAudioError ? "Audio" : "Video";

            toast.message(`🔴 ${userId} has ${issueDescription} Connection Issue.`, {
                description: `User has ${issueDescription.toLowerCase()} device issue. Treated as ${hasAudioError ? "mic off" : ""}${hasBothErrors ? " & " : ""}${hasVideoError ? "cam off" : ""} in stage layout.`,
                action: {
                  label: "Chat",
                  onClick: () => {
                    if (document.fullscreenElement) {
                      document.exitFullscreen().then(() => {
                        setActiveTab(rightSideBarTabs.chat);
                        setIsSidebarOpen(true);
                      });
                    } else {
                      setActiveTab(rightSideBarTabs.chat);
                      setIsSidebarOpen(true);
                    }
                  },
                },
            });
          }

          // Affected user handles their own conversion
          if (username === userId && !moderator && stageJoined) {
            if (hasBothErrors) {
              toast.info("Device Access Issues", {
                description: "Camera and microphone access denied. You're in viewer mode. You can still watch and participate in chat.",
              });
            } else {
              const workingDevice = hasAudioError ? "camera" : "microphone";
              toast.info("Partial Device Issue", {
                description: `${hasAudioError ? "Microphone" : "Camera"} access denied. You can still participate with your ${workingDevice}.`,
              });
            }
          }
          break;
        case "app:RECORDING_STATUS_CHANGED":
          const isRecording = attributes.isRecording === "true" || attributes.isRecording === true;
          const recordingUser = attributes.userId;
          setIsRecordingInProgress(Boolean(isRecording));
          toast.message(
            isRecording ? "Recording Started" : "Recording Stopped",
            {
              description: isRecording
                ? `${recordingUser} has started recording this session.`
                : `Recording has been stopped by ${recordingUser}.`,
            }
          );
          break;
        default:
          console.info("Unhandled event received:", event);
      }
    };

    const handlePrivateMessage = (toUserId) => {
      setActiveTab("chat");
      setPrivateMessageToUser(toUserId);
    };

    useEffect(() => {
      scrollToBottom();
    }, [replyToMessage, messages, activeTab]);

    const handleChange = (e) => {
      setMessage(e.target.value);
    };

    const scrollToBottom = () => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleKeyDown = (e) => {
      if (e.key === "Enter") {
        if (message) {
          sendMessage(message);
          setMessage("");
        }
      }
    };

    const handleUserJoin = async (username) => {
      try {
        let micOn = typeof micMuted === 'boolean' ? !micMuted : undefined;
        let camOn = typeof cameraActive === 'boolean' ? !!cameraActive : undefined;

        // If device errors are already detected, override the declared
        // mic/cam state so the host gets the correct values atomically.
        if (localAudioDeviceError) micOn = false;
        if (localVideoDeviceError) camOn = false;

        const eventAttrs = { joinedUsername: username };
        if (typeof micOn !== 'undefined') eventAttrs.camOn = String(camOn);
        if (typeof micOn !== 'undefined') eventAttrs.micOn = String(micOn);
        eventAttrs.hasAudioError = String(!!localAudioDeviceError);
        eventAttrs.hasVideoError = String(!!localVideoDeviceError);

        const response = await sendEvent({
          eventName: "app:USER_JOIN",
          eventAttributes: eventAttrs,
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const handleUserLeave = async (username) => {
      const role = participants.find(
        (participant) => participant.username === username
      );
      if (role === "SCREEN_SHARE") return;
      try {
        const response = await sendEvent({
          eventName: "app:USER_LEAVE",
          eventAttributes: {
            leftUsername: username,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const notifyAllUsers = async (list) => {
      try {
        // Build per-participant device state map from host's participantMeta
        // so late joiners (and users who haven't subscribed to all
        // participants) learn cam/mic state of everyone on stage.
        const deviceStates = {};
        if (participantsMetaRef?.current) {
          list.forEach(userId => {
            const meta = participantsMetaRef.current[userId];
            if (meta) {
              deviceStates[userId] = { micOn: !!meta.micOn, camOn: !!meta.camOn };
            }
          });
        }
        const attrs = {
          participantList: list.join(","),
          stageOwner: username,
        };
        if (Object.keys(deviceStates).length > 0) {
          attrs.deviceStates = JSON.stringify(deviceStates);
        }
        const response = await sendEvent({
          eventName: "app:NOTIFY_ALL_USERS",
          eventAttributes: attrs,
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const deleteMessageByUserId = async (userId) => {
      // Send a delete event
      try {
        const response = await sendEvent({
          eventName: "app:DELETE_BY_USER",
          eventAttributes: {
            userId: userId,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const handleMessageDelete = async (messageId) => {
      const request = new DeleteMessageRequest(
        messageId,
        "Reason for deletion"
      );
      try {
        await chatRoom.deleteMessage(request);
      } catch (error) {
        console.error(error);
      }
    };

    const handleUserKick = async (username) => {
      const request = new DisconnectUserRequest(
        username,
        `Removed by ${user?.name ? user.name : username}`
      );
      try {
        const response = {
          roomId: sessionDetails?.chatRoomArn,
          eventName: "app:REMOVE_USER_FROM_STAGE",
          eventAttributes: {
            removedUsername: username, // Ensure consistency with event handler
            sessionId: currentSessionId,
          },
        };
        await sendEvent(response);
        await chatRoom.disconnectUser(request); // Disconnect the user
        await deleteMessageByUserId(username); // Delete user messages
      } catch (error) {
        console.error(error);
      }
    };

    const handleSticker = (data) => {
      const senderUsername = data.sender.attributes?.username;
      const senderUserId = data.sender.userId;
      const avatar = data.sender.attributes.avatar;
      const message = data.content;
      const sticker = data.attributes.sticker_src;
      const messageId = data.id;
      const timestamp = data.sendTime;

      const newMessage = {
        type: "STICKER",
        timestamp,
        username: senderUsername,
        userId: senderUserId,
        avatar,
        message,
        messageId,
        sticker,
      };

      setMessages((prevState) => {
        return [...prevState, newMessage];
      });
    };

    const handleStickerSend = async (sticker) => {
      const content = `Sticker: ${sticker.name}`;
      const attributes = {
        message_type: "STICKER",
        sticker_src: `${sticker.src}`,
      };
      const request = new SendMessageRequest(content, attributes);
      try {
        await chatRoom.sendMessage(request);
      } catch (error) {
        handleError(error);
      }
    };

    const sendMessage = async (message, attr) => {
      const content = `${message.replace(/\\/g, "\\\\").replace(/"/g, '\"')}`;

      let attributes = { displayName: username };
      if (replyToMessage) {
        attributes = {
          replyToMsgId: replyToMessage.messageId,
          content: replyToMessage.message,
          username: replyToMessage.username,
          displayName: replyToMessage.attributes?.displayName,
          replySenderName: username,
        };
      }
      if (privateMessageToUser) {
        attributes["privateMessageToUser"] = privateMessageToUser;
      }
      if (attr?.type === "app:Annotations") {
        attributes["type"] = "app:Annotations";
      }

      const request = new SendMessageRequest(content, attributes);
      setReplyToMessage(null);
      try {
        await chatRoom.sendMessage(request);
      } catch (error) {
        handleError(error);
      }
    };

    const sendEvent = async (data) => {
      const eventPayload = {
        roomId: sessionDetails?.chatRoomArn,
        eventName: `${data.eventName}`,
        eventAttributes: {
          ...data.eventAttributes,
          sessionId: currentSessionId,
        },
      };

      try {
        const { result } = await sendChatEvent(eventPayload); // get from session ID
        console.info("SendEvent Success:", result);
        // return response;
      } catch (error) {
        console.error("SendEvent Error:", error);
        return error;
      }
    };

    // Send pagination update to all participants
    const sendPaginationUpdate = async (currentPage) => {
      await sendEvent({
        eventName: "app:PAGINATION_UPDATE",
        eventAttributes: {
          currentPage: currentPage.toString(),
        },
      });
    };

    // Renderers
    const renderErrorMessage = (errorMessage) => {
      return (
        <Alert variant="destructive" key={errorMessage.timestamp}>
          <Frown className="h-4 w-4" />
          <AlertTitle>Oops!</AlertTitle>
          <AlertDescription>{errorMessage.message}</AlertDescription>
        </Alert>
      );
    };

    const renderSuccessMessage = (successMessage) => {
      return (
        <>
          {/* <Alert variant="success" key={successMessage.timestamp}>
            <Rocket className="h-4 w-4" />
            <AlertTitle>Welcome!</AlertTitle>
            <AlertDescription>{successMessage.message}</AlertDescription>
          </Alert> */}
        </>
      );
    };

    const renderNoticeMessage = (successMessage) => {
      return (
        <div className="p-1">
          <Alert
            variant="success"
            className="border-2 border-black p-2 bg-black opacity-75 text-white"
          >
            <AlertTitle className="text-lg font-bold">
              {successMessage.title}
            </AlertTitle>
            <AlertDescription>
              <Linkify
                options={{
                  ignoreTags: ["script", "style"],
                  nl2br: true,
                  rel: "noopener noreferrer",
                  target: "_blank",
                }}
              >
                {successMessage.message}
              </Linkify>
            </AlertDescription>
          </Alert>
        </div>
      );
    };

    const endPoll = async () => {
      const emptyPollData = {
        ...defaultPoll
      };

      try {
        const response = await sendEvent({
          eventName: "app:END_POLL",
          eventAttributes: {
            pollData: JSON.stringify(emptyPollData),
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };


    const renderChatLineActions = (message) => {
      return (
        <>
          {moderator && hasReplyMessageAccess && (
            <Tooltip content="Reply">
              <Button
                variant="ghost"
                size="icon"
                className="p-1 h-6"
                onClick={(e) => {
                  setReplyToMessage(message);
                  chatRef.current.focus();
                }}
              >
                <Reply size={14} />
              </Button>
            </Tooltip>
          )}
        {moderator && hasDeleteMessageAccess &&  (
            <Tooltip content="Delete">
              <Button
                variant="ghost"
                size="icon"
                className="p-1 h-6"
                onClick={(e) => {
                  e.preventDefault();
                  handleMessageDelete(message.messageId);
                }}
              >
                <Trash size={14} />
              </Button>
            </Tooltip>
          )}
          {/* Hiding remove user for now
          {moderator && message.attributes?.displayName !== username && hasRemoveParticipantAccess && (
            <Tooltip content={`Remove ${message.attributes?.displayName || message.userId}`}>
              <Button
                variant="ghost"
                size="icon"
                className="p-1 h-6"
                onClick={(e) => {
                  e.preventDefault();
                  handleUserKick(message.userId);
                }}
              >
                <MessageSquareOff size={14} />
              </Button>
            </Tooltip>
          )} */}
        </>
      );
    };

    // const handleIfPrivateMsg = (message) => {
    // return (
    //   !message.attributes ||
    //   !message.attributes?.privateMessageToUser ||
    //   message.attributes?.privateMessageToUser === username ||
    //   username === message.username
    // );
    // };

    // const renderStickerMessage = (message) => (
    //   <div className="chat-line-sticker-wrapper flex" key={message.timestamp}>
    //     <div className="chat-line chat-line--sticker" key={message.timestamp}>
    //       {/* <img
    //         className="chat-line-img"
    //         src={message.avatar}
    //         alt={`Avatar for ${message.username}`}
    //       /> */}
    //       <p>
    //         <span className="username">{message.username}</span>
    //       </p>
    //       <img className="chat-sticker" src={message.sticker} alt={`sticker`} />
    //     </div>
    //     {moderator ? renderChatLineActions(message) : ""}
    //   </div>
    // );

    function getDisplayName(message) {
      return message?.attributes?.replySenderName || message?.attributes?.displayName || "";
    }

    const renderMessage = (message) => (
      <>
        <div key={message.messageId} ref={(ref) => (chatMessagesRef.current[message.messageId] = ref)} className="group flex items-start gap-3 hover:bg-muted/5 rounded-lg p-2 -mx-2 transition-colors">
          <Avatar className="h-8 w-8 ring-2 ring-background shadow-sm mt-2">
            {/* <AvatarImage
              src={avatarUrl}
              className="object-cover"
              alt={message.username}
            /> */}
            <AvatarFallback className={cn(
                "text-xs font-medium",
              "bg-primary/10 text-primary"
            )}>
              {getDisplayName(message)?.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">
                {toTitleCase(getDisplayName(message))}
              </span>
              <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                {renderChatLineActions(message)}
              </span>
              <span className="text-[10px]">
                {dayjs.utc(message.timestamp).local().format('hh:mm a')}
              </span>
            </div>
            <p className="text-sm mt-1 leading-relaxed text-muted-foreground max-w-full whitespace-pre-wrap overflow-x-auto"
              style={{ wordBreak: "break-word" }}>
              {message.message}
            </p>
            {message.attributes && message.attributes.replyToMsgId && (
              <div
                className="flex items-start gap-2 p-2 mt-2 mb-1 bg-muted/10 rounded-lg border-l-4 border-blue-400/60 cursor-pointer group hover:bg-blue-50 transition relative"
                onClick={() =>
                  chatMessagesRef.current[
                    message.attributes.replyToMsgId
                  ]?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
                title="Go to original message"
                style={{ boxShadow: "0 1px 2px 0 rgba(0,0,0,0.03)" }}
              >
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-semibold text-blue-700 text-xs truncate pb-0.5">
                    {toTitleCase(message.attributes?.displayName)}
                  </span>
                  <span className="text-xs text-muted-foreground italic truncate">
                    {message.attributes?.content?.length > 60
                      ? message.attributes?.content?.substring(0, 60) + "…"
                      : message.attributes?.content}
                  </span>
                </div>
                <span className="absolute right-2 top-2 text-[10px] text-blue-400 opacity-60 group-hover:opacity-100 transition">
                  Go to
                </span>
              </div>
            )}
          </div>
        </div>
        {/* <div
        ref={(ref) => (chatMessagesRef.current[message.messageId] = ref)}
        className={
          message.username
            ? message.username === username
              ? "pl-12 pr-4 py-1"
              : "pl-2 pr-12 py-1"
            : "px-2 py-1"
        }
      >
        <div
          className={
            message.username
              ? message.username === username
                ? "p-2 bg-blue-200 rounded-md"
                : "p-2 bg-slate-200 rounded-md"
              : "bg-transparent"
          }
          key={message.id}
        > */}
        {/* {message.username ? (
            <>
              <div className="flex justify-between space-x-2 pb-1">
                <div>
                  {message.username !== username && (
                    <span className="font-bold mr-1 text-sm">
                      {message.username.length > 15
                        ? `${message.username.slice(0, 12)}...`
                        : message.username}
                    </span>
                  )}
                  {!!message.attributes?.privateMessageToUser && !moderator && (
                    <span className="text-red-600 text-sm">
                      (Direct Message)
                    </span>
                  )}
                </div> */}
        {/* <div className="flex">{renderChatLineActions(message)}</div>
              </div>
              {message.attributes && message.attributes.replyToMsgId && (
                <div
                  className="flex flex-row pr-2 bg-blue-50 cursor-pointer mb-1"
                  onClick={() =>
                    chatMessagesRef.current[
                      message.attributes.replyToMsgId
                    ].scrollIntoView({ behavior: "smooth" })
                  }
                >
                  <div className="border-l-4 border-r-2 border-orange-400 mr-3" />
                  <div className="flex flex-col py-1">
                    <span className="font-bold mr-1 text-slate-500 pb-1">
                      {message.attributes.username}
                    </span>
                    <div className="flex text-slate-500">
                      {message.attributes?.content?.length > 20
                        ? message.attributes?.content?.substring(0, 20) + " ..."
                        : message.attributes?.content}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
          <div
            className={`flex ${!message.username ? "items-center" : "pt-1"}`}
          >
            <p className={!message.username ? "flex-grow" : ""}>
              <Linkify
                options={{
                  ignoreTags: ["script", "style"],
                  nl2br: true,
                  rel: "noopener noreferrer",
                  target: "_blank",
                }}
              >
                {message.message}
              </Linkify>
            </p>
          </div>
        </div> */}
      </>
    );

    const renderMessages = () => {
      // privateMessageToUser &&
      //   moderator &&
      //   alert(
      //     JSON.stringify(
      //       messages.filter(
      //         (message) =>
      //           message?.attributes?.privateMessageToUser ===
      //           privateMessageToUser
      //       )
      //     )
      //   );
      const messagesToShow = moderator
        ? privateMessageToUser
          ? messages.filter(
              (message) =>
                message?.attributes?.privateMessageToUser ===
              privateMessageToUser
            )
          : messages.filter(
            (message) => !message?.attributes?.privateMessageToUser
            )
        : messages.filter(
            (message) =>
              !message.attributes ||
              !message.attributes?.privateMessageToUser ||
              message.attributes?.privateMessageToUser === username ||
              username === message.username ||
            message.attributes?.displayName === username
          );

      return messagesToShow.map((message) => {
        switch (message.type) {
          case "ERROR":
            const errorMessage = renderErrorMessage(message);
            return errorMessage;
          case "SUCCESS":
            const successMessage = renderSuccessMessage(message);
            return successMessage;
          case "NOTICE":
            const noticeMessage = renderNoticeMessage(message);
            return noticeMessage;
          // case "POLL":
          //   const pollMessage = renderPollMessage(message);
          //   return pollMessage;
          // case "STICKER":
          //   const stickerMessage = renderStickerMessage(message);
          // return stickerMessage;
          case "MESSAGE":
            const textMessage = renderMessage(message);
            return textMessage;
          default:
            console.info("Received unsupported message:", message);
            return <></>;
        }
      });
    };

    const renderDisconnect = (reason) => {
      const error = {
        type: "ERROR",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `Connection closed. Reason: ${reason}`,
      };
      setMessages((prevState) => {
        return [...prevState, error];
      });
    };

    const renderConnect = () => {
      const status = {
        type: "SUCCESS",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: ``,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };

    const renderAcceptedInvite = () => {
      const status = {
        type: "SUCCESS",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `You have joined the Stage.`,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };

    const renderAcceptedInviteMod = (userId) => {
      const status = {
        type: "SUCCESS",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `${userId} has joined the Stage.`,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };

    const renderDeclinedInviteMod = (userId) => {
      const status = {
        type: "ERROR",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `${userId} has declined the invite to join the Stage.`,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };

    const renderAcceptedHandRaise = () => {
      setHandRaised(false);
      const status = {
        type: "SUCCESS",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `The moderator has accepted your request to join the stage.`,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
      setTimeout(() => {
        navigate(`/stagesession/${sessionDetails?.id}`);
      }, 2000);
    };

    const removeUser = async () => {
      toast.message("Removed from Live Collaboration", {
        description:
          "You have been removed from the live class session by the host.",
      });
      setTimeout(() => {
        handleLeaveStage();
      }, 2000);
    };

    const renderDeclinedHandRaise = () => {
      setHandRaised(false);
      const status = {
        type: "ERROR",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: `The moderator has declined your request to join the stage.`,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };

    const isChatConnected = () => {
      const chatState = chatRoom.state;
      return chatState === "connected";
    };

    const toggleParticipantVideo = async (userId) => {
      if (userId === username) {
        await handleCameraMute();
        return;
      }
      try {
        // Get the participant's current video state from stageParticipants
        const participant = stageParticipants?.find(p => (p.userId || p.username) === userId);
        const videoCurrentlyOff = participant?.videoStopped; // true = video is OFF

        const response = await sendEvent({
          eventName: "app:USER_VIDEO_TOGGLE",
          eventAttributes: {
            userId,
            hostInitiated: "true",
            isCameraOff: String(!videoCurrentlyOff) // Send the current state before toggle
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const toggleParticipantAudio = async (userId) => {
      if (userId === username) {
        await handleMicMute();
        return;
      }
      try {
        // Get the participant's current audio state from stageParticipants
        const participant = stageParticipants?.find(p => (p.userId || p.username) === userId);
        const audioCurrentlyMuted = participant?.audioMuted; // true = audio is MUTED (OFF)
        // TO DO CLEAN UP
        // const response = await sendEvent({
        //   eventName: "app:USER_AUDIO_TOGGLE",
        //   eventAttributes: {
        //     userId,
        //     hostInitiated: "true",  // Mark as host-initiated
        //     isMuted: String(audioCurrentlyMuted) // Send the current state before toggle
        //   },
        // });

        return response;
      } catch (error) {
        return error;
      }
    };

    const inviteToStage = async (userId) => {
      try {
        const response = await sendEvent({
          eventName: "app:INVITE_TO_STAGE",
          eventAttributes: {
            userId,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };
    const acceptInviteToStage = async (userId) => {
      try {
        const response = await sendEvent({
          eventName: "app:ACCEPT_INVITE_TO_STAGE",
          eventAttributes: {
            userId,
          },
        });
        renderAcceptedInvite();
        setShowInviteToStage(false);
        // TODO
        navigate(`/stagesession/${sessionDetails?.id}`);
        return response;
      } catch (error) {
        return error;
      }
    };

    const declineInviteToStage = async (userId) => {
      try {
        const response = await sendEvent({
          eventName: "app:DECLINE_INVITE_TO_STAGE",
          eventAttributes: {
            userId,
          },
        });
        setShowInviteToStage(false);
        return response;
      } catch (error) {
        return error;
      }
    };

    const raiseHandToJoinStage = async (userId) => {
      setHandRaised(true);
      try {
        const response = await sendEvent({
          eventName: "app:RAISE_HAND_TO_JOIN_STAGE",
          eventAttributes: {
            userId,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };
    const lowerHandToJoinStage = async (userId) => {
      setHandRaised(false);
      try {
        const response = await sendEvent({
          eventName: "app:LOWER_HAND_TO_JOIN_STAGE",
          eventAttributes: {
            userId,
          },
        });
        return response;
      } catch (error) {
        return error;
      }
    };

    const acceptRaisedHandRequest = async (userId) => {
      try {
        const response = await sendEvent({
          eventName: "app:ACCEPT_RAISE_HAND_REQUEST",
          eventAttributes: {
            userId,
          },
        });
        setPendingHandRaisedReqs((curr) => [
          ...new Set([...curr.filter((c) => c !== userId)]),
        ]);
        return response;
      } catch (error) {
        return error;
      }
    };

    const declineRaisedHandRequest = async (userId) => {
      try {
        const response = await sendEvent({
          eventName: "app:DECLINE_RAISE_HAND_REQUEST",
          eventAttributes: {
            userId,
          },
        });
        setPendingHandRaisedReqs((curr) => [
          ...new Set([...curr.filter((c) => c !== userId)]),
        ]);
        return response;
      } catch (error) {
        return error;
      }
    };

    const renderNotice = ({ message, title }) => {
      const status = {
        type: "NOTICE",
        timestamp: `${Date.now()}`,
        username: "",
        userId: "",
        avatar: "",
        message: message,
        title: title,
      };
      setMessages((prevState) => {
        return [...prevState, status];
      });
    };


    const sendAnnotations = (strokes) => {
      const attributes = {
        type: "app:Annotations",
      };
      sendMessage(strokes, attributes);
    };

    const muteAllParticipants = () => {
      stageParticipants.forEach(({ attributes, audioMuted }) => {
        if (audioMuted === false && attributes.username !== username) {
          toggleParticipantAudio(attributes.username);
        }
      });
    };

    useImperativeHandle(ref, () => ({
      sendAnnotations,
      muteAllParticipants,
      sendPaginationUpdate,
    }));

    if (rightSideBarTabs.people === activeTab) {
      // Merge audioVideoIssueUsers with stageParticipants to show device issues
      const mergedStageParticipants = stageParticipants?.map(participant => {
        const issueUser = audioVideoIssueUsers?.find(
          u => u.userId === participant.userId || u.userId === participant.attributes?.username
        );
        if (issueUser) {
          return {
            ...participant,
            audioVideoIssue: issueUser.hasAudioError && issueUser.hasVideoError,
            hasAudioError: issueUser.hasAudioError,
            hasVideoError: issueUser.hasVideoError,
          };
        }
        return participant;
      });


      return (
        <ScrollArea className="flex-1">
          <div
            className={cn(
              "p-2",
              layout === "list"
                ? "space-y-1.5"
              : "grid grid-cols-2 gap-2.5 p-2.5"
            )}
          >
            <ParticipantList
              participants={participants
                ?.filter(
              (n) => !stageParticipants?.map((s) => s.userId).includes(n)
                )
                ?.map((p) => ({
                  label: p,
                  value: p,
                }))}
              stageParticipants={mergedStageParticipants}
              mode={!stageJoined ? "LIVE" : mode}
              moderator={moderator}
              toggleParticipantAudio={toggleParticipantAudio}
              toggleParticipantVideo={toggleParticipantVideo}
              inviteToStage={inviteToStage}
              handleRemoveStageUser={handleRemoveStageUser}
              handlePrivateMessage={handlePrivateMessage}
              stageOwner={stageOwner}
          raisedHands={raiseHandSettings?.raisedHands ? raiseHandSettings.raisedHands : []}
              lowerParticipantHand={lowerParticipantHand}
              localAudioDeviceError={localAudioDeviceError}
              localVideoDeviceError={localVideoDeviceError}
            />
          </div>
        </ScrollArea>
      )
    }

    if (activeTab === rightSideBarTabs.pollquiz) {
      return (
       <PollQuizList endPoll={endPoll} />
      );
    }

    return (
      <>
        {privateMessageToUser && moderator ? (
          <div
            className="fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-2 min-w-[220px] max-w-xs rounded-lg shadow-lg border border-blue-300 bg-white/90 backdrop-blur"
            style={{ pointerEvents: "auto" }}
          >
            <div className="flex items-center gap-2">
              <span className="text-blue-700 font-semibold">
                Messaging to
              </span>
              <span className="font-bold text-blue-900 truncate">{privateMessageToUser}</span>
            </div>
            <button
              onClick={() => setPrivateMessageToUser(null)}
              className="ml-2 rounded-full p-1 hover:bg-blue-100 transition"
              title="Close"
              aria-label="Close private message"
              style={{ lineHeight: 0 }}
            >
              <X size={18} className="text-blue-400 hover:text-blue-600" />
            </button>
          </div>
        ) : null}
        <ScrollArea className="flex-1 px-3 overflow-y-auto" style={{ maxHeight: "calc(100vh - 140px)" }}>
          <div className="space-y-4 py-4">
            {renderMessages()}
            {/* {replyToMessage ? <div className="h-24" /> : null} */}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
        <div className="absolute left-0 right-0 p-3 bottom-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          {replyToMessage ? (
            <div className="flex items-start gap-2 p-2 mb-2 bg-muted/10 rounded-lg border-l-4 border-blue-400/60 cursor-pointer group hover:bg-blue-50 transition relative shadow-sm">
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-semibold text-blue-700 text-xs truncate pb-0.5">
                  {toTitleCase(replyToMessage?.attributes?.displayName || replyToMessage.username)}
                </span>
                <span className="text-xs text-muted-foreground italic truncate">
                  {replyToMessage.message?.length > 60
                    ? replyToMessage.message?.substring(0, 60) + "…"
                    : replyToMessage.message}
                </span>
              </div>
              <X
                size={16}
                onClick={() => setReplyToMessage(null)}
                className="absolute right-2 top-2 cursor-pointer text-blue-400 opacity-60 group-hover:opacity-100 transition"
                title="Cancel reply"
              />
            </div>
          ) : null}
          <Input
            value={
              message
            }
            ref={chatRef}
            placeholder={isChatConnected()
              ? "Type a message..."
              : "Waiting to connect..."}
            className="flex-1 bg-muted/50 border-muted-foreground/20 text-sm"
            maxLength={500}
            onKeyDown={handleKeyDown}
            onChange={handleChange}
            disabled={!isChatConnected()}
          />
        </div>
      </>
    );
  }
);
export default Chat;
