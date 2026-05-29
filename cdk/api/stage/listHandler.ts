import { scanGroups } from "./src/sdk/ddb";
import { FastifyReply, FastifyRequest } from "fastify";

export const listHandler = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  let result;

  try {
    result = await scanGroups();
  } catch (err) {
    throw err;
  }

  return reply.send(result);
};
