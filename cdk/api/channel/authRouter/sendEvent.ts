import { FastifyReply, FastifyRequest } from 'fastify';

import { sendEventCommand } from '../helpers';
import { UNEXPECTED_EXCEPTION } from '../../shared/constants';

type SendEventRequestBody = { roomId: string, eventAttributes: Record<string, string>, eventName: string };


const handler = async (
    request: FastifyRequest<{ Body: SendEventRequestBody }>,
    reply: FastifyReply
) => {
    const { roomId, eventAttributes, eventName } = request.body;
    const responseBody: any = {};
    try {
        const { id } = await sendEventCommand(roomId, eventAttributes, eventName)
        responseBody.id = id;
    } catch (error) {
        console.error(error);
        reply.statusCode = 500;
        return reply.send({ __type: UNEXPECTED_EXCEPTION });
    }
    reply.statusCode = 200;
    return reply.send(responseBody);
};

export default handler;