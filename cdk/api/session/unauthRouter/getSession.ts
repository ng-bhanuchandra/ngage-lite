import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";
import { QueryCommand } from "@aws-sdk/client-dynamodb";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import {
  ChannelDbRecord,
  dynamoDbClient,
  SessionDbRecord,
} from "../../shared/helpers";
import { getSession } from "../../channel/helpers";

interface GetSessionResponseBody extends SessionDbRecord {
  channel: Partial<SessionDbRecord>;
}

interface GetSessionRequestBody {
  sessionId: string;
}

const handler = async (
  request: FastifyRequest<{ Body: GetSessionRequestBody }>,
  reply: FastifyReply
) => {
  // const { sub, username } = request.requestContext.get('user') as UserContext;
  const { sessionId } = request.body;

  let responseBody: GetSessionResponseBody = {
    id: sessionId,
    channelArn: "",
    channel: {},
  };

  try {
    const { Item = {} } = await getSession(sessionId);
    const {
      channelArn,
      username,
      chatRoomArn,
      isSessionLive,
      channelAssetId,
      channelAssets,
      sessionType,
      startTime,
      endTime,
      stageGroupId,
      parentId,
      isStageBroadcast,
      ingestEndpoint,
      streamKey,
      streamKeyArn,
      playbackUrl,
      ingestServerUrl,
      participants,
      isRecording
    } = unmarshall(Item);

    // const queryCommand = new QueryCommand({
    //   TableName: process.env.CHANNELS_TABLE_NAME,
    //   IndexName: 'channelArnIndex',
    //   KeyConditionExpression: 'channelArn = :channelArn',
    //   ExpressionAttributeValues: {
    //     ':channelArn': convertToAttr(channelArn)
    //   }
    // });

    // const { Items = [] } = await dynamoDbClient.send(queryCommand);
    // const channelData = unmarshall(Items[0]);
    responseBody.chatRoomArn = chatRoomArn;
    responseBody.endTime = endTime;
    responseBody.startTime = startTime;
    responseBody.isSessionLive = isSessionLive;
    responseBody.username = username;
    responseBody.isRecording = isRecording ?? false;
    responseBody.channel = {
      ingestEndpoint,
      streamKey,
      streamKeyArn,
      playbackUrl,
      ingestServerUrl,
      channelArn,
      username,
      channelAssetId,
      channelAssets,
    };
    responseBody.sessionType = sessionType;
    responseBody.stageGroupId = stageGroupId;
    responseBody.parentId = parentId;
    responseBody.isStageBroadcast = isStageBroadcast;
    responseBody.participants = participants;
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send(responseBody);
};

export default handler;
