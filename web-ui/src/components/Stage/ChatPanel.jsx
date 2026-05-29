import React, { useContext } from "react";
import Chat from "../Chat";
import { AnnotationContext } from "../../providers/AnnotationContext";

const StageChatPanel = ({
  participants,
  stageInfo,
  handleLeaveStage,
  handleRemoveUser,
  isStageOwner,
  stageJoined,
  handleMetadataInBroadcast,
  handleScreenShareParticipant,
  setWhiteboardActive,
  chatPanelOpen,
  toggleChatPanel,
  layout = "list",
  setActiveTab,
  activeTab,
  setChatRoomData,
  setIsModerator,
  setChatSessionDetails,
  setIsRecordingInProgress,
  isSidebarOpen,
  setIsSidebarOpen,
  setActiveTitleTab,
  activeTitleTab,
  audioVideoIssueUsers,
  setAudioVideoIssueUsers,
  setScreenShareAnnotationActive,
  setTotalParticipantCount
}) => {
  const { chatRef, annotationReceiver } = useContext(AnnotationContext);

  // Function to filter unique participants
  const getUniqueParticipants = () => {
    return participants?.filter(
      (participant, index, array) =>
        index ===
        array.findIndex(
          (p) =>
            p.participant?.id === participant.participant?.id &&
            p.userId === participant.userId
        )
    );
  };

  const uniqueParticipants = getUniqueParticipants();

  return (
    <>
      {stageJoined && (
        <Chat
          stageParticipants={uniqueParticipants}
          mode={
            stageInfo?.current?.isStageBroadcast === true ? "HYBRID" : "CLASS"
          }
          handleLeaveStage={handleLeaveStage}
          handleRemoveStageUser={handleRemoveUser}
          isStageOwner={isStageOwner}
          stageJoined={stageJoined}
          handleMetadataInBroadcast={handleMetadataInBroadcast}
          handleScreenShareParticipant={handleScreenShareParticipant}
          ref={chatRef}
          annotationReceiver={annotationReceiver}
          setWhiteboardActive={setWhiteboardActive}
          toggleChatPanel={toggleChatPanel}
          layout={layout}
          setActiveTab={setActiveTab}
          activeTab={activeTab}
          setChatRoomData={setChatRoomData}
          setIsModerator={setIsModerator}
          setChatSessionDetails={setChatSessionDetails}
          setIsRecordingInProgress={setIsRecordingInProgress}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          setActiveTitleTab={setActiveTitleTab}
          activeTitleTab={activeTitleTab}
          audioVideoIssueUsers={audioVideoIssueUsers}
          setAudioVideoIssueUsers={setAudioVideoIssueUsers}
          setScreenShareAnnotationActive={setScreenShareAnnotationActive}
          setTotalParticipantCount={setTotalParticipantCount}
        />
      )}
    </>
  );
};
export default StageChatPanel;
