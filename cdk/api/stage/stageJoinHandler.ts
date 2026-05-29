import { FastifyReply, FastifyRequest } from "fastify";
import { isBodyMissingKey } from "./util";
import { join } from "./src/join";
import { UserAttributes } from "./src/types";

export interface StageJoinHandlerBody {
  groupId: string;
  userId: string;
  attributes: UserAttributes;
}

export const stageJoinHandler = async (
  request: FastifyRequest<{ Body: StageJoinHandlerBody }>,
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

  if (isBodyMissingKey(body, "attributes")) {
    throw new Error(`Missing required parameter 'attributes'`);
  }

  try {
    result = await join(body.groupId, body.userId, body.attributes || {});
  } catch (err) {
    throw err;
  }

  return reply.send(result);
};
