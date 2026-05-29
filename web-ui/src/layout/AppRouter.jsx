import { Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import Dashboard from "../pages/Dashboard";
import StageSession from "../pages/StageSession";
import { ShieldQuestion } from "lucide-react";
import { Provider as ViewerStreamActionsProvider } from "../providers/ViewerStreamActions";
import Meeting from "../components/Meeting";
import ExternalAuthProvider from "../providers/ExternalAuthProvider";
import LiveSession from "../pages/LiveSession";
import GoLive from "../pages/GoLive";
import Stage from "../pages/Stage";
import Recordings from "../pages/Recordings";
import PlayRecording from "../pages/PlayRecording";
import Callback from "../pages/Callback";
import SchedulePage from "../pages/SchedulePage";
import ScheduleMeeting from "../pages/ScheduleMeeting";
import SubscriptionPage from "../pages/SubscriptionPage";
import GoLivePage from "../pages/GoLivev2";
import PastSessionsPage from "src/pages/PastSessions";
import PlayRecordingv2 from "src/pages/PlayRecordingv2";
import { TopNav } from "./TopNav";
import { Upcoming } from "src/pages/Upcoming";
import ChatHistory from "../pages/ChatHistory";
import { Toaster } from "sonner";
import WaitingRoom from "src/pages/WaitingRoom";
import Login from "src/components/Login";
import { ProtectedRoute } from "./ProtectedRoute";

function AppRouter() {
  const location = useLocation();
  const hideTopNav = location.pathname.startsWith("/stagesession/") || location.pathname.startsWith("/livesession/");

  return (
    <div className="relative flex min-h-screen flex-col">
      {!hideTopNav && <TopNav />}
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* <Route path="/callback" element={<Callback />} /> */}
        <Route element={<ProtectedRoute />}>
        <Route element={<ViewerStreamActionsProvider />}>
          <Route path="/livesession/:sessionId" element={<LiveSession />} />
          <Route path="/stagesession/:sessionId" element={<StageSession />} />
          <Route
            path="/stagesession/:sessionId/parentId/:parentId"
            element={<StageSession />}
          />
        </Route>
        {/* <Route element={<ExternalAuthProvider />}> */}
        {/* <Route path="/meeting/h/:meetingId" element={<Meeting />} />
        <Route path="/meeting/s/:meetingId" element={<Meeting />} /> */}
        {/* </Route> */}
        <Route path="/golive" element={<GoLive />} />
        <Route path="/stage" element={<Stage />} />
        <Route path="/schedule-session" element={<ScheduleMeeting />} />
        <Route path="/schedules-list" element={<SchedulePage />} />
        <Route path="/recordings" element={<Recordings />} />
        {/* <Route path="/play-recording" element={<PlayRecording />} /> */}
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />

        {/* IVS - 2.0 UI pages*/}
        {<Route path="/live" element={<GoLivePage />}  />}
        <Route path="/past-sessions" element={<PastSessionsPage />} />
        <Route path="/play-recording" element={<PlayRecordingv2 />} />
        <Route path="/chat-history" element={<ChatHistory />} />
        <Route path="/schedule" element={<Upcoming />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/waitingroom/h/:meetingId" element={<WaitingRoom />} />
        <Route path="/waitingroom/s/:meetingId" element={<WaitingRoom />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster />
    </div>
  );
}
const NotFoundPage = () => {
  return (
    <div className="w-full h-screen flex items-center justify-center">
      <div className="flex w-[500px] shrink-0 items-center justify-center rounded-md border border-dashed p-6">
        <div className="mx-auto flex max-w-[800px] flex-col items-center justify-center text-center">
          <ShieldQuestion size={64} />
          <h3 className="mt-4 text-lg font-semibold">404 Not Found</h3>
          <p className="mb-4 mt-2 text-sm text-muted-foreground">
            The page you're looking for does not exist.
          </p>
        </div>
      </div>
    </div>
  );
};
export default AppRouter;
