import { Ivschat, IVSRealTime } from "aws-sdk";

import { createStageToken } from "./sdk/realtime";
import { UserAttributes } from "./types";

/**
 * A function that creates a stage and chat room token
 */

async function createTokens(
  stageId: IVSRealTime.Types.StageArn,
  userId: string,
  attributes: UserAttributes
) {
  let stageTokenData: IVSRealTime.Types.ParticipantToken;

  try {
    stageTokenData = await createStageToken(stageId, {
      userId,
      attributes: {
        ...attributes,
      },
      capabilities: [
        'PUBLISH',
        'SUBSCRIBE'
      ]
    });
  } catch (err) {
    throw new Error(
      `Failed to create stage participant token: ${(err as Error).toString()}`
    );
  }

  return {
    stageTokenData,
  };
}

// eslint-disable-next-line import/prefer-default-export
export { createTokens };
