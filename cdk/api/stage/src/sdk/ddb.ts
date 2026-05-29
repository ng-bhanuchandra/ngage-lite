import { DynamoDB, IVS, IVSRealTime } from "aws-sdk";

import { MultiHostGroup, UserAttributes } from "../types";
import { convertToAttr } from "@aws-sdk/util-dynamodb";

const region = process.env.AWS_REGION;
const { STAGE_TABLE_NAME, SESSIONS_TABLE_NAME } = process.env;

const ddbClient = new DynamoDB.DocumentClient({
  correctClockSkew: true,
  region,
});

async function scanGroups() {
  let tableData: DynamoDB.Types.ScanOutput;

  try {
    tableData = await ddbClient
      .scan({ TableName: STAGE_TABLE_NAME as string, Select: "ALL_ATTRIBUTES" })
      .promise();
  } catch (err) {
    throw new Error(`Failed to get stage data: ${(err as Error).toString()}`);
  }

  return tableData.Items as MultiHostGroup[];
}

async function getGroup(groupId: string) {
  let tableData: DynamoDB.Types.GetItemOutput;

  try {
    tableData = await ddbClient
      .get({
        TableName: STAGE_TABLE_NAME as string,
        Key: { groupId },
      })
      .promise();
  } catch (err) {
    throw new Error(`Failed to get stage data: ${(err as Error).toString()}`);
  }

  return tableData.Item as MultiHostGroup;
}

async function putGroup(
  groupId: string,
  stageId: IVSRealTime.Types.StageArn,
  hostAttributes: UserAttributes
) {
  // Write info to DynamoDB
  try {
    await ddbClient
      .put({
        TableName: STAGE_TABLE_NAME as string,
        Item: {
          groupId,
          stageId,
          stageAttributes: hostAttributes,
        },
      })
      .promise();
  } catch (err) {
    throw new Error(
      `Failed to update table ${STAGE_TABLE_NAME}: ${(err as Error).toString()}`
    );
  }
}

function deleteGroup(groupId: string) {
  return ddbClient
    .delete({
      TableName: STAGE_TABLE_NAME as string,
      Key: { groupId },
    })
    .promise();
}

const getSessionByGroupId = async (groupId: string) => {
  const session = await ddbClient
    .query({
      TableName: SESSIONS_TABLE_NAME,
      IndexName: "stageGroupIdIndex",
      KeyConditionExpression: "stageGroupId = :groupId",
      ExpressionAttributeValues: {
        ":groupId": groupId,
      },
    })
    .promise();

  return session.Items;
};

export {
  ddbClient,
  deleteGroup,
  getGroup,
  putGroup,
  scanGroups,
  getSessionByGroupId,
};
