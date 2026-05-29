import {
  DynamoDBClient,
  QueryCommand,
  UpdateItemCommand,
} from "@aws-sdk/client-dynamodb";
import { convertToAttr, unmarshall } from "@aws-sdk/util-dynamodb";
import { DeleteChannelCommand, IvsClient } from "@aws-sdk/client-ivs";
import {
  IVSRealTimeClient,
  ListStagesCommand,
  DeleteStageCommand,
} from "@aws-sdk/client-ivs-realtime";

const ivsRealTimeClient = new IVSRealTimeClient();
const ivsClient = new IvsClient({});

const dynamoDbClient = new DynamoDBClient({});
const maxAttempts = 5;
const baseDelay = 1000;

export const clearIdleStages = async (event) => {
  try {
    await listAndDeleteIdleStages();
  } catch (error) {
    console.error("Unhandled error:", error);
    throw error;
  }

  async function listAndDeleteIdleStages(nextToken = null) {
    try {
      const input = {
        maxResults: 10,
        nextToken: null,
      };
      if (nextToken) {
        input.nextToken = nextToken;
      }

      const command = new ListStagesCommand(input);
      const response = await ivsRealTimeClient.send(command);
      console.log("Fetched stages:", response);

      for (const stage of response.stages) {
        if (!stage.activeSessionId) {
          try {
            const deleteStageCommand = new DeleteStageCommand({
              arn: stage?.arn,
            });
            await ivsRealTimeClient.send(deleteStageCommand);
            console.log("Deleted idle stage:", stage.arn);

            const sessionRecord = await dynamoDbClient.send(
              new QueryCommand({
                TableName: process.env.SESSIONS_TABLE_NAME,
                IndexName: "stageGroupIdIndex",
                KeyConditionExpression: "stageGroupId = :groupId",
                ExpressionAttributeValues: {
                  ":groupId": convertToAttr(stage.arn),
                },
              })
            );

            if (sessionRecord.Count > 0) {
              const session = unmarshall(sessionRecord.Items[0]);
              const deleteChannelCommand = new DeleteChannelCommand({
                arn: session.channelArn,
              });
              await ivsClient.send(deleteChannelCommand);

              await dynamoDbClient.send(
                new UpdateItemCommand({
                  TableName: process.env.SESSIONS_TABLE_NAME,
                  Key: { id: convertToAttr(session.id) },
                  UpdateExpression: "SET isSessionLive = :isSessionLive",
                  ExpressionAttributeValues: {
                    ":isSessionLive": convertToAttr("false"),
                  },
                })
              );
            }
          } catch (deleteError) {
            if (deleteError.name === "ResourceNotFoundException") {
              console.log(
                `Stage not found, may have been already deleted: ${stage.arn}`
              );
            } else if (deleteError.name === "TooManyRequestsException") {
              console.log(
                `Rate limited when deleting stage ${stage.arn}. Retrying...`
              );
              //   await setTimeout(baseDelay);
            } else {
              console.error(`Error deleting stage ${stage.arn}:`, deleteError);
            }
          }
          //   await setTimeout(100);
        }
      }

      if (response.nextToken) {
        await listAndDeleteIdleStages(response.nextToken);
      }
    } catch (error) {
      console.log("Error listing stages:", error);
      //   if (error.name === "TooManyRequestsException" && attempt < maxAttempts) {
      //     const delay = baseDelay * Math.pow(2, attempt - 1);
      //     console.log(
      //       `Rate limited. Retrying in ${delay}ms. Attempt ${attempt} of ${maxAttempts}`
      //     );
      //     await setTimeout(delay);
      //     return listAndDeleteIdleStages(nextToken, attempt + 1);
      //   } else {
      //     throw error;
      //   }
    }
  }
};
