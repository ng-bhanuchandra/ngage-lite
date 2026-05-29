import { IVS, IVSRealTime } from 'aws-sdk';

import { putGroup } from './sdk/ddb';
import { createStage } from './sdk/realtime';
import { createTokens } from './tokens';
import { StageResponse, UserAttributes } from './types';

/**
 * A function that creates a group with the provided `groupId` and the following
 * associated resources: Amazon IVS channel, chat room, stage.
 * Returns a stage token and chat token
 */

async function create(userId: string, attributes: UserAttributes) {
  let groupId: string;
  let stageResponse: StageResponse;

  // channelResponse = {
  //   id: channelData?.channelId as IVS.Types.ChannelArn,
  //   playbackUrl: channelData?.playbackUrl as IVS.Types.PlaybackURL,
  //   ingestEndpoint: channelData?.ingestEndpoint as IVS.Types.IngestEndpoint,
  //   streamKey: channelData?.streamKey as IVS.Types.StreamKeyValue,
  // };

  // Create stage
  const name = attributes.username;
  try {
    const stage = await createStage(name);
    stageResponse = {
      id: stage.arn as IVSRealTime.Types.StageArn,
      token: '' as IVSRealTime.Types.ParticipantToken
    };
  } catch (err) {
    throw new Error(`Failed to create stage: ${(err as Error).toString()}`);
  }

  // Write to db
  try {
    groupId = stageResponse.id;
    await putGroup(groupId, stageResponse.id, attributes);
  } catch (err) {
    throw new Error(`Failed to write details: ${(err as Error).toString()}`);
  }

  // Create tokens
  try {
    const { stageTokenData } = await createTokens(
      stageResponse.id,
      userId,
      attributes
    );
    stageResponse.token = stageTokenData;
  } catch (err) {
    throw new Error(`Failed to create tokens: ${(err as Error).toString()}`);
  }

  return {
    groupId,
    stage: stageResponse
  };
}

// eslint-disable-next-line import/prefer-default-export
export { create };
