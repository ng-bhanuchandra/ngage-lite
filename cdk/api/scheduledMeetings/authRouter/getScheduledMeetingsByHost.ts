import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";
import { QueryCommand } from "@aws-sdk/client-dynamodb";
import { UserContext } from "../../channel/authorizer";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";

const handler = async (request: FastifyRequest, reply: FastifyReply) => {
  const { sub, username } = request.requestContext.get("user") as UserContext;
  try {
    const queryCommand = new QueryCommand({
      IndexName: "hostUsernameIndexV2",
      TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
      KeyConditionExpression: "hostUsername = :username",
      ExpressionAttributeValues: { ":username": convertToAttr(username) },
    });

    const { Items } = await dynamoDbClient.send(queryCommand);
    const formattedResponseBody = Items?.map(async (item) => {
      const unmarshalledItem = unmarshall(item);

      // Fetch participants for each scheduled meeting
      const participantsQueryCommand = new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE_NAME,
        IndexName:"scheduleIdIndex",
        KeyConditionExpression: "scheduleId = :scheduleId",
        ExpressionAttributeValues: {
          ":scheduleId": convertToAttr(unmarshalledItem.id),
        },
      });
      const { Items: participantItems } = await dynamoDbClient.send(participantsQueryCommand);
      const participants = participantItems?.map((item) => unmarshall(item).participant);

      unmarshalledItem.participants = participants;

      return {
        id: unmarshalledItem.id,
        topic: unmarshalledItem.topic,
        startTime: unmarshalledItem.startTime,
        endTime: unmarshalledItem.endTime,
        timezone: unmarshalledItem.timezone,
        hostUsername: unmarshalledItem.hostUsername,
        hostSub: unmarshalledItem.hostSub,
        createdAt: unmarshalledItem.createdAt,
        status: unmarshalledItem.status,
        sessionId: unmarshalledItem.sessionId,
        participants: unmarshalledItem?.participants,
        host: unmarshalledItem?.host,
        sessionDuration: unmarshalledItem?.sessionDuration,
        description: unmarshalledItem?.description,
        maxActivePublishersCount: unmarshalledItem?.maxActivePublishersCount,
        recurrenceId: unmarshalledItem.recurrenceId ?? null,
        recurring: unmarshalledItem?.recurring,
        recurrencePattern: unmarshalledItem?.recurrencePattern,
        interval: unmarshalledItem?.interval,
        daysOfWeek: unmarshalledItem?.daysOfWeek,
        monthlyBy: unmarshalledItem?.monthlyBy,
        occurrenceInMonth: unmarshalledItem?.occurrenceInMonth,
        weekday: unmarshalledItem?.weekday,
        recurrenceEndDate: unmarshalledItem?.recurrenceEndDate
      };
    });

    const resolvedResponseBody = await Promise.all(formattedResponseBody);

    return reply.send(resolvedResponseBody);
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
