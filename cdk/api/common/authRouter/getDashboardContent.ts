import { FastifyReply, FastifyRequest } from "fastify";
import { QueryCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { DateTime } from "luxon";

import { UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { dynamoDbClient } from "../../shared/helpers";
import { UserContext } from "../../channel/authorizer";

interface DashboardResponse {
    hostedSessionsCount: number;
    participatedSessionsCount: number;
    todayHostedSessions: any[];
    todayParticipatedSessions: any[];
    pastHostedSessions: any[];
    pastParticipatedSessions: any[];
}

const handler = async (
    request: FastifyRequest,
    reply: FastifyReply
) => {
    try {
        const { sub, username, email } = request.requestContext.get("user") as UserContext;

        const now = DateTime.now();
        const currentTime = now.toISO(); // Get current time for filtering upcoming sessions
        const oneMonthAgo = now.minus({ months: 1 }).toISO();
        const sixtyDaysAgo = now.minus({ days: 60 }).toISO();
        const startOfToday = now.startOf("day").toISO();
        const endOfToday = now.endOf("day").toISO();

        // Prepare response object
        const responseBody: DashboardResponse = {
            hostedSessionsCount: 0,
            participatedSessionsCount: 0,
            todayHostedSessions: [],
            todayParticipatedSessions: [],
            pastHostedSessions: [],
            pastParticipatedSessions: []
        };

        // 1. Get number of sessions the user hosted in the last month from sessions_table
        const hostedSessionsQuery = new QueryCommand({
            TableName: process.env.SESSIONS_TABLE_NAME,
            IndexName: "usernameIndex",
            KeyConditionExpression: "username = :username",
            FilterExpression: "startTime >= :oneMonthAgo",
            ExpressionAttributeValues: {
                ":username": convertToAttr(username),
                ":oneMonthAgo": convertToAttr(oneMonthAgo)
            }
        });

        const hostedSessionsResult = await dynamoDbClient.send(hostedSessionsQuery);
        responseBody.hostedSessionsCount = hostedSessionsResult.Items?.length || 0;

        // 2. Get sessions where the user participated in the last month
        const participantSessionsQuery = new QueryCommand({
            TableName: process.env.PARTICIPANTS_TABLE_NAME,
            IndexName: "participantIndex",
            KeyConditionExpression: "participant = :participant",
            ExpressionAttributeValues: {
                ":participant": convertToAttr(email)
            }
        });

        const participantSessionsResult = await dynamoDbClient.send(participantSessionsQuery);
        const scheduledSessionIds = participantSessionsResult.Items?.map(
            (item) => unmarshall(item).scheduleId
        );

        // If we have any scheduled session IDs, fetch session details
        let participatedSessions: any[] = [];
        if (scheduledSessionIds && scheduledSessionIds.length > 0) {
            // We need to fetch each session separately since BatchGetItem might have limitations with filtering
            const sessionPromises = scheduledSessionIds.map(async (sessionId) => {
                const sessionQuery = new QueryCommand({
                    TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
                    KeyConditionExpression: "id = :sessionId",
                    FilterExpression: "startTime >= :oneMonthAgo",
                    ExpressionAttributeValues: {
                        ":sessionId": convertToAttr(sessionId),
                        ":oneMonthAgo": convertToAttr(oneMonthAgo)
                    }
                });

                const result = await dynamoDbClient.send(sessionQuery);
                return result.Items?.map(item => unmarshall(item)) || [];
            });

            const sessionsResults = await Promise.all(sessionPromises);
            participatedSessions = sessionsResults.flat();
            responseBody.participatedSessionsCount = participatedSessions.length;
        }

        // 3. Get sessions scheduled for today where the user is the host
        const todayHostedSessionsQuery = new QueryCommand({
            TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
            IndexName: "hostUsernameIndexV2",
            KeyConditionExpression: "hostUsername = :hostUsername",
            FilterExpression: "startTime BETWEEN :currentTime AND :endOfToday",
            ExpressionAttributeValues: {
                ":hostUsername": convertToAttr(username),
                ":currentTime": convertToAttr(currentTime),
                ":endOfToday": convertToAttr(endOfToday)
            }
        });

        const todayHostedSessionsResult = await dynamoDbClient.send(todayHostedSessionsQuery);
        const hostedSessions = todayHostedSessionsResult.Items?.map(
            (item) => unmarshall(item)
        ) || [];

        // Sort hosted sessions by start time in ascending order
        responseBody.todayHostedSessions = hostedSessions.sort(
            (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
        );

        // 4. Get sessions scheduled for today where the user is a participant
        // First, get all session IDs where user is a participant
        const todayParticipantSessionIds = participantSessionsResult.Items?.map(
            (item) => unmarshall(item).scheduleId
        );

        if (todayParticipantSessionIds && todayParticipantSessionIds.length > 0) {
            const todaySessionPromises = todayParticipantSessionIds.map(async (sessionId) => {
                const sessionQuery = new QueryCommand({
                    TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
                    KeyConditionExpression: "id = :sessionId",
                    FilterExpression: "startTime BETWEEN :currentTime AND :endOfToday",
                    ExpressionAttributeValues: {
                        ":sessionId": convertToAttr(sessionId),
                        ":currentTime": convertToAttr(currentTime),
                        ":endOfToday": convertToAttr(endOfToday)
                    }
                });

                const result = await dynamoDbClient.send(sessionQuery);
                return result.Items?.map(item => unmarshall(item)) || [];
            });

            const todaySessionsResults = await Promise.all(todaySessionPromises);
            const participatedSessions = todaySessionsResults.flat();

            // Sort participated sessions by start time in ascending order
            responseBody.todayParticipatedSessions = participatedSessions.sort(
                (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
            );
        }

        // 5. Get past sessions where the user is the host (last 60 days)
        const pastHostedSessionsQuery = new QueryCommand({
            TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
            IndexName: "hostUsernameIndexV2",
            KeyConditionExpression: "hostUsername = :hostUsername",
            FilterExpression: "startTime BETWEEN :sixtyDaysAgo AND :currentTime",
            ExpressionAttributeValues: {
                ":hostUsername": convertToAttr(username),
                ":sixtyDaysAgo": convertToAttr(sixtyDaysAgo),
                ":currentTime": convertToAttr(currentTime)
            }
        });

        const pastHostedSessionsResult = await dynamoDbClient.send(pastHostedSessionsQuery);
        const pastHostedSessions = pastHostedSessionsResult.Items?.map(
            (item) => unmarshall(item)
        ) || [];

        // Sort past hosted sessions by start time in descending order (most recent first)
        responseBody.pastHostedSessions = pastHostedSessions.sort(
            (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
        );

        // 6. Get past sessions where the user is a participant (last 60 days)
        if (scheduledSessionIds && scheduledSessionIds.length > 0) {
            const pastParticipatedSessionPromises = scheduledSessionIds.map(async (sessionId) => {
                const sessionQuery = new QueryCommand({
                    TableName: process.env.SCHEDULED_SESSIONS_TABLE_NAME,
                    KeyConditionExpression: "id = :sessionId",
                    FilterExpression: "startTime BETWEEN :sixtyDaysAgo AND :currentTime",
                    ExpressionAttributeValues: {
                        ":sessionId": convertToAttr(sessionId),
                        ":sixtyDaysAgo": convertToAttr(sixtyDaysAgo),
                        ":currentTime": convertToAttr(currentTime)
                    }
                });

                const result = await dynamoDbClient.send(sessionQuery);
                return result.Items?.map(item => unmarshall(item)) || [];
            });

            const pastParticipatedSessionsResults = await Promise.all(pastParticipatedSessionPromises);
            const pastParticipatedSessions = pastParticipatedSessionsResults.flat();

            // Sort past participated sessions by start time in descending order (most recent first)
            responseBody.pastParticipatedSessions = pastParticipatedSessions.sort(
                (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
            );
        }

        return reply.send(responseBody);
    } catch (error) {
        console.error("Error fetching dashboard content:", error);
        reply.statusCode = 500;
        return reply.send({ __type: UNEXPECTED_EXCEPTION });
    }
};

export default handler;