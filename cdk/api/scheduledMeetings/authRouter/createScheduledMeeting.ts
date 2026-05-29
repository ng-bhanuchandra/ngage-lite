import { PutItemCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";
import { v4 as uuidv4 } from "uuid";

import {
  BAD_REQUEST_EXCEPTION,
  UNEXPECTED_EXCEPTION,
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
import { DATE_TIME_IN_PAST_ERROR, DUPLICATE_EMAILS_ERROR } from "../constants";
import { chunkArray } from "../../shared/utils";

interface ScheduleMeetingRequestBody {
  topic: string;
  startTime: string;
  endTime: string;
  timezone: string;
  status: string;
  sessionId: string | null;
  participants: string[];
  host: string;
  sessionDuration: string;
  description?: string;
  maxActivePublishersCount?: number;
  // recurrence fields:
  recurring: boolean;
  recurrencePattern?: RecurrencePattern;
  monthlyBy?: RecurrenceMonthPattern;
  interval?: number; // e.g. every X days/weeks/months
  daysOfWeek?: number[]; // [0..6] Sunday=0
  recurrenceEndDate?: string; // ISO
  occurrenceCount?: number; // stops after N if no endDate
  occurrenceInMonth?: number;
  weekday?: number;
}

// DynamoDB batch‐write limits
const BATCH_WRITE_LIMIT = 25;

const handler = async (
  request: FastifyRequest<{
    Body: ScheduleMeetingRequestBody;
  }>,
  reply: FastifyReply
) => {
  const { sub, username } = request.requestContext.get("user") as UserContext;
  const {
    topic,
    startTime,
    endTime,
    timezone,
    status,
    participants,
    host,
    sessionDuration,
    description = "",
    maxActivePublishersCount,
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

  if (!isFutureDateInTimeZone(timezone, startTime)) {
    reply.statusCode = 400;
    return reply.send({
      __type: BAD_REQUEST_EXCEPTION,
      message: DATE_TIME_IN_PAST_ERROR,
    });
  }

  if (!isEmailsUnique(participants)) {
    reply.statusCode = 400;
    return reply.send({
      __type: BAD_REQUEST_EXCEPTION,
      message: DUPLICATE_EMAILS_ERROR,
    });
  }

  const scheduledSessionId = uuidv4();
  const newRecurrenceId = uuidv4();

  try {
    if (!recurring) {
      await dynamoDbClient.send(
        new PutItemCommand({
          TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
          Item: {
            id: convertToAttr(scheduledSessionId),
            topic: convertToAttr(topic),
            startTime: convertToAttr(startTime),
            endTime: convertToAttr(endTime),
            timezone: convertToAttr(timezone),
            hostUsername: convertToAttr(username),
            hostSub: convertToAttr(sub),
            createdAt: convertToAttr(new Date().toISOString()),
            status: convertToAttr(status),
            sessionId: convertToAttr("NULL"),
            host: convertToAttr(host),
            sessionDuration: convertToAttr(sessionDuration),
            recurrenceId: convertToAttr(newRecurrenceId),
            // NOTE: Only include when defined to avoid DynamoDB null issues
            ...(maxActivePublishersCount !== undefined && {
              maxActivePublishersCount: convertToAttr(maxActivePublishersCount),
            }),
            ...(description !== "" && {
              description: convertToAttr(description),
            }),
          },
        })
      );

      // Store participants in the participants table using Promise.all
      await Promise.all(
        participants.map(async (participant) => {
          const participantId = uuidv4();

          // Build the item based on the composite key of scheduleId and participant email.
          // We include participantId for additional tracking; it is stored as a non-key attribute.
          const item = {
            scheduleId: convertToAttr(scheduledSessionId),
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

      reply.statusCode = 201;
      return reply.send({ scheduledSessionId });
    } else {
      const recurrenceId = uuidv4();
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
        recurrenceId,
      } as ScheduleConfig);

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
            ...(description !== "" && {
              description: convertToAttr(description),
            }),
            ...(maxActivePublishersCount !== undefined && {
              maxActivePublishersCount: convertToAttr(maxActivePublishersCount),
            }),
            recurrenceId: convertToAttr(recurrenceId),
            recurring: convertToAttr(recurring),
            ...(recurrencePattern !== undefined && {
              recurrencePattern: convertToAttr(recurrencePattern),
            }),
            ...(interval !== undefined && {
              interval: convertToAttr(interval),
            }),
            ...(daysOfWeek !== undefined && {
              daysOfWeek: convertToAttr(daysOfWeek),
            }),
            ...(monthlyBy !== undefined && {
              monthlyBy: convertToAttr(monthlyBy),
            }),
            ...(occurrenceInMonth !== undefined && {
              occurrenceInMonth: convertToAttr(occurrenceInMonth),
            }),
            ...(weekday !== undefined && { weekday: convertToAttr(weekday) }),
            ...(recurrenceEndDate !== undefined && {
              recurrenceEndDate: convertToAttr(recurrenceEndDate),
            }),
          },
        },
      }));
      const sessionChunks = chunkArray(sessionRequests, BATCH_WRITE_LIMIT);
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
                recurrenceId: convertToAttr(recurrenceId),
              },
            },
          });
        });
      });
      const participantChunks = chunkArray(participantReqs, BATCH_WRITE_LIMIT);
      await Promise.all(
        participantChunks.map((chunk) =>
          batchWriteWithRetry(chunk, process.env.PARTICIPANTS_TABLE_NAME!)
        )
      );

      return reply.status(201).send({ recurrenceId });
    }
  } catch (error) {
    console.error("Error scheduling meeting:", error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
