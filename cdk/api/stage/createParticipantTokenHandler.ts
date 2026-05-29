import { FastifyReply, FastifyRequest } from "fastify";
import { createTokens } from "./src/tokens";
import { UserAttributes } from "./src/types";

interface CreateParticipantTokenBody {
  stageId: string;
  userId: string;
  attributes: UserAttributes;
}

export const createParticipantTokenHandler = async (
  request: FastifyRequest<{ Body: CreateParticipantTokenBody }>,
  reply: FastifyReply
) => {
  const { stageId, userId, attributes } = request.body;
  console.log("stageId", stageId, "userId", userId, "attributes", attributes);

  const { stageTokenData } = await createTokens(stageId, userId, attributes);

  return reply.send({
    id: stageId,
    token: stageTokenData,
  });
};
