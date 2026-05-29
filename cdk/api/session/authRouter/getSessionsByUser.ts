import { FastifyReply, FastifyRequest } from 'fastify';
import { QueryCommand } from '@aws-sdk/client-dynamodb';
import { dynamoDbClient } from '../../shared/helpers';
import { UserContext } from '../../channel/authorizer';
import { convertToAttr, unmarshall } from '@aws-sdk/util-dynamodb';

const handler = async (
    request: FastifyRequest,
    reply: FastifyReply
) => {
    const { username } = request.requestContext.get('user') as UserContext;

    try {

        const queryCommand = new QueryCommand({
            IndexName: 'usernameIndex',
            TableName: process.env.SESSIONS_TABLE_NAME,
            KeyConditionExpression: 'username = :username',
            ExpressionAttributeValues: { ':username': convertToAttr(username) }
        });

        const { Items } = await dynamoDbClient.send(queryCommand);
        const formattedResponseBody = Items?.map(item => {
            const unmarshalledItem = unmarshall(item);
            return (
                {
                    startTime: unmarshalledItem.startTime || null,
                    endTime: unmarshalledItem.endTime || null,
                    username: unmarshalledItem.username || null,
                    isSessionLive: unmarshalledItem.isSessionLive || null,
                    sessionType: unmarshalledItem.sessionType || null,
                    sessionId: unmarshalledItem.id || null,
                    isSessionRecorded: unmarshalledItem?.isSessionRecorded ? true : false
                }
            )
        })

        return reply.send(formattedResponseBody);
    } catch (error: any) {
        console.error('Error occurred:', error);
        return reply.status(500).send({ error: 'Internal Server Error' });
    }
};

export default handler;
