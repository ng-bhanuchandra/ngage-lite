import { useState } from "react";
import { Clock } from "lucide-react"

import { Participant, ParticipantSection } from "../../components/ParticipantSection"
import Loader from "../../components/ui/Loader"

import { QuickStartForm } from "./QuickstartForm"
import { useAuth } from "src/providers/AuthTokenProvider";
import { BottomNav } from "@/componentsv2/molecules/navigation/bottom-nav";
import VirtualBackgroundProvider from "src/providers/VirtualBackgroundContext";
import LocalMediaProvider from "src/providers/LocalMediaContext";
import StageLayoutProvider from "src/providers/StageLayoutContext";
import StageProvider from "src/providers/StageContext";
import { StageBroadcastProvider } from "src/providers/StageBroadcastContext";
import AnnotationProvider from "src/providers/AnnotationContext";
import ScreenShareProvider from "src/providers/ScreenshareContext";
import AudioFiltersProvider from "src/providers/AudioFiltersContext";
interface QuickStartFormData {
    title: string;
    streamType: any;
    quality: any;
    recordStream: boolean;
    allowChat: boolean;
    allowViewerVideo: boolean;
    allowViewerAudio: boolean;
    scheduleDate: Date | null;
    scheduleConfig?: any;
    timezone?: string;
}

export default function GoLivePage() {
    const { user, loading: userLoading } = useAuth()

    if (userLoading)
        return <Loader />

    const DEFAULT_PARTICIPANTS: Participant[] = [
        {
            id: user?.id,
            name: user?.name,
            email: user?.email,
            role: "host"
        }
    ]

    const [participants, setParticipants] = useState<Participant[]>(DEFAULT_PARTICIPANTS)

    // const {
    //     isLoading,
    //     error,
    //     streamInfo,
    //     isStreaming,
    //     streamStatus,
    //     startStream,
    //     stopStream,
    // } = useStream()

    const handleQuickStartSubmit = async (data: QuickStartFormData) => {
        try {
            // const result = await startStream(data)
            // return result
        } catch (err) {
            console.error("Failed to start stream:", err)
            throw err
        }
    }

    const handleEndStream = async () => {
        try {
            // await stopStream()
        } catch (err) {
            console.error("Failed to stop stream:", err)
        }
    }

    // if (isStreaming && streamInfo) {
    //     return (
    //         <>
    //             <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 p-4">
    //                 <LiveConference
    //                     streamTitle={streamInfo.title || "Live Stream"}
    //                     playbackUrl={streamInfo.playbackUrl}
    //                     organizer={{
    //                         name: "NGenux Team",
    //                         role: "Host"
    //                     }}
    //                     onEndStream={handleEndStream}
    //                 />
    //             </div>
    //         </>
    //     )
    // }

    return (
      <>
      <AudioFiltersProvider>
        <LocalMediaProvider>
          <StageProvider>
            <StageBroadcastProvider>
              <AnnotationProvider>
                <VirtualBackgroundProvider>
                  <StageLayoutProvider>
                    {/* <DraggableNav className="hidden md:block" /> */}
                    <BottomNav />
                    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
                      <div className="max-w-7xl mx-auto py-2 sm:py-8 px-4">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h1 className="text-3xl font-bold tracking-tight">
                              Go Live
                            </h1>
                            <p className="text-muted-foreground mt-1">
                              Start streaming to your audience
                            </p>
                          </div>
                          {/* <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                Last stream: N/A
                            </div> */}
                        </div>

                        <div className="grid gap-8 lg:grid-cols-[1fr_300px] min-h-[calc(100vh-1\300px)]">
                          <div className="space-y-6">
                            <QuickStartForm participants={participants} />
                          </div>

                          <div className="flex flex-col gap-4">
                            <ParticipantSection
                              participants={participants}
                              setParticipants={setParticipants}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </StageLayoutProvider>
                </VirtualBackgroundProvider>
              </AnnotationProvider>
            </StageBroadcastProvider>
          </StageProvider>
        </LocalMediaProvider>
        </AudioFiltersProvider>
      </>
    );
} 