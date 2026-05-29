import { QueryCommand, UpdateItemCommand, DeleteItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import {
  BAD_REQUEST_EXCEPTION,
  UNEXPECTED_EXCEPTION,
  SESSION_NOT_FOUND_EXCEPTION,
} from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";
import { UserContext } from "../../channel/authorizer";
import {
  batchWriteWithRetry,
  generateEvents,
  isEmailsUnique,
  isFutureDateInTimeZone,
  RecurrenceMonthPattern,
  RecurrencePattern,
  ScheduleConfig,
} from "../helper";
import {
  DATE_TIME_IN_PAST_ERROR,
  DDB_BATCH_SIZE,
  DUPLICATE_EMAILS_ERROR,
  STATUS_SCHEDULED,
} from "../constants";
import { v4 as uuidv4 } from "uuid";
import {
  batchDeleteParticipants,
  batchDeleteSessions,
} from "./deleteScheduledMeeting";
import { chunkArray } from "../../shared/utils";

interface UpdateMeetingRequestBody {
  meetingId?: string;
  topic?: string;
  startTime?: string;
  endTime?: string;
  timezone?: string;
  status?: string;
  sessionId?: string | null;
  participants?: string[];
  host?: string;
  sessionDuration?: string;
  description?: string;
  maxActivePublishersCount?: number;
  // recurrence fields:
  recurrenceId?: string;
  recurring?: boolean;
  recurrencePattern?: RecurrencePattern;
  monthlyBy?: RecurrenceMonthPattern;
  interval?: number; // e.g. every X days/weeks/months
  daysOfWeek?: number[]; // [0..6] Sunday=0
  recurrenceEndDate?: string; // ISO
  occurrenceCount?: number; // stops after N if no endDate
  occurrenceInMonth?: number;
  weekday?: number;
}

const handler = async (
  request: FastifyRequest<{
    Body: UpdateMeetingRequestBody;
  }>,
  reply: FastifyReply
) => {
  const { sub, username } = request.requestContext.get("user") as UserContext;
  let {
    meetingId,
    topic,
    startTime,
    endTime,
    timezone,
    status,
    sessionId,
    participants,
    host,
    sessionDuration,
    description,
    maxActivePublishersCount,
    recurrenceId,
    recurring,
    recurrencePattern,
    monthlyBy,
    interval,
    daysOfWeek,
    recurrenceEndDate,
    occurrenceCount,
    occurrenceInMonth,
    weekday,
  } = request.body;

  console.log("update", request.body);

  if (!meetingId && !sessionId) {
    reply.statusCode = 400;
    return reply.send({ __type: BAD_REQUEST_EXCEPTION });
  }

  if (!meetingId) {
    const queryCommand = new QueryCommand({
      TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
      IndexName: "sessionIdIndexV2",
      KeyConditionExpression: "sessionId = :sessionId",
      ExpressionAttributeValues: {
        ":sessionId": convertToAttr(sessionId),
      },
    });
    const { Items } = await dynamoDbClient.send(queryCommand);

    const session = unmarshall(Items[0]);
    meetingId = session.id;
  }
  console.log("meetingId at update Scheduled", meetingId);

  if(status===STATUS_SCHEDULED){

    if(timezone && startTime){
      if(!isFutureDateInTimeZone(timezone, startTime)) {
        reply.statusCode = 400;
        return reply.send({ __type: BAD_REQUEST_EXCEPTION, message: DATE_TIME_IN_PAST_ERROR });
      }
    }

    if(participants){
      if(!isEmailsUnique(participants)) {
        reply.statusCode = 400;
        return reply.send({ __type: BAD_REQUEST_EXCEPTION, message: DUPLICATE_EMAILS_ERROR });
      }
    }
 }
  
  if (recurrenceId) {
    try {
      if (
        !topic ||
        !startTime ||
        !endTime ||
        !timezone ||
        !status ||
        !participants ||
        !host ||
        !sessionDuration
      ) {
        reply.statusCode = 400;
        return reply.send({ __type: BAD_REQUEST_EXCEPTION });
      }
      // Delete participants for the meeting
      // 1) Assemble all meetingIds to delete
      const toDelete: string[] = [];

      const qr = new QueryCommand({
        TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME!,
        IndexName: "recurrenceIdIndex",
        KeyConditionExpression: "recurrenceId = :rid",
        ExpressionAttributeValues: {
          ":rid": convertToAttr(recurrenceId),
        },
      });
      const { Items } = await dynamoDbClient.send(qr);
      if (Items?.length) {
        for (const itm of Items) {
          const id =
            typeof itm.id === "object" && "S" in itm.id ? itm.id.S : itm.id;
          if (id) {
            if (typeof id === "string") {
              toDelete.push(id);
            }
          }
        }
      }
      console.log("scheduled ids", toDelete);
      if (!toDelete.length) {
        reply.status(404).send({ __type: SESSION_NOT_FOUND_EXCEPTION });
        return;
      }

      // 2) Delete participants first
      await batchDeleteParticipants(toDelete);

      // 3) Delete sessions
      await batchDeleteSessions(toDelete);
      //  Creating new recurring events
      const newRecurrenceId = uuidv4();
      const recurringEvents = generateEvents({
        startTime,
        endTime,
        recurring,
        recurrencePattern,
        monthlyBy,
        interval,
        daysOfWeek,
        recurrenceEndDate,
        occurrenceCount,
        occurrenceInMonth,
        weekday,
      } as ScheduleConfig);

      // 1) Prepare and batch‐write sessions
      const sessionRequests = recurringEvents.map((evt) => ({
        PutRequest: {
          Item: {
            id: convertToAttr(uuidv4()),
            topic: convertToAttr(topic),
            startTime: convertToAttr(evt.startTime),
            endTime: convertToAttr(evt.endTime),
            timezone: convertToAttr(timezone),
            hostUsername: convertToAttr(username),
            hostSub: convertToAttr(sub),
            createdAt: convertToAttr(new Date().toISOString()),
            status: convertToAttr(status),
            sessionId: convertToAttr("NULL"),
            host: convertToAttr(host),
            sessionDuration: convertToAttr(sessionDuration),
            ...(description !== "" && { description: convertToAttr(description) }),
            ...(maxActivePublishersCount !== undefined && { maxActivePublishersCount: convertToAttr(maxActivePublishersCount) }),
            recurrenceId: convertToAttr(newRecurrenceId),
            recurring: convertToAttr(recurring),
            ...(recurrencePattern !== undefined && { recurrencePattern: convertToAttr(recurrencePattern) }),
            ...(interval !== undefined && { interval: convertToAttr(interval) }),
            ...(daysOfWeek !== undefined && { daysOfWeek: convertToAttr(daysOfWeek) }),
            ...(monthlyBy !== undefined && { monthlyBy: convertToAttr(monthlyBy) }),
            ...(occurrenceInMonth !== undefined && { occurrenceInMonth: convertToAttr(occurrenceInMonth) }),
            ...(weekday !== undefined && { weekday: convertToAttr(weekday) }),
            ...(recurrenceEndDate !== undefined && { recurrenceEndDate: convertToAttr(recurrenceEndDate) }),
          },
        },
      }));
      const sessionChunks = chunkArray(sessionRequests, DDB_BATCH_SIZE);
      await Promise.all(
        sessionChunks.map((chunk) =>
          batchWriteWithRetry(chunk, process.env.SCHEDULED_SESSIONS_TABLE_NAME)
        )
      );

      // 2) Prepare and batch‐write participants
      const participantReqs: any[] = [];
      sessionRequests.forEach((req) => {
        const thisSessionId = req.PutRequest.Item.id;
        participants.forEach((email) => {
          participantReqs.push({
            PutRequest: {
              Item: {
                scheduleId: thisSessionId,
                participant: convertToAttr(email),
                participantId: convertToAttr(uuidv4()),
                recurrenceId: convertToAttr(newRecurrenceId),
              },
            },
          });
        });
      });
      const participantChunks = chunkArray(participantReqs, DDB_BATCH_SIZE);
      await Promise.all(
        participantChunks.map((chunk) =>
          batchWriteWithRetry(chunk, process.env.PARTICIPANTS_TABLE_NAME!)
        )
      );

      return reply.send({
        message: "Meeting updated successfully",
      });
    } catch (error) {
      console.error("Error Updating scheduled meeting:", error);
      reply.statusCode = 500;
      return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
    }
  }

  let updateExpression = "SET ";
  const expressionAttributeValues: { [key: string]: any } = {};
  const expressionAttributeNames: { [key: string]: string } = {};

  if (topic) {
    updateExpression += "#topic = :topic, ";
    expressionAttributeValues[":topic"] = convertToAttr(topic);
    expressionAttributeNames["#topic"] = "topic";
  }
  if (startTime) {
    updateExpression += "startTime = :startTime, ";
    expressionAttributeValues[":startTime"] = convertToAttr(startTime);
  }
  if (endTime) {
    updateExpression += "endTime = :endTime, ";
    expressionAttributeValues[":endTime"] = convertToAttr(endTime);
  }
  if (timezone) {
    updateExpression += "#timezone = :timezone, ";
    expressionAttributeValues[":timezone"] = convertToAttr(timezone);
    expressionAttributeNames["#timezone"] = "timezone";
  }
  if (status) {
    updateExpression += "#status = :status, ";
    expressionAttributeValues[":status"] = convertToAttr(status);
    expressionAttributeNames["#status"] = "status";
  }
  if (sessionId) {
    updateExpression += "sessionId = :sessionId, ";
    expressionAttributeValues[":sessionId"] = convertToAttr(sessionId);
  }
  // if (participants) {
  //   updateExpression += "participants = :participants, ";
  //   expressionAttributeValues[":participants"] = convertToAttr(participants);
  // }
  if (host) {
    updateExpression += "host = :host, ";
    expressionAttributeValues[":host"] = convertToAttr(host);
  }
  if (sessionDuration) {
    updateExpression += "sessionDuration = :sessionDuration, ";
    expressionAttributeValues[":sessionDuration"] = convertToAttr(sessionDuration);
  }
  if (description) {
    updateExpression += "description = :description, ";
    expressionAttributeValues[":description"] = convertToAttr(description);
  }
  if (maxActivePublishersCount !== undefined) {
    updateExpression += "maxActivePublishersCount = :maxActivePublishersCount, ";
    expressionAttributeValues[":maxActivePublishersCount"] = convertToAttr(maxActivePublishersCount);
  }

  updateExpression = updateExpression.slice(0, -2); // Remove trailing comma and space
  console.log("updateExpression", updateExpression);
  try {
    const result = await dynamoDbClient.send(
      new UpdateItemCommand({
        TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
        Key: {
          id: convertToAttr(meetingId),
        },
        UpdateExpression: updateExpression,
        ExpressionAttributeValues: {
          ...expressionAttributeValues,
        },
        ExpressionAttributeNames: expressionAttributeNames,
        ReturnValues: "ALL_NEW",
      })
    );

    if (!result.Attributes) {
      reply.statusCode = 404;
      return reply.send({ __type: SESSION_NOT_FOUND_EXCEPTION });
    }
    const updatedMeeting = unmarshall(result.Attributes);

    // Update participants in the participants table
    if (participants && status === STATUS_SCHEDULED) {
      // Delete existing participants for the meeting
      const deleteParticipantsCommand = new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE_NAME,
        IndexName: "scheduleIdIndex",
        KeyConditionExpression: "scheduleId = :scheduleId",
        ExpressionAttributeValues: {
          ":scheduleId": convertToAttr(meetingId),
        },
      });
      const { Items } = await dynamoDbClient.send(deleteParticipantsCommand);

      if (Items && Items.length > 0) {
        // Use Promise.all to delete all items concurrently.
        await Promise.all(
          Items.map(async (item) => {

            const participantId =
            typeof item.participantId === "object" && "S" in item.participantId
              ? item.participantId.S
              : item.participantId;
            
            const deleteKey = {
              participantId: convertToAttr(participantId),
            };
  
            await dynamoDbClient.send(
              new DeleteItemCommand({
                TableName: process.env.PARTICIPANTS_TABLE_NAME,
                Key: deleteKey,
              })
            );
          })
        );
      }

      // Add updated participants
      await Promise.all(
        participants.map(async (participant) => {
          
          const participantId = uuidv4();
  
          // Build the item based on the composite key of scheduleId and participant email.
          // We include participantId for additional tracking; it is stored as a non-key attribute.
          const item = {
            scheduleId: convertToAttr(meetingId),
            participant: convertToAttr(participant),
            participantId: convertToAttr(participantId),
          };
  
          // Use a ConditionExpression to avoid overwriting an existing participant for a session.
          await dynamoDbClient.send(
            new PutItemCommand({
              TableName: process.env.PARTICIPANTS_TABLE_NAME,
              Item: item, 
            })
          );
        })
      );
    }
    console.log("Updated meeting:", updatedMeeting);
    reply.statusCode = 200;
    return reply.send({
      message: "Meeting updated successfully",
      updatedMeeting: updatedMeeting,
    });
  } catch (error) {
    console.error("Error updating meeting:", error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
