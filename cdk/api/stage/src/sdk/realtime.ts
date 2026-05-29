import { IVSRealTime, S3 } from 'aws-sdk';
import { ResourceTags } from '../../constants';

const region = process.env.AWS_REGION;

const ivsRealtimeClient = new IVSRealTime({
  correctClockSkew: true,
  region
});

/**
 * IVS stages
 */
async function createStage(name: string) {
  const { stage } = await ivsRealtimeClient
    .createStage({ tags: ResourceTags, name })
    .promise();
  return stage as Required<IVSRealTime.Types.Stage>;
}

async function createStageToken(
  stageArn: IVSRealTime.Types.StageArn,
  participant: IVSRealTime.Types.ParticipantTokenConfiguration
) {
  const { participantToken } = await ivsRealtimeClient
    .createParticipantToken({ stageArn, ...participant })
    .promise();
  return participantToken as Required<IVSRealTime.Types.ParticipantToken>;
}

async function startComposition(
  stageArn: IVSRealTime.Types.StageArn,
  channelArn: string,
  enableRecording: boolean,
  encoderConfigurationArn?: IVSRealTime.Types.EncoderConfigurationArn,
  storageConfigurationArn?: IVSRealTime.Types.StorageConfigurationArn
) {
  let input: IVSRealTime.StartCompositionRequest = {
    destinations: [],
    stageArn: ''
  };

  if (!enableRecording) {
    input = {
      // StartCompositionRequest
      stageArn, // required
      // idempotencyToken: "STRING_VALUE",
      layout: {
        // LayoutConfiguration
        grid: {
          // GridConfiguration
          featuredParticipantAttribute: 'featured-channel-slot',
          omitStoppedVideo: false, // true || false,
          videoAspectRatio: 'VIDEO', // 'AUTO' || 'VIDEO' || 'SQUARE' || 'PORTRAIT',
          // videoFillMode: 'AUTO', // 'FILL' || 'COVER' || 'CONTAIN',
          gridGap: 2 // Number("int"),
        }
        // pip: {
        //   // PipConfiguration
        //   featuredParticipantAttribute: "STRING_VALUE",
        //   omitStoppedVideo: true || false,
        //   videoFillMode: "FILL" || "COVER" || "CONTAIN",
        //   gridGap: Number("int"),
        //   pipParticipantAttribute: "STRING_VALUE",
        //   pipBehavior: "STATIC" || "DYNAMIC",
        //   pipOffset: Number("int"),
        //   pipPosition:
        //     "TOP_LEFT" || "TOP_RIGHT" || "BOTTOM_LEFT" || "BOTTOM_RIGHT",
        //   pipWidth: Number("int"),
        //   pipHeight: Number("int"),
        // },
      },
      destinations: [
        // DestinationConfigurationList // required
        {
          // DestinationConfiguration
          name: 'destination-ssc',
          channel: {
            // ChannelDestinationConfiguration
            channelArn, // "STRING_VALUE", // required
            encoderConfigurationArn // encoderConfigurationArn: "STRING_VALUE",
          }
        }
      ]
      // tags: {
      //   // Tags
      //   "<keys>": "STRING_VALUE",
      // },
    };
  } else {
    input = {
      // StartCompositionRequest
      stageArn, // required
      // idempotencyToken: "STRING_VALUE",
      layout: {
        // LayoutConfiguration
        grid: {
          // GridConfiguration
          featuredParticipantAttribute: 'featured-channel-slot',
          omitStoppedVideo: false, // true || false,
          videoAspectRatio: 'VIDEO',
          gridGap: 2 // Number("int"),
        }
      },
      destinations: [
        {
          // DestinationConfiguration
          name: 'destination-ssc',
          s3: {
            // S3DestinationConfiguration
            storageConfigurationArn: storageConfigurationArn, // required
            encoderConfigurationArns: [
              // EncoderConfigurationArnList // required
              encoderConfigurationArn
            ]
            // recordingConfiguration: {
            //   // RecordingConfiguration
            //   format: "STRING_VALUE",
            // },
          }
        }
      ]
      // tags: {
      //   // Tags
      //   "<keys>": "STRING_VALUE",
      // },
    };
  }
  return ivsRealtimeClient.startComposition(input).promise();
}

function deleteStage(arn: IVSRealTime.Types.StageArn) {
  return ivsRealtimeClient.deleteStage({ arn }).promise();
}

function createStorageConfig(name: string, bucketName: S3.Types.BucketName) {
  return ivsRealtimeClient
    .createStorageConfiguration({
      name: name,
      s3: {
        bucketName
      }
    })
    .promise();
}

function deleteStorageConfig(arn: IVSRealTime.Types.StorageConfigurationArn) {
  return ivsRealtimeClient
    .deleteStorageConfiguration({
      arn
    })
    .promise();
}

function stopComposition(arn: IVSRealTime.Types.CompositionArn) {
  return ivsRealtimeClient
    .stopComposition({
      arn
    })
    .promise();
}

function deleteEncoderConfig(arn: IVSRealTime.Types.EncoderConfigurationArn) {
  return ivsRealtimeClient
    .deleteEncoderConfiguration({
      arn
    })
    .promise();
}

function createEncoderConfig(name: string) {
  return ivsRealtimeClient
    .createEncoderConfiguration({
      name: name
    })
    .promise();
}

function disconnectParticipant(
  stageArn: IVSRealTime.Types.StageArn,
  participantId: IVSRealTime.Types.ParticipantTokenUserId,
  reason: IVSRealTime.Types.DisconnectParticipantReason
) {
  return ivsRealtimeClient
    .disconnectParticipant({
      stageArn,
      participantId,
      reason
    })
    .promise();
}

async function getActiveStageParticipants(
  stageArn: IVSRealTime.Types.StageArn
) {
  const { stage } = await ivsRealtimeClient
    .getStage({ arn: stageArn })
    .promise();

  if (!stage || !stage.activeSessionId) {
    return { participants: [] };
  }

  const participants = await ivsRealtimeClient
    .listParticipants({
      stageArn,
      sessionId: stage.activeSessionId,
      filterByState: "CONNECTED",
    })
    .promise();
  const allParticipants = await ivsRealtimeClient
    .listParticipants({
      stageArn,
      sessionId: stage.activeSessionId,
    })
    .promise();
  console.log("All Participants in getActiveStageParticipants ", JSON.stringify(allParticipants));
  console.log("Participants with Connected State in getActiveStageParticipants ", JSON.stringify(participants));
  const activeParticipants = { participants: [] };

  const publishEventNames = [
    "PUBLISH_STARTED",
    "PUBLISH_STOPPED",
    "PUBLISH_ERROR",
  ];
  const publishEndEvents = ["PUBLISH_STOPPED", "PUBLISH_ERROR"];

  for (let participant of participants.participants) {
    const participantEvents = await ivsRealtimeClient
      .listParticipantEvents({
        stageArn,
        sessionId: stage.activeSessionId,
        participantId: participant.participantId,
      })
      .promise();

    const publishEvents = participantEvents.events
      .sort(
        (a, b) =>
          new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime()
      )
      .filter((e) => publishEventNames.includes(e.name));

    if (
      !publishEndEvents.includes(publishEvents[0]?.name)
    ) {
      activeParticipants.participants.push(participant);
    }
  }

  console.log("Active participants ", JSON.stringify(activeParticipants));
  return activeParticipants;
}

async function getParticipantConnectionStatus(
{ stageArn, participantId }: { stageArn: IVSRealTime.Types.StageArn; participantId: IVSRealTime.Types.ParticipantTokenUserId; }): Promise<{ isConnected: boolean; isPublishing: boolean; }> {
  const { stage } = await ivsRealtimeClient
    .getStage({ arn: stageArn })
    .promise();

  if (!stage || !stage.activeSessionId) {
    return {
      isConnected: false,
      isPublishing: false,
    };
  }

  try {
    const participantResponse = await ivsRealtimeClient
      .getParticipant({
        stageArn,
        sessionId: stage.activeSessionId,
        participantId,
      })
      .promise();

    const participant = participantResponse.participant;

    if (!participant) {
      console.log(`Participant ${participantId} not found`);
      return {
        isConnected: false,
        isPublishing: false,
      };
    }

    const isConnected = participant.state === "CONNECTED";
    const isPublishing = participant.published === true;

    console.log(
      `Participant ${participant.userId} - Connected: ${isConnected}, Publishing: ${isPublishing}`
    );

    return {
      isConnected,
      isPublishing,
    };
  } catch (error) {
    console.error(`Error getting participant status:`, error);
    return {
      isConnected: false,
      isPublishing: false,
    };
  }
}

export {
  createStage,
  createStageToken,
  deleteStage,
  disconnectParticipant,
  startComposition,
  createStorageConfig,
  createEncoderConfig,
  deleteStorageConfig,
  deleteEncoderConfig,
  stopComposition,
  getActiveStageParticipants,
  getParticipantConnectionStatus,
};
