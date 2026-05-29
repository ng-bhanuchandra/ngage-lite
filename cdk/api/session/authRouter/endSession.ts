import { FastifyReply, FastifyRequest } from 'fastify';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";

import { UNEXPECTED_EXCEPTION } from '../../shared/constants';
import { getUser } from '../../channel/helpers';
import {
  ivsChatClient,
  ivsClient,
  updateDynamoItemAttributes
} from '../../shared/helpers';
import { UserContext } from '../../channel/authorizer';
import { CreateRoomCommand, DeleteRoomCommand } from '@aws-sdk/client-ivschat';
import { DateTime } from 'luxon';
import { getSession } from '../../channel/helpers';

const eventBridge = new EventBridgeClient({ region: "us-east-1" });

type EndSessionBody = { sessionId: string };

const handler = async (
  request: FastifyRequest<{ Body: EndSessionBody }>,
  reply: FastifyReply
) => {
  const { sub, username } = request.requestContext.get('user') as UserContext;
  const { sessionId } = request.body;
  // Check input
  if (!sessionId) {
    console.error(`Missing data to end session for user: ${username}`);

    reply.statusCode = 400;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }
  try {
    const { Item = {} } = await getSession(sessionId);
    const { chatRoomArn, channelArn } = unmarshall(Item);
    const endTime = DateTime.now().toUnixInteger();

    //delete chatroom
    const deleteRoomCommand = new DeleteRoomCommand({
      identifier: chatRoomArn
    });
    await ivsChatClient.send(deleteRoomCommand);

    //delete channel
    // const deleteChannelCommand = new DeleteChannelCommand({
    //   arn: channelArn
    // });
    // await ivsClient.send(deleteChannelCommand);

    await updateDynamoItemAttributes({
      attributes: [
        { key: 'isSessionLive', value: 'false' },
        { key: 'endTime', value: endTime }
      ],
      primaryKey: { key: 'id', value: sessionId },
      tableName: process.env.SESSIONS_TABLE_NAME as string
    });

    // Emit 'SessionEnded' EventBridge Event
    await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'custom.session',
            DetailType: 'SessionEnded',
            Detail: JSON.stringify({ sessionId }),
            EventBusName: 'default'
          }
        ]
      })
    );
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  reply.statusCode = 201;

  return reply.send({});
};

export default handler;
