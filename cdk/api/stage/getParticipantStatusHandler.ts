import { FastifyReply, FastifyRequest } from "fastify";
import { getParticipantStatus } from "./src/getParticipantStatus";
import { IVSRealTime } from "aws-sdk";

interface GetParticipantStatusBody {
  stageArn: IVSRealTime.Types.StageArn;
  participantId: IVSRealTime.Types.ParticipantTokenUserId;
}

export const getParticipantStatusHandler = async (
  request: FastifyRequest<{ Body: GetParticipantStatusBody }>,
  reply: FastifyReply
) => {
  console.log("Checking participant status for:", request.body.participantId);
  const status = await getParticipantStatus(
    request.body.stageArn,
    request.body.participantId
  );
  console.log("Participant status:", status);

  return reply.send(status);
};
