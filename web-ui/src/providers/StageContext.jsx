import React, { createContext, useMemo, useState, useContext } from "react";
import useStageSDK from "../hooks/useStageSDK";
import { UserSettingsContext } from "./UserSettingsContext.jsx";

const StageContext = createContext({
  joinStage: undefined,
  leaveStage: undefined,
  participants: [],
  setParticipants: undefined,
  localParticipant: undefined,
  setLocalParticipant:undefined,
  stageJoined: false,
  stageRef: undefined,
  strategyRef: undefined,
  moderatorsListRef: undefined,
  isInitializeComplete: false,
  recodingEnabled: false,
  setRecordingEnabled: undefined,
  chatRoomArn: undefined,
  stageInfo: undefined,
});

function StageProvider({ children }) {
  // Access stageInfo from UserSettingsContext (ES module import, no require)
  const { stageInfo } = useContext(UserSettingsContext);
  const resolvedChatRoomArn = stageInfo?.current?.chatRoomArn;
  const {
    joinStage,
    leaveStage,
    participants,
    setParticipants,
    localParticipant,
    setLocalParticipant,
    stageJoined,
    stageRef,
    strategyRef,
    moderatorsListRef,
    pendingJoinStatesRef,
    isInitializeComplete,
    recodingEnabled,
    setRecordingEnabled,
  } = useStageSDK();

  const value = useMemo(
    () => ({
      joinStage,
      leaveStage,
      participants,
      setParticipants,
      stageJoined,
      localParticipant,
      setLocalParticipant,
      stageRef,
      strategyRef,
      moderatorsListRef,
      pendingJoinStatesRef,
      isInitializeComplete,
      recodingEnabled,
      setRecordingEnabled,
  chatRoomArn: resolvedChatRoomArn,
  stageInfo,
    }),
    [
      joinStage,
      leaveStage,
      participants,
      setParticipants,
      stageJoined,
      localParticipant,
      setLocalParticipant,
      stageRef,
      strategyRef,
      moderatorsListRef,
      pendingJoinStatesRef,
      isInitializeComplete,
      recodingEnabled,
      setRecordingEnabled,
      resolvedChatRoomArn,
      stageInfo,
    ]
  );

  return (
    <StageContext.Provider value={value}>{children}</StageContext.Provider>
  );
}

export default StageProvider;
export { StageContext };
