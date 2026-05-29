import {
  DynamoDBClient,
  GetItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";

export const dynamoDbClient = new DynamoDBClient();

export type AdditionalStreamAttributes = {
  isHealthy?: boolean;
  isOpen?: string;
  hasErrorEvent?: boolean;
  startTime?: string;
  endTime?: string;
};

export type StreamEvent = {
  eventTime: string;
  name: string;
  type: string;
};

export const getStreamsByChannelArn = (userChannelArn: string) => {
  const queryCommand = new QueryCommand({
    ScanIndexForward: false,
    ExpressionAttributeValues: {
      ":userChannelArn": convertToAttr(userChannelArn),
    },
    IndexName: "startTimeIndex",
    KeyConditionExpression: "channelArn=:userChannelArn",
    ProjectionExpression: "startTime, id",
    TableName: process.env.STREAM_TABLE_NAME,
  });

  return dynamoDbClient.send(queryCommand);
};

export const getStreamEvents = async (
  channelArn: string,
  streamId: string
): Promise<StreamEvent[]> => {
  const { Item = {} } = await dynamoDbClient.send(
    new GetItemCommand({
      ConsistentRead: true,
      Key: {
        channelArn: convertToAttr(channelArn),
        id: convertToAttr(streamId),
      },
      ProjectionExpression: "truncatedEvents",
      TableName: process.env.STREAM_TABLE_NAME,
    })
  );
  const { truncatedEvents = [] } = unmarshall(Item);

  return truncatedEvents;
};

export const updateStreamEvents = ({
  additionalAttributes = {},
  attributesToRemove = [],
  channelArn,
  streamEvents,
  streamId,
}: {
  additionalAttributes?: AdditionalStreamAttributes;
  attributesToRemove?: string[];
  channelArn: string;
  streamEvents: StreamEvent[];
  streamId: string;
}) => {
  const truncatedEventsUpdateExpression = "truncatedEvents=:truncatedEvents";
  const additionalAttributesExpression = `${Object.keys(additionalAttributes)
    .map((key) => `${key}=:${key}`)
    .join(", ")}`;
  const removeClause = attributesToRemove.length
    ? `REMOVE ${attributesToRemove.join(",")}`
    : "";
  const setClause = `SET ${[
    truncatedEventsUpdateExpression,
    additionalAttributesExpression,
  ].join(", ")}`;

  const updateItemCommand = new UpdateItemCommand({
    ExpressionAttributeValues: {
      ...Object.entries(additionalAttributes).reduce(
        (acc, [key, value]) => ({ ...acc, [`:${key}`]: convertToAttr(value) }),
        {}
      ),
      ":truncatedEvents": convertToAttr(streamEvents),
    },
    Key: { channelArn: convertToAttr(channelArn), id: convertToAttr(streamId) },
    UpdateExpression: [setClause, removeClause].join(" "),
    TableName: process.env.STREAM_TABLE_NAME,
  });

  return dynamoDbClient.send(updateItemCommand);
};

export const getUserByChannelArn = (eventChannelArn: string) => {
  const queryCommand = new QueryCommand({
    IndexName: "channelArnIndex",
    TableName: process.env.CHANNELS_TABLE_NAME,
    Limit: 1,
    KeyConditionExpression: "channelArn=:eventChannelArn",
    ExpressionAttributeValues: {
      ":eventChannelArn": convertToAttr(eventChannelArn),
    },
  });

  return dynamoDbClient.send(queryCommand);
};

export const updateStreamSessionToOffline = ({
  channelArn,
  streamId,
}: {
  channelArn: string;
  streamId: string;
}) => {
  const updateCommand = new UpdateItemCommand({
    TableName: process.env.STREAM_TABLE_NAME,
    Key: {
      channelArn: convertToAttr(channelArn),
      id: convertToAttr(streamId),
    },
    UpdateExpression: "REMOVE isOpen", // Removing isOpen attr equals to setting the session to be offline
  });

  return dynamoDbClient.send(updateCommand);
};

export const getSessionByChannel = async (channelArn) => {
  return dynamoDbClient.send(
    new QueryCommand({
      TableName: process.env.SESSIONS_TABLE_NAME,
      IndexName: "channelArnIndex",
      KeyConditionExpression: "channelArn = :channelArn",
      ExpressionAttributeValues: {
        ":channelArn": convertToAttr(channelArn),
      },
    })
  );
};

export const updatePlaybackUrlAndStreamId = async (
  streamId: string,
  recordingUrl: string,
  channelArn: string
) => {
  const queryCommand = new QueryCommand({
    IndexName: "isSessionLiveIndex",
    TableName: process.env.SESSIONS_TABLE_NAME,
    KeyConditionExpression:
      "isSessionLive = :isSessionLive and channelArn = :channelArn",
    ExpressionAttributeValues: {
      ":isSessionLive": convertToAttr("true"),
      ":channelArn": convertToAttr(channelArn),
    },
  });
  const { Items, Count } = await dynamoDbClient.send(queryCommand);

  if (Count === 0) {
    console.log(
      "No live session found for the provided channelArn",
      channelArn
    );
    return;
  }

  const liveSession = unmarshall(Items[0]);

  const updateCommand = new UpdateItemCommand({
    TableName: process.env.SESSIONS_TABLE_NAME,
    Key: {
      id: convertToAttr(liveSession.id),
    },
    UpdateExpression: "set streamId = :streamId, recordingUrl = :recordingUrl",
    ExpressionAttributeValues: {
      ":streamId": convertToAttr(streamId),
      ":recordingUrl": convertToAttr(recordingUrl),
    },
  });
  await dynamoDbClient.send(updateCommand);
};
