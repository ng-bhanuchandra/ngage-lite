import { Radio, RotateCw } from "lucide-react";
import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionDetails } from "../../api/session";
import { joinStage } from "../../api/stage";
import debounce from "../../helper/debounce";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import usePrevious from "../../utils-hooks/usePrevious";
import StageContainer from "./StageContainer";
import { useAuth } from "../../providers/AuthTokenProvider";
import Loader from "src/components/ui/Loader";
import { getScheduledMeetingBySessionId } from "src/api/recordings";
import { TopNav } from "src/layout/TopNav";
import { Button } from "@/componentsv2/ui/button";
import AudioFiltersProvider from "src/providers/AudioFiltersContext";

function StageSessionInner() {
  const {
    setParticipantToken,
    isStageOwner,
    stageJoinedRef,
    setParticipantId,
    setStageGroupId,
    stageInfo,
  } = useContext(UserSettingsContext);
  const { authToken, user } = useAuth();
  const username = user?.name;

  const [sessionInfo, setSessionInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMeetingAccess, setHasMeetingAccess] = useState(null);
  const [isMeetingDataLoading, setIsMeetingDataLoading] = useState(false);
  const { sessionId, parentId } = useParams();
  const navigate = useNavigate()
  const previousSessionId = usePrevious(sessionId);
  const previousAuthToken = usePrevious(authToken);
  const debouncedGetSessionInfo = debounce(
    () => getSessionInfo(sessionId),
    500
  );

  const getSessionInfo = useCallback(
    async (sessionId) => {
      setIsLoading(true);
      try {
        const { result } = await getSessionDetails(sessionId);
        setSessionInfo(result);
        stageInfo.current = result;

        if (!stageJoinedRef.current) {
          joinStageWithToken(result.stageGroupId);
        }
      } catch (error) {
        console.error("Error fetching session info:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [isStageOwner, username]
  );

  const joinStageWithToken = useCallback(
    async (groupId) => {
      if (stageJoinedRef.current) return;

      try {
        setStageGroupId(groupId);
        const { result } = await joinStage({
          groupId,
          userId: username,
          attributes: {
            username: username,
            created_timestamp: new Date().toISOString()
          },
        });
        if (result?.stage?.token) {
          setParticipantToken(result.stage.token.token);
          setParticipantId(result.stage.token.participantId);
        }
      } catch (error) {
        console.error("Error joining stage:", error);
      }
    },
    [username, stageJoinedRef]
  );


  useEffect(() => {
    if (!!sessionId && sessionId !== previousSessionId || authToken !== previousAuthToken) {
      debouncedGetSessionInfo();
    }
  }, [
    sessionId,
    authToken,
    previousSessionId,
    previousAuthToken,
    debouncedGetSessionInfo,
  ]);

  useEffect(() => {
    if ((sessionId || parentId) && authToken) {
      fetchScheduledMeeting();
    } 
    
  }, [sessionId, authToken, parentId]);

  async function fetchScheduledMeeting() {
    setIsMeetingDataLoading(true);
    try {
      const { result: scheduledMeeting } = await getScheduledMeetingBySessionId(
        parentId ? parentId : sessionId,
        authToken
      );
      if (scheduledMeeting) {
        const { host, participants } = scheduledMeeting;
        const isInvitedForSession = host === user?.name || participants?.includes(user?.email);
        setHasMeetingAccess(isInvitedForSession);
      }
    } catch (error) {
      console.error("Error fetching scheduled meeting:", error);
    } finally {
      setIsMeetingDataLoading(false);
    }
  }

  const SessionMessage = ({ children }) => (
    <div className="w-full px-12">
      <div className="flex w-full shrink-0 items-center justify-center rounded-md border border-dashed p-6">
        <div className="mx-auto flex max-w-[800px] flex-col items-center justify-center text-center">
          {isLoading ? (
            <RotateCw size={32} className=" animate-spin" />
          ) : (
            <Radio size={32} />
          )}
          <p className="mb-4 mt-2 text-sm text-muted-foreground">{children}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {isLoading && (isMeetingDataLoading || !sessionInfo) && <Loader text="Loading session details..." />}
      {/* {!isLoading && !isMeetingDataLoading && sessionInfo && sessionInfo.isSessionLive === "true" && hasMeetingAccess && ( */}
      {!isLoading && !isMeetingDataLoading && sessionInfo && sessionInfo.isSessionLive === "true" && (
        <StageContainer getSessionInfo={getSessionInfo} />
      )}
      {!isLoading && !isMeetingDataLoading && sessionInfo && sessionInfo.isSessionLive !== "true" && (
        <SessionMessage>Session is no longer live.</SessionMessage>
      )}
      {/* {!isLoading && sessionInfo && sessionInfo.isSessionLive === "true" && hasMeetingAccess === false && (
        <><TopNav /><SessionMessage>
          <h3 className="text-lg font-semibold mb-2">Access Restricted</h3>
          <p className="mb-3">You don't have permission to join this session. Only invited participants can access this meeting.</p>
          <Button
            type="primary" variant="default"
            onClick={() => navigate('/dashboard')}
            className="justify-between"
          >
            Go to Dashboard
          </Button>
        </SessionMessage></>
      )} */}
    </div>
  );
}

export default function StageSession() {
  return (
    <AudioFiltersProvider>
      <StageSessionInner />
    </AudioFiltersProvider>
  );
}