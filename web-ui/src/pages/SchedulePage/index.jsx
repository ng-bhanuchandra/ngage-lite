import { useContext, useState, useCallback, useEffect } from 'react';
import UpcomingSessions from '../../components/UpcomingSession';
import { getScheduledMeetingsByHost, getScheduledMeetingsByParticipant } from '../../api/scheduledMeetings';
import { useToast } from '../../shadcn/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { UserSettingsContext } from '../../providers/UserSettingsContext';
import dayjs from 'dayjs';
import { Button } from '../../shadcn/components/ui/button';
import { FEATURES, hasAccess } from "../../constants";

function SchedulePage() {
  const { role } = useContext(UserSettingsContext);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const canCreateSchedule = hasAccess(
    role,
    "features",
    FEATURES.CREATE_SCHEDULE
  );

  const fetchUpcomingSchedules = useCallback(async () => {
    setLoadingSchedules(true);
    try {
      const { result: hostedMeetings } = await getScheduledMeetingsByHost();
      const { result: participatingMeetings } = await getScheduledMeetingsByParticipant();
      
      let allMeetings = [];
      if (hostedMeetings?.length) {
        allMeetings = [...allMeetings, ...hostedMeetings.map(meeting => ({
          ...meeting,
          isHost: true,
        }))];
      }
      
      if (participatingMeetings?.length) {
        allMeetings = [...allMeetings, ...participatingMeetings.map(meeting => ({
          ...meeting,
          isHost: false,
        }))];
      }
      // Apply the filtering here before setting state
      const filtered = allMeetings.filter(session => {
        // Use your existing filter logic
        if (session.sessionId && session.sessionId !== "NULL" && session.status === "started") {
          return false;
        }
        return session.startTime ? dayjs().isBefore(dayjs(session.startTime)) : true;
      });
      
      setUpcomingSchedules(filtered);
    } catch (error) {
      console.error("Failed to fetch upcoming schedules:", error);
      toast({
        title: "Error",
        description: "Failed to fetch upcoming sessions",
        variant: "destructive",
      });
    } finally {
      setLoadingSchedules(false);
    }
  }, []);

  const handleSessionClick = (session) => {
    const path = session.isHost ? 
      `/waitingroom/h/${session.id}` : 
      `/waitingroom/s/${session.id}`;
    navigate(path);
  };

  useEffect(() => {
    fetchUpcomingSchedules();
  }, [fetchUpcomingSchedules]);

  return (
    <div className="w-full items-center justify-center px-4 md:px-12 py-3 md:py-6">
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Upcoming Sessions ({upcomingSchedules.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            Find upcoming sessions and stay informed about your upcoming events.
          </p>
        </div>
        {canCreateSchedule && (
          <Button onClick={() => navigate("/schedule-session")}>
            Create Schedule
          </Button>
        )}
      </div>

      <UpcomingSessions
        sessions={upcomingSchedules}
        onRowClick={handleSessionClick}
        onSessionsUpdated={fetchUpcomingSchedules}
        loading={loadingSchedules}
      />
      
    </div>
  );
}

export default SchedulePage;