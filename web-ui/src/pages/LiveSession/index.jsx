import { Radio, RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getSessionDetails } from "../../api/session";
import FocusMode from "src/components/FocusMode";
import BroadcastProvider from "../../providers/BroadcastContext";
import BroadcastLayoutProvider from "../../providers/BroadcastLayoutContext";
import BroadcastMixerProvider from "../../providers/BroadcastMixerContext";
import LocalMediaProvider from "../../providers/LocalMediaContext";
import VirtualBackgroundProvider from "../../providers/VirtualBackgroundContext";
import { Provider as StreamManagerActionsProvider } from "../../providers/StreamManagerActions";
import { PollProvider } from "../../providers/PollContext";

export default function LiveSession() {
  const [sessionInfo, setSessionInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const params = useParams();
  const { sessionId } = params;

  const getSessionInfo = useCallback(async () => {
    setIsLoading(true);
    try {
      let { result } = await getSessionDetails(sessionId);
      setSessionInfo(result);
    } catch (error) {
      console.log("Error", error);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    getSessionInfo(sessionId);
  }, [sessionId]);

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
    <LocalMediaProvider>
      <VirtualBackgroundProvider>
        <BroadcastProvider>
          <BroadcastMixerProvider>
            <BroadcastLayoutProvider>
              <StreamManagerActionsProvider>
                <PollProvider>
                  {isLoading && (
                    <SessionMessage>Loading session details...</SessionMessage>
                  )}
                  {!isLoading && !sessionInfo && (
                    <SessionMessage>No session details available.</SessionMessage>
                  )}
                  {!isLoading &&
                    sessionInfo &&
                    sessionInfo.isSessionLive === "true" && (
                      <FocusMode />
                    )}
                  {!isLoading &&
                    sessionInfo &&
                    sessionInfo.isSessionLive !== "true" && (
                      <SessionMessage>Session is no longer live.</SessionMessage>
                    )}
                </PollProvider>
              </StreamManagerActionsProvider>
            </BroadcastLayoutProvider>
          </BroadcastMixerProvider>
        </BroadcastProvider>
      </VirtualBackgroundProvider>
    </LocalMediaProvider >
  );
}
