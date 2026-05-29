import { convertToAttr, unmarshall } from '@aws-sdk/util-dynamodb';
import { FastifyReply, FastifyRequest } from 'fastify';
import { QueryCommand, ScanCommand } from '@aws-sdk/client-dynamodb';

import {
  BAD_REQUEST_EXCEPTION,
  UNEXPECTED_EXCEPTION
} from '../shared/constants';
import {
  ChannelAssetURLs,
  ChannelDbRecord,
  dynamoDbClient,
  getChannelAssetUrls,
  isFulfilled,
  SessionDbRecord
} from '../shared/helpers';
import { SessionType } from '../shared/helpers';

type ChannelData = Omit<ChannelDbRecord, 'channelAssets'> & {
  channelAssetUrls?: ChannelAssetURLs;
};

interface GetChannelsResponseBody {
  channels?: SessionDbRecord[];
  maxResults: number;
}

const MAX_RESULTS = 50;

const handler = async (request: FastifyRequest, reply: FastifyReply) => {
  // const { sub, username } = request.requestContext.get('user') as UserContext;
  const maxResults = MAX_RESULTS;
  let responseBody: GetChannelsResponseBody = {
    channels: [],
    maxResults
  };

  try {
    const scanCommand = new ScanCommand({
      IndexName: 'isSessionLiveIndex',
      TableName: process.env.SESSIONS_TABLE_NAME,
      ExpressionAttributeValues: {
        ':isSessionLive': {
          S: 'true'
        }
      },
      FilterExpression: 'isSessionLive = :isSessionLive'
    });

    const { Items: openSessions = [] } = await dynamoDbClient.send(scanCommand);

    const unmarshalledSessions: SessionDbRecord[] = openSessions.map(
      (openSession) => unmarshall(openSession)
    );
    const sortedStreamSessions = [...unmarshalledSessions]
      .sort(({ startTime: startTime1 }, { startTime: startTime2 }) => {
        /* istanbul ignore else */
        if (startTime1 && startTime2) {
          return startTime1 < startTime2 ? 1 : -1; // Descending order
        } else return 0; // Adding this else case for completeness, but it is extremely unlikely that 2 events have the same timestamp
      })
      .slice(0, maxResults);

    //Extract channel ARNs
    const sortedLiveChannels = sortedStreamSessions.filter(
      (sortedStreamSession) =>
        sortedStreamSession.sessionType === SessionType.broadCast
    );
    responseBody.channels = sortedLiveChannels;
  } catch (error) {
    console.error(error);

    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send(responseBody);
};

export default handler;
