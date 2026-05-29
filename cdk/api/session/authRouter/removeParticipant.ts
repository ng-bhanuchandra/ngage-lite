import { FastifyReply, FastifyRequest } from "fastify";
import { dynamoDbClient } from "../../shared/helpers";
import { GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { UNEXPECTED_EXCEPTION } from "../../shared/constants";

interface RemoveParticipantRequestBody {
  username: string;
  sessionId: string;
}

const handler = async (
  request: FastifyRequest<{
    Body: RemoveParticipantRequestBody;
  }>,
  reply: FastifyReply
) => {
  const { username, sessionId } = request.body;

  try {
    const sessionRecord = await dynamoDbClient.send(
      new GetItemCommand({
        TableName: process.env.SESSIONS_TABLE_NAME,
        Key: { id: convertToAttr(sessionId) },
      })
    );

    if (sessionRecord.Item) {
      const session = unmarshall(sessionRecord.Item);
      console.log("session", session);
      const index = session?.participants
        ? session?.participants?.indexOf(username)
        : -1;

      console.log("index", index);
      if (index !== -1) {
        session.participants.splice(index, 1);

        console.log("session.participants", session?.participants);

        await dynamoDbClient.send(
          new UpdateItemCommand({
            TableName: process.env.SESSIONS_TABLE_NAME,
            Key: { id: convertToAttr(sessionId) },
            UpdateExpression: "SET participants = :participants",
            ExpressionAttributeValues: {
              ":participants": convertToAttr(session.participants),
            },
          })
        );
      }
    }

    reply.statusCode = 200;
    return reply.send({ message: "Removed participant" });
  } catch (e) {
    console.error(e);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: e });
  }
};

export default handler;
