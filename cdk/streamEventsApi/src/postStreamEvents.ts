import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import {
  QueryCommand,
  UpdateItemCommandOutput,
} from "@aws-sdk/client-dynamodb";
import { FastifyReply, FastifyRequest } from "fastify";

import {
  LIMIT_BREACH_EVENT_TYPE,
  SESSION_CREATED,
  SESSION_ENDED,
  STARVATION_START,
  STREAM_HEALTH_CHANGE_EVENT_TYPE,
  UNEXPECTED_EXCEPTION,
} from "./constants";
import {
  AdditionalStreamAttributes,
  getStreamEvents,
  getStreamsByChannelArn,
  StreamEvent,
  updateStreamEvents,
  updateStreamSessionToOffline,
  updatePlaybackUrlAndStreamId,
  dynamoDbClient,
  getSessionByChannel,
} from "./helpers";
import { getUserByChannelArn } from "./helpers";
import { DeleteChannelCommand, IvsClient } from "@aws-sdk/client-ivs";

const handleRecordingEvent = async (
  request: FastifyRequest<{
    Body: {
      "detail-type": string;
      detail: {
        stream_id?: string;
        recording_status?: string;
        recording_s3_key_prefix?: string;
      };
      time: string;
      resources: string[];
    };
  }>
) => {
  const {
    detail: {
      recording_status: recordingStatus,
      recording_s3_key_prefix: recordingS3KeyPrefix,
      stream_id: streamId = "",
    },
    resources,
  } = request.body;

  const channelArn = resources?.[0];
  if (recordingStatus === "Recording Start") {
    const recordingUrl = `${process.env.CHANNEL_ASSETS_URL}/${recordingS3KeyPrefix}/media/hls/master.m3u8`;
    await updatePlaybackUrlAndStreamId(streamId, recordingUrl, channelArn);
  }
};

const handler = async (
  request: FastifyRequest<{
    Body: {
      "detail-type": string;
      detail: {
        event_name?: string;
        limit_name?: string;
        stream_id?: string;
        recording_status?: string;
        recording_s3_key_prefix?: string;
      };
      time: string;
      resources: string[];
    };
  }>,
  reply: FastifyReply
) => {
  try {
    console.info("Incoming Event", JSON.stringify(request.body));

    const {
      detail: { event_name: eventName, limit_name: limitName },
      "detail-type": eventType,
      time: eventTime,
      resources,
    } = request.body;

    if (eventType === "IVS Recording State Change") {
      await handleRecordingEvent(request);
      return reply.send();
    }

    // Ignore "AWS API Call via CloudTrail" events
    if (eventType === "AWS API Call via CloudTrail") {
      return;
    }

    let {
      detail: { stream_id: streamId = "" },
    } = request.body;
    const channelArn = resources?.[0];

    if ((!limitName && !eventName) || !eventType || !eventTime || !channelArn) {
      throw new Error("Missing required data for event");
    }

    // const queryCommand = new QueryCommand({
    //   IndexName: "isSessionLiveIndex",
    //   TableName: process.env.SESSIONS_TABLE_NAME,
    //   KeyConditionExpression:
    //     "isSessionLive = :isSessionLive and channelArn = :channelArn",
    //   ExpressionAttributeValues: {
    //     ":isSessionLive": convertToAttr("true"),
    //     ":channelArn": convertToAttr(channelArn),
    //   },
    // });
    // const { Items, Count } = await dynamoDbClient.send(queryCommand);
    // let userSub;

    // if (Items && Count > 0) {
    //   ({ username: userSub } = unmarshall(Items[0]));
    // } else {
    //   throw new Error("User not found");
    // }

    // if (!userSub) {
    //   throw new Error("Missing user sub");
    // }

    if (!streamId) {
      const { Items: streamSessions = [] } = await getStreamsByChannelArn(
        channelArn
      );
      const streamSession = streamSessions.find((streamSession) => {
        const { startTime } = unmarshall(streamSession);

        return startTime <= eventTime;
      });

      if (!streamSession) {
        throw new Error("Could not match event with a stream session");
      } else {
        streamId = streamSession.id?.S || "";
      }
    }

    const newEvent: StreamEvent = {
      eventTime,
      name: limitName || eventName,
      type: eventType,
    };
    const streamEvents = await getStreamEvents(channelArn, streamId);
    streamEvents.push(newEvent);
    const sortedStreamEvents =
      streamEvents.sort(
        ({ eventTime: eventTime1 }, { eventTime: eventTime2 }) => {
          /* istanbul ignore else */
          if (eventTime1 && eventTime2) {
            return eventTime1 > eventTime2 ? 1 : -1; // Ascending order
          } else return 0; // Adding this else case for completeness, but it is extremely unlikely that 2 events have the same timestamp
        }
      ) || [];
    const latestStreamHealthChangeEvent = sortedStreamEvents
      .filter(({ type }) => type === STREAM_HEALTH_CHANGE_EVENT_TYPE)
      .pop();

    const additionalAttributes: AdditionalStreamAttributes = {};
    const attributesToRemove: string[] = [];

    additionalAttributes.isHealthy =
      latestStreamHealthChangeEvent?.name !== STARVATION_START;

    if (eventName === SESSION_CREATED) {
      // Older stream sessions that have isOpen set to true will have isOpen attribute removed
      const { Items: streamSessions = [] } = await getStreamsByChannelArn(
        channelArn
      );

      const updateStreamSessionToOfflinePromises: Promise<
        UpdateItemCommandOutput | undefined
      >[] = [];
      streamSessions.forEach((streamSession) => {
        const unmarshalledStreamSession = unmarshall(streamSession);
        if (unmarshalledStreamSession.id !== streamId) {
          updateStreamSessionToOfflinePromises.push(
            updateStreamSessionToOffline({
              channelArn,
              streamId: unmarshalledStreamSession.id,
            })
          );
        }
      });

      await Promise.all(updateStreamSessionToOfflinePromises);

      additionalAttributes.startTime = eventTime;

      if (
        // Handle the case where a SESSION_CREATED event is dispatched after a SESSION_ENDED event
        !streamEvents.find((streamEvent) => streamEvent.name === SESSION_ENDED)
      ) {
        additionalAttributes.hasErrorEvent = false;
        additionalAttributes.isOpen = "true";
      }
    }

    if (eventName === SESSION_ENDED) {
      additionalAttributes.endTime = eventTime;
      attributesToRemove.push("isOpen");
    }

    if (eventName === "Stream End") {
      const sessionItem = await getSessionByChannel(channelArn);
      console.log("sessions on stream end", sessionItem.Count);

      if (sessionItem.Count > 0) {
        const session = unmarshall(sessionItem.Items[0]);

        if (session.isSessionLive == "false") {
          //delete channel on manual end session
          const ivsClient = new IvsClient({});

          await ivsClient.send(
            new DeleteChannelCommand({
              arn: channelArn,
            })
          );
        }
      }
    }

    if (eventType === LIMIT_BREACH_EVENT_TYPE) {
      additionalAttributes.hasErrorEvent = true;
    }

    await updateStreamEvents({
      additionalAttributes,
      attributesToRemove,
      channelArn,
      streamEvents,
      streamId,
    });
  } catch (error) {
    console.error(error, JSON.stringify(request.body));
    reply.statusCode = 500;

    return reply.send({ __type: UNEXPECTED_EXCEPTION });
  }

  return reply.send();
};

export default handler;
