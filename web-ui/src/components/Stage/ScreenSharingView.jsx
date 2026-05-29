import React, { useContext } from "react";
import Participant from "../ParticipantsVideos/FeaturedParticipantVideo";
import AnnoBoard from "../AnnoBoard";
import ScreenShareAnnotation from "./ScreenShareAnnotation";
import { Crown, Mic, MicOff, VideoOff, Users,ChevronRight  } from "lucide-react";
import Video from "../StageVideo";
import { extractPrefix } from "src/utils/Helpers";
import { UserSettingsContext } from "src/providers/UserSettingsContext";
import { StageLayoutContext } from "src/providers/StageLayoutContext";
import HostPipParticipantsToggle from "../HostPipParticipantsToggle";

const ScreenSharingView = ({
  activeScreenSharer,
  rawSWidth,
  rawSHeight,
  isInitializeComplete,
  containerRef,
  whiteboarding,
  noteboarding,
  participants,
  username,
  stageInfo
}) => {
  const { isStageOwner } = useContext(UserSettingsContext);
  const { screenShareAnnotationActive } = useContext(StageLayoutContext)

  // Ensure participants is an array
  const participantsList = participants || [];

  // Find the teacher/host participant
  const teacherParticipant = participantsList.find(participant => {
    if (participant.attributes) {
      const isFeatured = participant.attributes["featured-channel-slot"] === "true";
      const attrIsHost = participant.attributes["isHost"] === "true";
      return isFeatured && attrIsHost;
    }
    return false;
  }) || (activeScreenSharer?.userId ? participantsList.find(participant => participant.userId === extractPrefix(activeScreenSharer.userId)) : null);

  // Filter out screen sharer and teacher from other participants
  const screenSharerUserId = activeScreenSharer?.userId ? extractPrefix(activeScreenSharer.userId) : null;
  const teacherUserId = teacherParticipant?.userId;
  const teacherId = teacherParticipant?.id;
  
  const otherParticipants = participantsList.filter(
    participant => 
      participant.userId !== screenSharerUserId && 
      participant.userId !== teacherUserId &&
      participant.id !== teacherId
  );


  return (
    <div className="relative w-full h-full bg-gradient-to-br from-zinc-900 to-zinc-950 flex flex-col">
      {/* Top Section - Participant Tiles with Pagination */}
      <div
        className="flex-1 bg-white/5 flex items-center justify-center"
        ref={containerRef}
      >
        {/* <div
        className="text-2xl w-full bg-gray-100  flex items-center justify-center"
        style={{ height: rawSHeight }}
      > */}
        {!!activeScreenSharer && (
          <>
            {screenShareAnnotationActive ? (
              <>
                <ScreenShareAnnotation
                  activeScreenSharer={activeScreenSharer}
                  username={username}
                  stageInfo={stageInfo}
                  isStageOwner={isStageOwner}
                />
              </>
            ) : !whiteboarding ? (
              <ParticipantComponent
                participantInfo={activeScreenSharer}
                width={rawSWidth}
                height={rawSHeight}
                isInitializeComplete={isInitializeComplete}
                activeScreenSharer={activeScreenSharer}
              />
            ) : (
              <AnnoBoard
                width={rawSWidth}
                height={rawSHeight}
                screenSharer={activeScreenSharer}
                whiteboarding={whiteboarding}
                noteboarding={noteboarding}
              />
            )}
          </>
        )}
        {/* </div> */}
      </div>
      {/* Host PIP and Participants Toggle */}
      <HostPipParticipantsToggle // TO DO
        primaryParticipant={teacherParticipant}
        participantInfo={otherParticipants}
        isStageOwner={isStageOwner}
      />

    </div>
    // <div ref={containerRef}>
    //   <ParticipantComponent
    //     participantInfo={activeScreenSharer}
    //     width={rawSWidth}
    //     height={rawSHeight}
    //     isInitializeComplete={isInitializeComplete}
    //     activeScreenSharer={activeScreenSharer}
    //   />
    // </div>
  );
};

const ParticipantComponent = ({
  participantInfo,
  width,
  height,
  isInitializeComplete,
  activeScreenSharer
}) => {
  return (
    <Participant
      participantInfo={participantInfo}
       width={width}
      height={height}
      isInitializeComplete={isInitializeComplete}
      activeScreenSharer={activeScreenSharer}
    />
  );
};
export default ScreenSharingView;
