import StageComponent from "../../components/Stage";
import LocalMediaProvider from "../../providers/LocalMediaContext";
import { StageBroadcastProvider } from "../../providers/StageBroadcastContext";
import StageProvider from "../../providers/StageContext";
import StageLayoutProvider from "../../providers/StageLayoutContext";
import { Provider as StreamManagerActionsProvider } from "../../providers/StreamManagerActions";
import AnnotationProvider from "../../providers/AnnotationContext";
import ModalProvider from "../../providers/ModalContext";
import VirtualBackgroundProvider from "../../providers/VirtualBackgroundContext";
import { PollProvider } from "../../providers/PollContext";
import ScreenShareProvider from "../../providers/ScreenshareContext";
import AudioFiltersProvider from "src/providers/AudioFiltersContext";

export default function StageContainer({ getSessionInfo }) {
  return (
    <AudioFiltersProvider>
      <LocalMediaProvider>
        <StageProvider>
            <StageBroadcastProvider>
              <AnnotationProvider>
                  <ScreenShareProvider>
                    <VirtualBackgroundProvider>
                      <StageLayoutProvider>
                        <StreamManagerActionsProvider>
                          <PollProvider>
                            <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
                              <StageComponent getSessionInfo={getSessionInfo} />
                            </div>
                          </PollProvider>
                        </StreamManagerActionsProvider>
                      </StageLayoutProvider>
                    </VirtualBackgroundProvider>
                  </ScreenShareProvider>
              </AnnotationProvider>
            </StageBroadcastProvider>
        </StageProvider>
      </LocalMediaProvider>
    </AudioFiltersProvider>
  );
}
