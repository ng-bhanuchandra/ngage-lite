import { useState, useEffect, useContext, useCallback } from "react"
import dayjs from "dayjs";
import { useNavigate, useParams } from "react-router-dom"
import { Clock, Users, RotateCw, Play, Link2, Check, Copy } from "lucide-react"

import { Badge } from "@/componentsv2/ui/badge"
import { Button } from "@/componentsv2/ui/button"
import { BottomNav } from "@/componentsv2/molecules/navigation/bottom-nav"

import Loader from "src/components/ui/Loader"
import { ParticipantCard } from "src/components/ParticipantSection/ParticipantCard"

import { isValuePresent } from "src/utils/Helpers"
import { FEATURES, hasAccess } from "src/constants"
import { useAuth } from "src/providers/AuthTokenProvider"
import { DialogContext } from "src/providers/ModalContext"
import { PARTICIPANT_NOT_INVITED } from "src/utils/constants"
import { getSessionDetails, startSession } from "src/api/session"
import { createStage, getActiveStageParticipants } from "src/api/stage"
import { UserSettingsContext } from "src/providers/UserSettingsContext"
import { getScheduledMeeting, updateScheduledMeeting } from "src/api/scheduledMeetings"
import LocalMediaProvider from "src/providers/LocalMediaContext";
import StageProvider from "src/providers/StageContext";
import StageLayoutProvider from "src/providers/StageLayoutContext";
import AnnotationProvider from "src/providers/AnnotationContext";
import StagePreview from "src/components/Meeting/StagePreview";
import AudioFiltersProvider from "src/providers/AudioFiltersContext";

export default function WaitingRoom() {

    let navigate = useNavigate();
    const { meetingId } = useParams();

    const { authToken, user } = useAuth();
    const { openDialog } = useContext(DialogContext);

    const {
        role,
        sessionId,
        setStreamKey,
        setSessionId,
        setIsStageOwner,
        setStageGroupId,
        setParticipantId,
        setIngestEndpoint,
        setSessionStartTime,
        setParticipantToken,
    } = useContext(UserSettingsContext);

    const [copied, setCopied] = useState(false);
    const [joiningClass, setJoiningClass] = useState(false);
    const [startingClass, setStartingClass] = useState(false);
    const [isStartClassEnabled, setStartClassEnabled] = useState(false);
    const [isParticipantInvited, setIsParticipantInvited] = useState(true);

    const [meetingDetails, setMeetingDetails] = useState({
        topic: "",
        startTime: "",
        endTime: "",
        timezone: "",
        status: "",
        sessionId: "",
        participants: [],
        host: "",
    });

    const canJoinMeeting = hasAccess(role, "features", FEATURES.JOIN_MEETING);
    const canStartMeeting = hasAccess(role, "features", FEATURES.START_MEETING);

    const meetingLink = window.location.origin + `/waitingroom/s/${meetingId}`;

    const handleCopyLink = () => {
        if (meetingLink) {
            navigator.clipboard.writeText(meetingLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
    };

    const checkTime = (sessionTime: dayjs.Dayjs) => {
        const now = dayjs();
        const windowStart = sessionTime.subtract(12, "hour");
        const windowEnd = sessionTime.subtract(15, "minute");
        const isWithinWindow = now.isSame(windowStart) || (now.isAfter(windowStart) && now.isBefore(windowEnd))
        setStartClassEnabled(isWithinWindow);
    };

    const handleIsParticipantInvited = (meetingDetails) => {
        const { participants, host } = meetingDetails;
        if (user?.name === host) return;
        const isHostInvitedStudent = isValuePresent(user?.email, participants);
        if (isHostInvitedStudent) {
            // setIsParticipantInvited(true);
        }
    };

    const handleStartLiveClass = useCallback(async () => {
        // setSessionId(""); // resetting session id before start class
        setStartingClass(true);
        try {
            const userId = user?.name;

            if (!sessionId || meetingDetails.status == "ended") {
                const stageDataResult = await createStage({
                    userId,
                    attributes: {
                        username: userId,
                        "featured-channel-slot": "true",
                        isHost: "true",
                        created_timestamp: new Date().toISOString()
                    },
                });

                if (!stageDataResult?.result) {
                    throw new Error("Failed to create stage");
                }

                const { groupId, stage } = stageDataResult.result;
                setStageGroupId(groupId);
                setParticipantToken(stage.token.token);
                setParticipantId(stage.token.participantId);
                setIsStageOwner(true);

                const sessionResult = await startSession("Meeting", groupId, '');
                if (!sessionResult?.result) {
                    throw new Error("Failed to start session");
                }

                const {
                    sessionId: newSessionId,
                    streamKey,
                    ingestEndpoint,
                } = sessionResult?.result;
                // await startRecording({ sessionId: newSessionId }, "Meeting"); // Default recording is enabled
                setSessionId(newSessionId);
                setIngestEndpoint(ingestEndpoint);
                setStreamKey(streamKey);
                setSessionStartTime(new Date());
                const payload = {
                    ...meetingDetails,
                    meetingId,
                    status: "started",
                    sessionId: newSessionId,
                    startTime: dayjs().format('YYYY-MM-DDTHH:mm:ssZ')
                };
                await updateScheduledMeeting(payload);
                window.location.href = `/stagesession/${newSessionId}`;
            } else {
                // window.location.href = `/stagesession/${meetingId}`;
                joinMeeting();
                if (role === "TEACHER") {
                    setIsStageOwner(true);
                }
                console.log("Session already started.");
            }
        } catch (error) {
            console.error("Error in handleStartLiveClass:", error);
        } finally {
            setStartingClass(false);
        }
    }, [navigate, sessionId, user?.name, meetingDetails]);

    const startMeeting = async () => {
        await handleStartLiveClass();
    };

    const joinMeeting = async () => {
        setJoiningClass(true);
        const { result } = await getSessionDetails(meetingDetails.sessionId);
        const stageParticipantsResult = await getActiveStageParticipants({
            stageArn: result?.stageGroupId,
        });

        if (
            stageParticipantsResult?.result?.participants?.find(
                (p) => p.userId === user?.name
            )
        ) {
            openDialog({
                header: "Session In Progress",
                description: `${user?.name} is already in the session. Please leave the previous session or join back after 10 seconds.`,
            });
            setJoiningClass(false);
            return;
        }

        window.location.href = `/stagesession/${meetingDetails.sessionId}`;
    };

    useEffect(() => {
        if (!authToken) return;
        const fetchScheduledMeeting = async () => {
            try {
                const { result } = await getScheduledMeeting(meetingId, authToken);
                setMeetingDetails(result);
                setSessionId(result?.sessionId !== "NULL" ? result.sessionId : null);
                handleIsParticipantInvited(result);
                return result;
            } catch (error) {
                console.error("Error fetching scheduled meeting:", error);
            }
        };

        if (meetingId) {
            fetchScheduledMeeting();
        }

        let counter = 0;
        const intervalId = setInterval(async () => {
            if (meetingId) {
                const response = await fetchScheduledMeeting();
                counter++;
                if ((response && response.status === "started") || counter >= 99) {
                    clearInterval(intervalId);
                }
            }
        }, 10000);
        return () => clearInterval(intervalId);
    }, [meetingId, authToken]);

    useEffect(() => {
        if (meetingDetails?.startTime) {
            checkTime(dayjs(meetingDetails.startTime));
        }
    }, [meetingDetails?.startTime]);

    const isHost = user?.name === meetingDetails.host;

    if (!meetingDetails.sessionId)
        return <Loader />

    return (
        <AudioFiltersProvider>
        <LocalMediaProvider>
            <StageProvider>
                <AnnotationProvider>
                    <StageLayoutProvider>
                        <div className="mt-2 min-h-screen bg-background pb-16 md:pb-0 pl-32 pr-32">
                            <BottomNav />
                            <div className="max-w-8xl mx-auto rounded-[1.25rem] border border-gray-200 bg-white shadow-[1px_4px_1px_1px_#000] overflow-hidden">
                                {/* Header */}
                                <div className="flex items-center justify-between p-4 border-b">
                                    <div className="flex items-center gap-4">
                                        <h1 className="text-2xl font-bold text-gray-900">{meetingDetails?.topic}</h1>
                                        <Badge variant="outline" className="border-gray-200 bg-white text-gray-700">
                                            <Clock className="h-3 w-3 mr-1" />
                                            {dayjs().isBefore(
                                                dayjs(meetingDetails.startTime)
                                            )
                                                ? "Starts"
                                                : "Started"}{" "}
                                            {dayjs(meetingDetails.startTime).fromNow()}
                                        </Badge>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 text-xs flex items-center gap-1.5 px-2 py-0 hover:bg-gray-200 text-gray-700"
                                        onClick={handleCopyLink}
                                    >
                                        <Link2 className="h-3 w-3" />
                                        <span className="font-mono text-primary">{'Copy Link'}</span>
                                        {copied ? (
                                            <Check className="h-3 w-3 text-green-500" />
                                        ) : (
                                            <Copy className="h-3 w-3 opacity-60" />
                                        )}
                                    </Button>
                                </div>

                                {/* Main content area */}
                                <div className="flex h-[calc(100%-4.5rem)]">
                                    {/* Video preview section */}
                                    <div className="flex-1 p-6 border-r flex flex-col">
                                        <div className={`flex-1 flex flex-col gap-${isHost || isParticipantInvited ? "6" : "4"}`}>
                                            {/* Status message */}
                                            {meetingDetails.status &&
                                                <>
                                                    <div className="flex justify-center">
                                                        {meetingDetails.status === "scheduled" ? (
                                                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-100 text-amber-700">
                                                                <div className="h-2 w-2 rounded-full bg-amber-500" />
                                                                <span> Meeting {meetingDetails.status.charAt(0).toUpperCase() + meetingDetails.status.slice(1)}                                            </span>
                                                            </div>
                                                        ) : (
                                                            meetingDetails.status === "ended" ?
                                                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-200 text-red-800">
                                                                    <div className="h-2 w-2 rounded-full bg-red-500" />
                                                                    <span> Meeting {meetingDetails.status.charAt(0).toUpperCase() + meetingDetails.status.slice(1)}                                            </span>
                                                                </div>
                                                                :
                                                                <div>
                                                                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700">
                                                                        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                                                        <span>{isHost ? meetingDetails.status.charAt(0).toUpperCase() + meetingDetails.status.slice(1) : "Host has started the meeting. Join now!"} </span>
                                                                    </div>
                                                                </div>
                                                        )}
                                                    </div>
                                                    {!isParticipantInvited && !isHost && <div className="text-center text-xs text-gray-600">{PARTICIPANT_NOT_INVITED}</div>}
                                                </>}
                                            {/* Video preview card */}
                                            <StagePreview />

                                            {/* Action buttons */}
                                            <div className="flex justify-center items-center gap-4">
                                                {isHost && (
                                                    <>
                                                        <div className="flex flex-col sm:flex-row gap-4">
                                                            {canStartMeeting && <Button
                                                                onClick={startMeeting}
                                                                disabled={isStartClassEnabled || startingClass}
                                                            >
                                                                {startingClass ? (
                                                                    <RotateCw className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Play className="mr-2 h-4 w-4" />
                                                                )}
                                                                {startingClass ? "Starting" : "Start"}{" "}
                                                                Session
                                                            </Button>}
                                                        </div>
                                                    </>
                                                )}

                                                {!isHost && isParticipantInvited && canJoinMeeting && (
                                                    <>
                                                        <div className="flex flex-col sm:flex-row gap-4">
                                                            <Button
                                                                size="lg"
                                                                onClick={joinMeeting}
                                                                disabled={
                                                                    meetingDetails?.status !==
                                                                    "started" || joiningClass
                                                                }                                                >
                                                                {joiningClass ? (
                                                                    <RotateCw className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Play className="mr-2 h-4 w-4" />
                                                                )}
                                                                {joiningClass ? "Joining" : "Join"}{" "}
                                                                Session
                                                            </Button>
                                                        </div>
                                                    </>
                                                )}
                                                <Button variant="outline" size="lg" onClick={() => navigate("/schedule")}>
                                                    Leave
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Participants list */}
                                    <div className="w-80 p-6 border-l">
                                        <div className="h-full flex flex-col">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-1.5">
                                                    <Users className="h-4 w-4 text-gray-500" />
                                                    <h3 className="text-sm font-medium text-gray-900">Participants</h3>
                                                </div>
                                                {
                                                    (isHost || isParticipantInvited) && canJoinMeeting &&
                                                    <Badge variant="outline" className="bg-white border-gray-200 text-gray-700 text-xs">
                                                        {meetingDetails?.participants?.length + 1}
                                                    </Badge>
                                                }
                                            </div>

                                            {(isHost || isParticipantInvited) && canJoinMeeting &&
                                                <>
                                                    {/* Participants list */}
                                                    <ParticipantCard
                                                        name={meetingDetails?.host}
                                                        email={meetingDetails?.host}
                                                        role={'host'}
                                                    />
                                                    {meetingDetails?.participants.map((participant, i) => (
                                                        <ParticipantCard
                                                            key={i}
                                                            name={participant?.split('@')[0]}
                                                            email={participant}
                                                            role={'participant'}
                                                        />
                                                    ))}
                                                </>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </StageLayoutProvider>
                </AnnotationProvider>
            </StageProvider>
        </LocalMediaProvider >
        </AudioFiltersProvider>
    )
} 