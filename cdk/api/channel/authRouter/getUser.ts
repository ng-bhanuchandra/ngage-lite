import { FastifyReply, FastifyRequest } from 'fastify';
import { unmarshall } from '@aws-sdk/util-dynamodb';

import { getUser } from '../helpers';
import { ResponseBody } from '../../shared/helpers';
import { UNEXPECTED_EXCEPTION } from '../../shared/constants';
import { UserContext } from '../authorizer';

interface GetUserResponseBody extends ResponseBody {
  avatar?: string;
  color?: string;
  username?: string;
  trackingId?: string;
}

const handler = async (request: FastifyRequest, reply: FastifyReply) => {
  const { sub } = request.requestContext.get('user') as UserContext;
  const responseBody: GetUserResponseBody = {};

  try {
    // Get user from channelsTable
    const { Item = {} } = await getUser(sub);
    const { avatar, color, username } = unmarshall(Item);

    responseBody.avatar = avatar;
    responseBody.color = color;
    responseBody.username = username;
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send(responseBody);
};

export default handler;
