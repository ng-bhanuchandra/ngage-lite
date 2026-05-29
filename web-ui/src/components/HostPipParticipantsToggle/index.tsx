import { useState } from "react";
import { ChevronRight, Users, Crown, VideoOff } from "lucide-react";
import Video from "../StageVideo";
import { ScrollArea } from "@/componentsv2/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "src/providers/AuthTokenProvider";

interface Participant {
    id: string;
    userId: string;
    streams: any[];
    // Optionally, a participant may have an attributes object.
    attributes?: {
        [key: string]: string;
    };
    // Add other participant properties as needed
}

interface HostPipParticipantsToggleProps {
    primaryParticipant:any;
    participantInfo:any;
  isStageOwner: boolean;
  showPagination: boolean;
}

export default function HostPipParticipantsToggle({
  primaryParticipant, // Host(s)
  participantInfo, // Remaining participants
  isStageOwner,
  showPagination=false,
}: HostPipParticipantsToggleProps) {
  const [showParticipants, setShowParticipants] = useState<boolean>(true);

  const { user } = useAuth();

  // Handle case where primaryParticipant might be an array
  const actualPrimaryParticipant = Array.isArray(primaryParticipant)
    ? primaryParticipant[0]
    : primaryParticipant;

  // Ensure participantInfo is always an array
  const actualParticipantInfo = Array.isArray(participantInfo)
    ? participantInfo
    : [];

  return (
    <>
      {/* Primary Participant - Bottom Right */}
      {actualPrimaryParticipant && (
        <div className="absolute bottom-4 right-4 z-20">
          <div
            className={cn(
              "rounded-xl overflow-hidden bg-zinc-800 shadow-lg border border-amber-500/50 transition-all duration-300",
              "h-26 w-48"
            )}
          >
            <Video
              className="w-full h-full"
              participant={actualPrimaryParticipant}
              streamsToDisplay={actualPrimaryParticipant?.streams || []}
              username={actualPrimaryParticipant?.userId ?? "Participant"}
              isHost={
                isStageOwner ||
                actualPrimaryParticipant?.attributes?.["isHost"] === "true"
              }
              participantSize={1}
            />
          </div>
        </div>
      )}

      {/* Remaining Participants - Top Left (Collapsible) */}
      {showPagination && actualParticipantInfo && actualParticipantInfo.length > 0 && (
          <div
            className={cn(
              "absolute top-4 left-4 right-4 transition-all duration-300 flex items-center gap-2 z-20",
              "max-w-[calc(100vw-2rem)]"
            )}
          >
            {/* Toggle Participants Button */}
            <button
              onClick={() => setShowParticipants(!showParticipants)}
              className="bg-black/40 hover:bg-black/60 text-white rounded-lg p-1.5 transition-colors z-10 flex-shrink-0"
            title={showParticipants ? "Hide participants" : "Show participants"}
            >
              {showParticipants ? (
                <ChevronRight className="h-4 w-4 rotate-180" />
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Users className="h-4 w-4" />
                  {actualParticipantInfo.length > 0 && (
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                  )}
                </div>
              )}
            </button>

            {/* Horizontal Container for Top Left Participants */}
            {showParticipants && (
              <div className="flex-1 overflow-x-auto overflow-y-hidden scrollbar-hide">
                <div className="flex space-x-2">
                  {actualParticipantInfo.map(
                    (participantAndStreamInfo, index) => {
                      const isCurrentUser =
                        participantAndStreamInfo.userId === user?.name;
                      return (
                        <div
                          key={participantAndStreamInfo.id}
                          className={cn(
                            "rounded-xl overflow-hidden bg-zinc-800 shadow-lg transition-all duration-300 flex-shrink-0",
                            isCurrentUser
                              ? "border-2 border-blue-500/50 h-16 w-28"
                              : "border border-white/10 h-16 w-28 opacity-80 hover:opacity-100"
                          )}
                        >
                          <Video
                            className="w-full h-full object-cover"
                            participant={participantAndStreamInfo}
                            streamsToDisplay={
                              participantAndStreamInfo?.streams || []
                            }
                            username={
                              isCurrentUser
                                ? user?.name
                                : participantAndStreamInfo?.userId ?? "Unknown"
                            }
                            participantSize={index + 1}
                          />
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>
        )}
    </>
  );
}
