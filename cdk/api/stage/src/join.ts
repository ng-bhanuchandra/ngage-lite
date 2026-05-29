import { Ivschat, IVSRealTime } from "aws-sdk";

import { getGroup } from "./sdk/ddb";
import { createTokens } from "./tokens";
import { StageResponse, UserAttributes } from "./types";

/**
 * A function that creates creates a stage token for the
 * stage and room associated with the provided `groupId`
 */

async function join(
  groupId: string,
  userId: string,
  attributes: UserAttributes
) {
  let stageResponse: StageResponse;

  // Find resources
  try {
    const { stageId } = await getGroup(groupId);
    stageResponse = {
      id: stageId as IVSRealTime.Types.StageArn,
      token: "" as IVSRealTime.Types.ParticipantToken,
    };
  } catch (err) {
    throw new Error(
      `Failed to find associated resources: ${(err as Error).toString()}`
    );
  }

  // Create tokens
  try {
    const { stageTokenData } = await createTokens(
      stageResponse.id as string,
      userId as string,
      attributes as UserAttributes
    );
    stageResponse.token = stageTokenData;
  } catch (err) {
    throw new Error(`Failed to create tokens: ${(err as Error).toString()}`);
  }

  return {
    stage: stageResponse,
  };
}

// eslint-disable-next-line import/prefer-default-export
export { join };
