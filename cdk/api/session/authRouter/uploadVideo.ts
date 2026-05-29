import { FastifyReply, FastifyRequest } from 'fastify';
import { dynamoDbClient } from '../../shared/helpers';
import { UserContext } from '../../channel/authorizer';
import { convertToAttr } from '@aws-sdk/util-dynamodb';
import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { UNEXPECTED_EXCEPTION, BAD_REQUEST_EXCEPTION } from '../../shared/constants';

interface CompleteUploadRequest {
  sessionId: string;
  s3Key: string;
  videoDuration?: number;
  sessionType: string;
}

const handler = async (
  request: FastifyRequest<{ Body: CompleteUploadRequest }>,
  reply: FastifyReply
) => {
  const { sessionId, s3Key, videoDuration = 0, sessionType } = request.body;
  const { username } = request.requestContext.get('user') as UserContext;

  if (!sessionId || !s3Key || !sessionType) {
    reply.statusCode = 400;
    return reply.send({
      __type: BAD_REQUEST_EXCEPTION,
      message: 'Missing required fields: sessionId, s3Key, and sessionType are required'
    });
  }

  try {
    const currentTime = new Date().toISOString();
    const endTimeDate = new Date(Date.now() + videoDuration * 1000);
    const endTime = endTimeDate.toISOString();
    const videoUrl = `${process.env.CHANNEL_ASSETS_URL}/${s3Key}`;
    
    // Create a new session record in DynamoDB
    await dynamoDbClient.send(new UpdateItemCommand({
      TableName: process.env.SESSIONS_TABLE_NAME,
      Key: {
        id: convertToAttr(sessionId)
      },
      UpdateExpression: 'SET startTime = :startTime, endTime = :endTime, username = :username, ' +
                        'isSessionLive = :isSessionLive, sessionType = :sessionType, ' +
                        'isSessionRecorded = :isSessionRecorded, videoS3Key = :videoS3Key, ' +
                        'videoUrl = :videoUrl, videoDuration = :videoDuration, ' +
                        'createdAt = :createdAt, updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':startTime': convertToAttr(currentTime),
        ':endTime': convertToAttr(endTime),
        ':username': convertToAttr(username),
        ':isSessionLive': convertToAttr("false"),
        ':sessionType': convertToAttr(sessionType),
        ':isSessionRecorded': convertToAttr(true),
        ':videoS3Key': convertToAttr(s3Key),
        ':videoUrl': convertToAttr(videoUrl),
        ':videoDuration': convertToAttr(videoDuration),
        ':createdAt': convertToAttr(currentTime),
        ':updatedAt': convertToAttr(currentTime)
      }
    }));
    
    return reply.send({
      success: true,
      sessionId,
      videoUrl,
      startTime: currentTime,
      endTime,
      isSessionRecorded: true
    });
  } catch (error) {
    console.error('Error completing video upload:', error);
    reply.statusCode = 500;
    return reply.send({
      __type: UNEXPECTED_EXCEPTION,
      message: 'Failed to complete video upload'
    });
  }
};

export default handler;