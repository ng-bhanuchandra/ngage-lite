import { isBodyMissingKey } from "./util";
import { FastifyReply, FastifyRequest } from "fastify";
import { deleteGroupAndResources } from "./src/delete";

export interface DeleteStageHandlerBody {
  groupId: string;
}

export const deleteHandler = async (
  request: FastifyRequest<{ Body: DeleteStageHandlerBody }>,
  reply: FastifyReply
) => {
  const body: any = request.body;
  let result;

  if (isBodyMissingKey(body, "groupId")) {
    throw new Error(`Missing required parameter 'groupId'`);
  }

  try {
    await deleteGroupAndResources(body.groupId);
    result = "";
  } catch (err) {
    throw err;
  }

  return reply.send(result);
};
