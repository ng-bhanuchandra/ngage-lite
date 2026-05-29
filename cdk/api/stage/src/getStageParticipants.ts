import { IVSRealTime } from "aws-sdk";
import { getActiveStageParticipants } from "./sdk/realtime";

export const getParticipants = async (stageArn: IVSRealTime.Types.StageArn) => {
  return await getActiveStageParticipants(stageArn);
};
