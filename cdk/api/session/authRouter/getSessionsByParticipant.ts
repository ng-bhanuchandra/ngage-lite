import { FastifyReply, FastifyRequest } from "fastify";
import { QueryCommand ,GetItemCommand} from "@aws-sdk/client-dynamodb";
import { dynamoDbClient } from "../../shared/helpers";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";

const handler = async (request: FastifyRequest, reply: FastifyReply) => {
  const { email } = request.requestContext.get("user");

  try {
    console.log("email", email);
    // Query the participants table to get all scheduleIds for the participant
    const participantsQueryCommand = new QueryCommand({
      TableName: process.env.PARTICIPANTS_TABLE_NAME,
      IndexName: "participantIndex",
      KeyConditionExpression: "participant = :participant",
      ExpressionAttributeValues: {
        ":participant": convertToAttr(email),
      },
    });

    const { Items: participantItems } = await dynamoDbClient.send(
      participantsQueryCommand
    );
    const scheduleIds = participantItems?.map(
      (item) => unmarshall(item).scheduleId
    );
    console.log("scheduleIds", scheduleIds);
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
    console.log("scheduledMeetings", scheduledMeetings);

    const responsePayload = [];
    for (const sched of scheduledMeetings) {
      const sessionId = sched.sessionId;
      if (!sessionId || sessionId === "NULL") {
        // no live session attached
        continue;
      }

      const sessionQuery = new GetItemCommand({
        TableName: process.env.SESSIONS_TABLE_NAME,
        Key: { id: { S: sessionId } },
      });
     
      const { Item  } = await dynamoDbClient.send(sessionQuery);

      if (!Item) {
        continue;
      }

      const live = unmarshall(Item);
      responsePayload.push({
        startTime: live.startTime ?? null,
        endTime: live.endTime ?? null,
        username: live.username ?? null,
        isSessionLive: live.isSessionLive ?? null,
        sessionType: live.sessionType ?? null,
        sessionId: live.id ?? null,
        isSessionRecorded: live?.isSessionRecorded ? true : false
      });
    }
    return reply.send(responsePayload);
  } catch (error: any) {
    console.error("Error occurred:", error);
    return reply.status(500).send({ error: "Internal Server Error" });
  }
};

export default handler;
