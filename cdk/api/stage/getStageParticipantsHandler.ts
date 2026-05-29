import { FastifyReply, FastifyRequest } from "fastify";
import { getParticipants } from "./src/getStageParticipants";
import { IVSRealTime } from "aws-sdk";

interface CreateStageHandlerBody {
  stageArn: IVSRealTime.Types.StageArn;
}

export const getStageParticipantsHandler = async (
  request: FastifyRequest<{ Body: CreateStageHandlerBody }>,
  reply: FastifyReply
) => {
  console.log(request.body.stageArn);
  const participants = await getParticipants(request.body.stageArn);
  console.log("participants", participants);

  return reply.send(participants);
};
