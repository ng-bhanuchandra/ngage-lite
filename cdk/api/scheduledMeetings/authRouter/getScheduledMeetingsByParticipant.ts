import { QueryCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";

const handler = async (request: FastifyRequest, reply: FastifyReply) => {
  const { email } = request.requestContext.get("user");

  try {
    // Query the participants table to get all scheduleIds for the participant
    const participantsQueryCommand = new QueryCommand({
      TableName: process.env.PARTICIPANTS_TABLE_NAME,
      IndexName: "participantIndex",
      KeyConditionExpression: "participant = :participant",
      ExpressionAttributeValues: {
        ":participant": convertToAttr(email),
      },
    });

    const { Items: participantItems } = await dynamoDbClient.send(participantsQueryCommand);
    const scheduleIds = participantItems?.map((item) => unmarshall(item).scheduleId);

    if (!scheduleIds || scheduleIds.length === 0) {
      return reply.send([]); // No scheduled meetings found for the participant
    }

    // Fetch scheduled meetings for the retrieved scheduleIds
    const scheduledMeetings = [];
    for (const scheduleId of scheduleIds) {
      const scheduledMeetingQueryCommand = new QueryCommand({
        TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
        KeyConditionExpression: "id = :id",
        ExpressionAttributeValues: {
          ":id": convertToAttr(scheduleId),
        },
      });

      const { Items } = await dynamoDbClient.send(scheduledMeetingQueryCommand);
      if (Items && Items.length > 0) {
        const scheduledMeeting = unmarshall(Items[0]);
        scheduledMeetings.push(scheduledMeeting);
      }
    }

    return reply.send(scheduledMeetings);
  } catch (error) {
    console.error("Error fetching scheduled meetings by participant:", error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;