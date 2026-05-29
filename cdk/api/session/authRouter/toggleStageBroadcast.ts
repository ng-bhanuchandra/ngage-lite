import { FastifyReply, FastifyRequest } from "fastify";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { updateDynamoItemAttributes } from "../../shared/helpers";
import { getSession } from "../../channel/helpers";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import {
  startComposition,
  stopComposition,
} from "../../stage/src/sdk/realtime";

interface ToggleSessionBroadcastRequestBody {
  sessionId: string;
  isStageBroadcast: boolean;
}

const handler = async (
  request: FastifyRequest<{ Body: ToggleSessionBroadcastRequestBody }>,
  reply: FastifyReply
) => {
  const { sessionId, isStageBroadcast } = request.body;

  try {
    const { Item = {} } = await getSession(sessionId);
    const { stageGroupId, channelArn, compositionArn } = unmarshall(Item);

    const attributes: { key: string; value: any }[] = [
      { key: "isStageBroadcast", value: isStageBroadcast },
    ];

    if (isStageBroadcast) {
      const {
        composition: { arn: newCompositionArn },
      } = await startComposition(
        stageGroupId,
        channelArn,
        false, // TODO CONFIGURATION
        process.env.IVS_ENCODER_CONFIGURATION_ARN,
      );
      attributes.push({
        key: "channelCompositionArn",
        value: newCompositionArn,
      });
    } else {
      await stopComposition(compositionArn);
    }

    await updateDynamoItemAttributes({
      attributes: attributes,
      primaryKey: { key: "id", value: sessionId },
      tableName: process.env.SESSIONS_TABLE_NAME,
    });
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send({});
};

export default handler;
