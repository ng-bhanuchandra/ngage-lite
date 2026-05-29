import { FastifyReply, FastifyRequest } from "fastify";
import { unmarshall } from "@aws-sdk/util-dynamodb";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { generateDeterministicId, getUser } from "../../channel/helpers";
import {
  SessionType,
  ivsChatClient,
  ivsClient,
  updateDynamoItemAttributes,
} from "../../shared/helpers";
import { UserContext } from "../../channel/authorizer";
import { CreateRoomCommand } from "@aws-sdk/client-ivschat";
import { v4 } from "uuid";
import { DateTime } from "luxon";
import {
  ChannelType,
  CreateChannelCommand,
  TranscodePreset,
} from "@aws-sdk/client-ivs";

interface StartSessionRequestBody {
  sessionType: String;
  stageGroupId?: String;
  parentId?: String;
}
interface StartSessionResponseBody {
  sessionId: string;
  channelArn: string;
  chatRoomArn: string;
  channelId: string;
  channelAssetId: string;
  isSessionLive: string;
  ingestEndpoint: string;
  streamKey: string;
  streamKeyArn: string;
  playbackUrl: string;
  ingestServerUrl: string;
}
const handler = async (
  request: FastifyRequest<{ Body: StartSessionRequestBody }>,
  reply: FastifyReply
) => {
  let responseBody: StartSessionResponseBody = {
    sessionId: "",
    channelArn: "",
    chatRoomArn: "",
    channelId: "",
    channelAssetId: "",
    isSessionLive: "false",
    ingestEndpoint: "",
    streamKey: "",
    streamKeyArn: "",
    playbackUrl: "",
    ingestServerUrl: "",
  };
  const { sessionType, stageGroupId, parentId = "" } = request.body;
  const { sub, username } = request.requestContext.get("user") as UserContext;

  // const { channelArn, channelAssetId } = unmarshall(UserItem);

  // Check input
  if (!username) {
    console.error(`Missing data to start session for user: ${username}`);

    reply.statusCode = 400;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }
  try {
    const cleanedUserName = username.replace(/[^a-zA-Z0-9-_]/g, "");

    const channelName = `${cleanedUserName}s-channel`;
    const createChannelCommand = new CreateChannelCommand({
      name: channelName,
      type: process.env.IVS_CHANNEL_TYPE as ChannelType,
      preset: process.env
        .IVS_ADVANCED_CHANNEL_TRANSCODE_PRESET as TranscodePreset,
      tags: { project: process.env.PROJECT_TAG as string },
      // recordingConfigurationArn: process.env.IVS_RECORDING_CONFIGURATION_ARN, 
      //Enable this for recording
    });
    const { channel, streamKey } = await ivsClient.send(createChannelCommand);

    const channelArn = channel?.arn;
    const ingestEndpoint = channel?.ingestEndpoint;
    const streamKeyValue = streamKey?.value;
    const streamKeyArn = streamKey?.arn;
    const playbackUrl = channel?.playbackUrl;
    const channelAssetId = generateDeterministicId(sub);
    const channelId = generateDeterministicId(sub);

    if (
      !channelArn ||
      !ingestEndpoint ||
      !streamKeyArn ||
      !streamKeyValue ||
      !playbackUrl
    ) {
      throw new Error(
        `Missing values in the IVS response:\nchannelArn: ${channelArn}\ningestEndpoint: ${ingestEndpoint}\nstreamKeyArn: ${streamKeyArn}\nstreamKeyValue: ${streamKeyValue}\nplaybackUrl: ${playbackUrl}`
      );
    }

    const createRoomCommand = new CreateRoomCommand({
      name: `${cleanedUserName}s-room`,
      tags: { project: process.env.PROJECT_TAG as string },
      loggingConfigurationIdentifiers: [
        process.env.IVS_CHAT_LOGGING_CONFIGURATION_ARN,
      ],
    });
    const chatRoom = await ivsChatClient.send(createRoomCommand);
    const sessionId = v4();
    const chatRoomArn = chatRoom.arn;
    const startTime = DateTime.now().toUnixInteger();

    if (sessionType === SessionType.broadCast) {
      await updateDynamoItemAttributes({
        attributes: [
          { key: "channelArn", value: channelArn },
          { key: "chatRoomArn", value: chatRoomArn },
          { key: "username", value: username },
          { key: "channelId", value: channelId },
          { key: "channelAssetId", value: channelAssetId },
          { key: "channelAssets", value: {} },
          { key: "isSessionLive", value: "true" },
          { key: "startTime", value: startTime },
          { key: "sessionType", value: sessionType },
          { key: "ingestEndpoint", value: ingestEndpoint },
          { key: "playbackUrl", value: playbackUrl },
          { key: "streamKeyArn", value: streamKeyArn },
          { key: "streamKey", value: streamKeyValue },
        ],
        primaryKey: { key: "id", value: sessionId },
        tableName: process.env.SESSIONS_TABLE_NAME,
      });
    } else {
      await updateDynamoItemAttributes({
        attributes: [
          { key: "channelArn", value: channelArn },
          { key: "chatRoomArn", value: chatRoomArn },
          { key: "username", value: username },
          { key: "channelId", value: channelId },
          { key: "channelAssetId", value: channelAssetId },
          { key: "channelAssets", value: {} },
          { key: "isSessionLive", value: "true" },
          { key: "startTime", value: startTime },
          { key: "sessionType", value: sessionType },
          { key: "stageGroupId", value: stageGroupId },
          { key: "parentId", value: parentId },
          { key: "ingestEndpoint", value: ingestEndpoint },
          { key: "playbackUrl", value: playbackUrl },
          { key: "streamKeyArn", value: streamKeyArn },
          { key: "streamKey", value: streamKeyValue },
        ],
        primaryKey: { key: "id", value: sessionId },
        tableName: process.env.SESSIONS_TABLE_NAME,
      });
    }
    responseBody.channelArn = channelArn;
    responseBody.channelId = channelId;
    responseBody.channelAssetId = channelAssetId;
    responseBody.isSessionLive = "true";
    responseBody.sessionId = sessionId;
    responseBody.chatRoomArn = chatRoomArn;
    responseBody.ingestEndpoint = ingestEndpoint;
    responseBody.streamKey = streamKeyValue;
    responseBody.streamKeyArn = streamKeyArn;
    responseBody.playbackUrl = playbackUrl;
    responseBody.ingestServerUrl = `rtmps://${ingestEndpoint}:443/app/`;
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send(responseBody);
};

export default handler;
