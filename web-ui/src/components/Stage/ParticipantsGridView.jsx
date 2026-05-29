import ParticipantVideos from "../ParticipantsVideos";
import { StreamType } from "amazon-ivs-web-broadcast";
import { cn } from "@/lib/utils";

const ParticipantsGridView = ({
  stageJoined,
  uniqueParticipants,
  isInitializeComplete,
  activeTitleTab,
}) => {
  return (
    stageJoined && (
      <div
        className={`place-items-center h-full grid gap-1 grid-${uniqueParticipants.length} p-1`}
      >
        <ParticipantVideos
          isInitializeComplete={isInitializeComplete}
          participants={uniqueParticipants}
          participantSize={uniqueParticipants.length}
        />
      </div>
    )
  );
};
export default ParticipantsGridView;
