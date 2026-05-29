import { IVSRealTime } from "aws-sdk";

import { deleteGroup, getGroup, getSessionByGroupId } from "./sdk/ddb";
import { deleteStage } from "./sdk/realtime";
import { DeleteChannelCommand, IvsClient } from "@aws-sdk/client-ivs";

/**
 * A function that destroys a group and it's related resources.
 */
const ivsClient = new IvsClient({});

async function deleteGroupAndResources(groupId: string) {
  //get the stageId by groupId
  const { stageId } = await getGroup(groupId);
  if (!stageId) {
    throw new Error(
      `Failed to find associated resources with groupId: ${groupId} `
    );
  }

  //delete stage
  await deleteStage(groupId as IVSRealTime.Types.StageArn);

  // Deleted db entry
  await deleteGroup(groupId);
  console.log("deleted stage and group", groupId);

  //Delete channel
  const sessionItem = await getSessionByGroupId(groupId);
  const session = sessionItem[0];

  await ivsClient.send(
    new DeleteChannelCommand({
      arn: session.channelArn,
    })
  );
  console.log("deleted channel", session.channelArn);
}

// eslint-disable-next-line import/prefer-default-export
export { deleteGroupAndResources };
