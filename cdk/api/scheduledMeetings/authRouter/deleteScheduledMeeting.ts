import { DeleteItemCommand, QueryCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr } from "@aws-sdk/util-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import {
  BAD_REQUEST_EXCEPTION,
  UNEXPECTED_EXCEPTION,
  SESSION_NOT_FOUND_EXCEPTION,
} from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";
import { UserContext } from "../../channel/authorizer";
import { chunkArray } from "../../shared/utils";
import { DDB_BATCH_SIZE } from "../constants";
import { batchWriteWithRetry } from "../helper";

interface DeleteScheduledMeetingRequestBody {
  meetingId?: string;
  recurrenceId?: string;
}

/**
 * Build delete requests for a list of PK-only keys.
 */
function buildDeleteRequests(keys: Record<string, any>[]) {
  return keys.map((Key) => ({
    DeleteRequest: { Key },
  }));
}

/**
 * Delete all participants for the given meetingIds using batch writes with retry.
 */
export async function batchDeleteParticipants(meetingIds: string[]) {
  const allParticipantKeys: Record<string, any>[] = [];

  // 1) Query participants by scheduleIdIndex for each meetingId
  await Promise.all(
    meetingIds.map(async (mid) => {
      const pq = new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE_NAME!,
        IndexName: "scheduleIdIndex",
        KeyConditionExpression: "scheduleId = :sid",
        ExpressionAttributeValues: {
          ":sid": convertToAttr(mid),
        },
      });
      const { Items } = await dynamoDbClient.send(pq);
      if (Items?.length) {
        for (const item of Items) {
          const pid =
            typeof item.participantId === "object" && "S" in item.participantId
              ? item.participantId.S
              : item.participantId;
          allParticipantKeys.push({ participantId: convertToAttr(pid) });
        }
      }
    })
  );

  if (!allParticipantKeys.length) return;

  // 2) Chunk into delete requests
  const deleteRequests = buildDeleteRequests(allParticipantKeys);
  const batches = chunkArray(deleteRequests, DDB_BATCH_SIZE);

  // 3) Execute each batch with retry
  for (const batch of batches) {
    await batchWriteWithRetry(batch, process.env.PARTICIPANTS_TABLE_NAME!);
  }
}

/**
 * Delete all scheduled sessions for the given meetingIds using batch writes with retry.
 */
export async function batchDeleteSessions(meetingIds: string[]) {
  const sessionKeys = meetingIds.map((mid) => ({
    id: convertToAttr(mid),
  }));

  const deleteRequests = buildDeleteRequests(sessionKeys);
  const batches = chunkArray(deleteRequests, DDB_BATCH_SIZE);

  for (const batch of batches) {
    await batchWriteWithRetry(
      batch,
      process.env.SCHEDULED_SESSIONS_TABLE_NAME!
    );
  }
}

const handler = async (
  request: FastifyRequest<{
    Body: DeleteScheduledMeetingRequestBody;
  }>,
  reply: FastifyReply
) => {
  const { username } = request.requestContext.get("user") as UserContext;
  const { meetingId, recurrenceId } = request.body;

  if (!meetingId && !recurrenceId) {
    reply.statusCode = 400;
    return reply.send({ __type: BAD_REQUEST_EXCEPTION });
  }

  try {
    // Delete participants for the meeting
    // 1) Assemble all meetingIds to delete
    const toDelete: string[] = [];
    if(meetingId) {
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
      // IMPORTANT: You must delete items by referencing the table's primary key.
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
    
    const result = await dynamoDbClient.send(
      new DeleteItemCommand({
        TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
        Key: {
          id: convertToAttr(meetingId),
        },
        ReturnValues: "ALL_OLD",
      })
    );

    if (!result.Attributes) {
      reply.statusCode = 404;
      return reply.send({ __type: SESSION_NOT_FOUND_EXCEPTION });
    }

    reply.statusCode = 200;
    return reply.send({ message: "Scheduled meeting deleted successfully" });
  } 

  if (recurrenceId) {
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

  // 4) Response
  const msg =
    toDelete.length === 1
      ? "Scheduled meeting deleted successfully"
      : `Deleted ${toDelete.length} scheduled meetings successfully`;
  reply.status(200).send({ message: msg });
  
  } catch (error) {
    console.error("Error deleting scheduled meeting:", error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
