import { disconnect } from "./src/disconnect";
import { isBodyMissingKey } from "./util";
import { FastifyReply, FastifyRequest } from "fastify";

export interface StageDisconnectHandlerBody {
  groupId: string;
  userId: string;
  participantId: string;
  reason: string;
}
export const stageDisconnectHandler = async (
  request: FastifyRequest<{ Body: StageDisconnectHandlerBody }>,
  reply: FastifyReply
) => {
  let body: any = request.body;
  let result;

  if (isBodyMissingKey(body, "groupId")) {
    throw new Error(`Missing required parameter 'groupId'`);
  }

  if (isBodyMissingKey(body, "userId")) {
    throw new Error(`Missing required parameter 'userId'`);
  }

  if (isBodyMissingKey(body, "participantId")) {
    throw new Error(`Missing required parameter 'participantId'`);
  }

  try {
    await disconnect(
      body.groupId,
      body.userId,
      body.participantId,
      body.reason || ""
    );
    result = { status: "success" };
  } catch (err) {
    throw err;
  }

  return reply.send(result);
};
