import { IVSRealTime } from "aws-sdk";
import { getParticipantConnectionStatus } from "./sdk/realtime";

export const getParticipantStatus = async (
  stageArn: IVSRealTime.Types.StageArn,
  participantId: IVSRealTime.Types.ParticipantTokenUserId
) => {
  return await getParticipantConnectionStatus({ stageArn, participantId });
};
