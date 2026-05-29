import {
  NestedStack,
  NestedStackProps,
  RemovalPolicy,
  aws_dynamodb,
  aws_iam,
  aws_s3,
} from "aws-cdk-lib";
import { AttributeType } from "aws-cdk-lib/aws-dynamodb";
import { Effect, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

export interface IvsStageStackProps extends NestedStackProps {
  stage: string;
  channelAssetsBucket: aws_s3.Bucket;
}

export class IvsStageStack extends NestedStack {
  public readonly stagesTable: aws_dynamodb.Table;
  public readonly containerEnv: { [key: string]: string };
  public readonly policies: aws_iam.PolicyStatement[] = [];

  constructor(scope: Construct, id: string, props: IvsStageStackProps) {
    super(scope, id, props);

    const nestedStackName = "ivs-stages-v2";

    this.stagesTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-table-${props.stage}`,
      {
        tableName: `${nestedStackName}-table-${props.stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "groupId",
          type: AttributeType.STRING,
        },
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    const tablePS = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
        "dynamodb:Scan",
      ],
      resources: [this.stagesTable.tableArn],
    });

    const ivsPS = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["ivs:*"],
      resources: ["*"],
    });
    // const ivsRealTimePolicyStatement = new aws_iam.PolicyStatement({
    //   actions: [
    //     "ivs:StartComposition",
    //     "ivs:StopComposition",
    //     "ivs:CreateStorageConfiguration",
    //     "ivs:DeleteEncoderConfiguration",
    //     "ivs:DeleteStorageConfiguration",
    //     "ivs:CreateEncoderConfiguration",
    //   ],
    //   effect: aws_iam.Effect.ALLOW,
    //   resources: ["*", props.channelAssetsBucket.bucketArn],
    // });

    this.policies.push(tablePS, ivsPS);

    this.containerEnv = {
      STAGE_TABLE_NAME: this.stagesTable.tableName,
      // RECORDINGS_STORAGE_BUCKET: props.channelAssetsBucket.bucketName,
    };
  }
}
