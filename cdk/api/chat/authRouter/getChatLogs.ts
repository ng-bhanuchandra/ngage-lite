import { unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { getSession } from "../../channel/helpers";
import {
  CloudWatchLogsClient,
  FilterLogEventsCommand,
} from "@aws-sdk/client-cloudwatch-logs";
interface GetChatLogsResponseBody {
  id: string;
  chatRoomArn: string;
  events: {};
}

interface GetChatLogsRequestBody {
  sessionId: string;
}

const handler = async (
  request: FastifyRequest<{ Body: GetChatLogsRequestBody }>,
  reply: FastifyReply
) => {
  // const { sub, username } = request.requestContext.get('user') as UserContext;
  const { sessionId } = request.body;

  let responseBody: GetChatLogsResponseBody = {
    id: sessionId,
    chatRoomArn: "",
    events: {},
  };

  try {
    const { Item = {} } = await getSession(sessionId);
    const { chatRoomArn } = unmarshall(Item);

    const cloudwatchClient = new CloudWatchLogsClient();

    const chatRoomArnSuffix = chatRoomArn?.split(":room/")[1];
    const date = new Date();

    const filterLogEventsInput = {
      logGroupName: process.env.IVS_CHAT_LOG_GROUP_NAME,
      logStreamNames: [`aws/IVSChatLogs/1.0/room_${chatRoomArnSuffix}`], //ChatRoomArm suffix
      startTime: date.setMinutes(date.getMinutes() - 60), // 1 hour data
    };
    const filterLogEventsRequest = new FilterLogEventsCommand(
      filterLogEventsInput
    );
    const filterLogEventsResponse = await cloudwatchClient.send(
      filterLogEventsRequest
    );
    const events = filterLogEventsResponse.events.map((e) =>
      JSON.parse(e.message)
    );
    responseBody.chatRoomArn = chatRoomArn;
    responseBody.events = { ...events };
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send(responseBody);
};

export default handler;
