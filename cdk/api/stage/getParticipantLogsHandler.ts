import getChatLogs from "../chat/authRouter/getChatLogs";
import { FastifyReply, FastifyRequest } from "fastify";
import { getSession } from "../channel/helpers";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import {
  CloudWatchLogsClient,
  FilterLogEventsCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import { UNEXPECTED_EXCEPTION } from "../shared/constants";

interface GetChatLogsRequestBody {
  sessionId: string;
}

interface UserType {
  name: string;
  startTime: null | string;
  endTime: null | string;
}

interface GetChatLogsResponseBody {
  id: string;
  chatRoomArn: string;
  events: any[]; // Initialize as empty array
}
export const getParticipantLogsHandler = async (
  request: FastifyRequest<{ Body: GetChatLogsRequestBody }>,
  reply: FastifyReply
) => {
  console.log("request", request.body);
  const { sessionId } = request.body;
  let users: UserType[] = [];
  try {
  const { Item = {} } = await getSession(sessionId);
    const { chatRoomArn } = unmarshall(Item);
    console.log("chatRoomArn", chatRoomArn);
    const formatDate = (utcString) => {
        const utcDate = new Date(utcString);
        return utcDate.toLocaleDateString("en-US",{ timeZone: "Asia/Kolkata" })
    }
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
    console.log("filterLogEventsResponse",JSON.stringify(filterLogEventsResponse))
    const events = filterLogEventsResponse.events.map((e) =>
      JSON.parse(e.message)
    );
    // const chatLogsResponse: GetChatLogsResponseBody = await getChatLogs(
    //   request,
    //   reply
    // );
    console.log("events", JSON.stringify(events));
    events.forEach((event) => {
      if (event.payload.EVENTNAME === "app:USER_JOIN") {
        const findUser = users.find(
          (u) => u.name === event.payload.Attributes.joinedUsername
        );
        if (findUser === undefined) {
          users.push({
            name: event.payload.Attributes.joinedUsername,
            startTime: formatDate(event.event_timestamp),
            endTime: null,
          });
        }
      } else if (event.payload.EVENTNAME === "app:USER_LEAVE") {
        const userToUpdate = users.find(
          (u) => u.name === event.payload.Attributes.leftUsername
        );
        if (userToUpdate) {
          userToUpdate.endTime = formatDate(event.event_timestamp);
        }
      }
    });
    console.log("users", JSON.stringify(users));
    reply.statusCode = 200;
    return reply.send({ users });
  } catch (error) {
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};
