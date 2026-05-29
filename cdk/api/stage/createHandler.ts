import { FastifyReply, FastifyRequest } from "fastify";
import { isBodyMissingKey } from "./util";
import { create } from "./src/create";
import { UserAttributes } from "./src/types";

export interface CreateStageHandlerBody {
  userId: string;
  attributes: UserAttributes;
}

export const createHandler = async (
  request: FastifyRequest<{ Body: CreateStageHandlerBody }>,
  reply: FastifyReply
) => {
  const body = request.body;
  let result;

  if (isBodyMissingKey(body, "userId")) {
    throw new Error(`Missing required parameter 'userId'`);
  }

  try {
    result = await create(body.userId, body.attributes);
  } catch (err) {
    throw err;
  }

  return reply.send(result);
};
