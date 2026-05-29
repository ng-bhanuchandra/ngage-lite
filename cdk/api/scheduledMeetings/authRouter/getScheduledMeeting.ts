import { GetItemCommand, QueryCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import {
  UNEXPECTED_EXCEPTION,
  SESSION_NOT_FOUND_EXCEPTION,
} from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";

interface GetScheduledMeetingRequestBody {
  meetingId: string;
}

const handler = async (
  request: FastifyRequest<{ Body: GetScheduledMeetingRequestBody }>,
  reply: FastifyReply
) => {
  const { meetingId } = request.body;

  try {
    const { Item } = await dynamoDbClient.send(
      new GetItemCommand({
        TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
        Key: { id: { S: meetingId } },
      })
    );

    if (!Item) {
      reply.statusCode = 404;
      return reply.send({ __type: SESSION_NOT_FOUND_EXCEPTION });
    }

    const scheduledMeeting = unmarshall(Item);

    // Include all fields from createScheduledMeeting
    const response = {
      id: scheduledMeeting.id,
      topic: scheduledMeeting.topic,
      startTime: scheduledMeeting.startTime,
      endTime: scheduledMeeting.endTime,
      timezone: scheduledMeeting.timezone,
      hostUsername: scheduledMeeting.hostUsername,
      hostSub: scheduledMeeting.hostSub,
      createdAt: scheduledMeeting.createdAt,
      status: scheduledMeeting.status,
      sessionId: scheduledMeeting.sessionId,
      participants: scheduledMeeting?.participants,
      host: scheduledMeeting?.host,
      sessionDuration: scheduledMeeting?.sessionDuration,
      description: scheduledMeeting?.description,
      maxActivePublishersCount: scheduledMeeting?.maxActivePublishersCount,
    };

    if (scheduledMeeting.sessionId && scheduledMeeting.sessionId !== "NULL") {
      const { Item: session } = await dynamoDbClient.send(
        new GetItemCommand({
          TableName: process.env.SESSIONS_TABLE_NAME,
          Key: { id: convertToAttr(scheduledMeeting.sessionId) },
        })
      );
      response["recordingUrl"] = session
        ? unmarshall(session)?.recordingUrl
        : null;
    }

    // Fetch participants for the scheduled meeting
    const participantsQueryCommand = new QueryCommand({
      TableName: process.env.PARTICIPANTS_TABLE_NAME,
      IndexName:"scheduleIdIndex",
      KeyConditionExpression: "scheduleId = :scheduleId",
      ExpressionAttributeValues: {
        ":scheduleId": convertToAttr(meetingId),
      },
    });
    const { Items: participantItems } = await dynamoDbClient.send(participantsQueryCommand);
    const participants = participantItems?.map((item) => unmarshall(item).participant);

    response.participants = participants;

    return reply.send(response);
  } catch (error) {
    console.error("Error getting scheduled meeting:", error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
