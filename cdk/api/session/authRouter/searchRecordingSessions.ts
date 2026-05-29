import { FastifyReply, FastifyRequest } from "fastify";
import {
  ScanCommand,
  QueryCommand,
  BatchGetItemCommand,
} from "@aws-sdk/client-dynamodb";
import { dynamoDbClient } from "../../shared/helpers";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { BAD_REQUEST_EXCEPTION, UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { chunkArray } from "../../shared/utils";
import { summaryTextError } from "../constants";

interface SearchRecordings {
  summaryText: string;
  limit?: number; // max items per page
  lastEvaluatedKey?: Record<string, any>; // opaque bookmark
}

const handler = async (
  request: FastifyRequest<{ Body: SearchRecordings }>,
  reply: FastifyReply
) => {
  const { summaryText, limit = 40, lastEvaluatedKey } = request.body;
  const { username, email } = request.requestContext.get("user");

  try {

    // 1) Fetch sessions owned by user (via usernameIndex), then filter by insightIds
    const userRes = await dynamoDbClient.send(
      new QueryCommand({
        TableName: process.env.SESSIONS_TABLE_NAME,
        IndexName: "usernameIndex",
        KeyConditionExpression: "username = :username",
        ExpressionAttributeValues: { ":username": convertToAttr(username) },
      })
    );
    const userSessions = (userRes.Items || []).map((i) => unmarshall(i)).filter((session) => session?.isSessionRecorded === true);
    console.log("userSessions", userSessions);

    //--------------------------END OF HOST---------------------------------

    // 2) Fetch sessions the user is invited to
    // 2a) Get scheduleIds from PARTICIPANTS table by participantIndex on email
    const partRes = await dynamoDbClient.send(
      new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE_NAME,
        IndexName: "participantIndex",
        KeyConditionExpression: "participant = :participant",
        ExpressionAttributeValues: { ":participant": convertToAttr(email) },
      })
    );
    const scheduleIds = (partRes.Items || [])
      .map((i) => unmarshall(i).scheduleId as string)
      .filter(Boolean);

    console.log("scheduleIds", scheduleIds);

    let invitedSessionIds: string[] = [];
    if (scheduleIds.length) {
      const chunks = chunkArray(scheduleIds, 100); // DynamoDB BatchGetItem limit
      for (const chunk of chunks) {
        const batchSchedRes = await dynamoDbClient.send(
          new BatchGetItemCommand({
            RequestItems: {
              [process.env.SCHEDULED_SESSIONS_TABLE_NAME]: {
                Keys: chunk.map((id) => ({ id: { S: id } })),
              },
            },
          })
        );

        const schedItems =
          batchSchedRes.Responses?.[
            process.env.SCHEDULED_SESSIONS_TABLE_NAME
          ] || [];

        invitedSessionIds.push(
          ...schedItems
            .map((item) => unmarshall(item)?.sessionId as string)
            .filter(Boolean)
        );
      }
    }

    const invitedToFetch = [...new Set(invitedSessionIds)];

    let invitedSessions: Array<Record<string, any>> = [];
    if (invitedToFetch.length) {
      const chunks = chunkArray(invitedToFetch, 100);
      for (const chunk of chunks) {
        const batchSessionRes = await dynamoDbClient.send(
          new BatchGetItemCommand({
            RequestItems: {
              [process.env.SESSIONS_TABLE_NAME]: {
                Keys: chunk.map((id) => ({ id: { S: id } })),
              },
            },
          })
        );

        invitedSessions.push(
          ...(
            batchSessionRes.Responses?.[process.env.SESSIONS_TABLE_NAME] || []
          ).map((item) => unmarshall(item)).filter((session) => session?.isSessionRecorded === true)
        );
      }
    }
    console.log("invitedSessions", invitedSessions);
    // 4) Merge
    const mergedSessions = new Map<string, any>();
    [...userSessions, ...invitedSessions].forEach((s) => {
      if (s.id) mergedSessions.set(s.id, s);
    });
    const allSessions = Array.from(mergedSessions.values());
    if (!allSessions.length) {
      return reply.send({ sessions: [], lastEvaluatedKey: null });
    }

    // 5. Paginate Insights SCAN, filtering only these IDs + summaryText
    const pageSize = Math.min(limit, 100);
    const idPages = chunkArray(
      allSessions.map((s) => s.id),
      pageSize
    );
    // Determine which page we're on
    let pageIndex = 0;
    let scanCursor: Record<string, any> | undefined = undefined;
    if (lastEvaluatedKey) {
      pageIndex = lastEvaluatedKey?.pageIndex;
      scanCursor = lastEvaluatedKey?.scanCursor;
    }
    // If pageIndex out of range, no more data
    if (pageIndex >= idPages.length) {
      return reply.send({ sessions: [], lastEvaluatedKey: null });
    }

    const ids = idPages[pageIndex];
    if (!ids.length) {
      return reply.send({ sessions: [], lastEvaluatedKey: null });
    }
    
    const placeholders = ids.map((_, i) => `:id${i}`);
    const exprValues: Record<string, any> = {
      ":txt": convertToAttr(summaryText),
    };
    ids.forEach((id, i) => (exprValues[`:id${i}`] = convertToAttr(id)));

    const sessions = allSessions
      .map((s) => ({
      startTime: s.startTime ?? null,
      endTime: s.endTime ?? null,
      username: s.username ?? null,
      isSessionLive: s.isSessionLive ?? null,
      sessionType: s.sessionType ?? null,
      sessionId: s.id ?? null,
      isSessionRecorded: s?.isSessionRecorded ? true : false,
    }));

    // 7) BUILD NEXT_CURSOR
    let nextCursor: {
      pageIndex: number;
      scanCursor?: Record<string, any>;
    } | null = null;
     if (pageIndex + 1 < idPages.length) {
      // advance to next page
      nextCursor = { pageIndex: pageIndex + 1 };
    }

    return reply.send({ sessions, lastEvaluatedKey: nextCursor });
  } catch (error) {
    console.error("Error filtering sessions by summary:",error);
    return reply.status(500).send({  __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;
