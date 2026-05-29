import {
  NestedStack,
  NestedStackProps,
  RemovalPolicy,
  aws_cloudfront,
  aws_cloudfront_origins,
  aws_dynamodb,
  aws_iam,
  aws_ivschat,
  aws_lambda,
  aws_logs,
  aws_s3,
  aws_ivs as ivs,
} from "aws-cdk-lib";
import {
  AllowedMethods,
  CachedMethods,
  Distribution,
  OriginRequestPolicy,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from "aws-cdk-lib/aws-cloudfront";
import { ProjectionType } from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";
// import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs"; // TODO: Uncomment this line
import path from "path";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";

export interface IvsChannelStackProps extends NestedStackProps {
  stage: string;
  allowedOrigins: string[];
  ivsChannelType: string;
  ivsAdvancedChannelTranscodePreset: string;
}

export class IvsChannelStack extends NestedStack {
  public readonly policies: aws_iam.PolicyStatement[] = [];
  public readonly channelDistribution: Distribution;
  public readonly channelsTable: aws_dynamodb.Table;
  public readonly sessionsTable: aws_dynamodb.Table;
  public readonly scheduledSessionsTable: aws_dynamodb.Table;
  public readonly participantsTable: aws_dynamodb.Table;
  public readonly sessionsTablePS: aws_iam.PolicyStatement;
  public readonly ivsPolicyStatement: aws_iam.PolicyStatement;
  public readonly chatLogGroup: aws_logs.LogGroup;
  public readonly chatLoggingConfig: aws_ivschat.CfnLoggingConfiguration;
  public readonly containerEnv: { [key: string]: string };
  public readonly channelAssetsBucket: aws_s3.Bucket;
  // public readonly clearIdleStagesLambda: NodejsFunction;

  constructor(scope: Construct, id: string, props: IvsChannelStackProps) {
    super(scope, id, props);

    const nestedStackName = "ivs-channel-v2";

    // Dynamo DB Channels Table
    this.channelsTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-${props.stage}`,
      {
        tableName: `${nestedStackName}-${props.stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "id",
          type: aws_dynamodb.AttributeType.STRING,
        },
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    //add indexes on dynamodb table
    this.channelsTable.addGlobalSecondaryIndex({
      indexName: "channelArnIndex",
      partitionKey: {
        name: "channelArn",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.channelsTable.addGlobalSecondaryIndex({
      indexName: "channelAssetIdIndex",
      partitionKey: {
        name: "channelAssetId",
        type: aws_dynamodb.AttributeType.STRING,
      },
      projectionType: ProjectionType.INCLUDE,
      nonKeyAttributes: ["channelAssets"],
    });

    this.channelsTable.addGlobalSecondaryIndex({
      indexName: "usernameIndex",
      partitionKey: {
        name: "username",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    //Sessions Dynamo table
    this.sessionsTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-sessions-${props.stage}`,
      {
        tableName: `${nestedStackName}-sessions-${props.stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "id",
          type: aws_dynamodb.AttributeType.STRING,
        },
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    this.sessionsTable.addGlobalSecondaryIndex({
      indexName: "channelIdIndex",
      partitionKey: {
        name: "channelId",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });
    this.sessionsTable.addGlobalSecondaryIndex({
      indexName: "isSessionLiveIndex",
      partitionKey: {
        name: "isSessionLive",
        type: aws_dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: "channelArn",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });
    this.sessionsTable.addGlobalSecondaryIndex({
      indexName: "usernameIndex",
      partitionKey: {
        name: "username",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.sessionsTable.addGlobalSecondaryIndex({
      indexName: "channelArnIndex",
      partitionKey: {
        name: "channelArn",
        type: aws_dynamodb.AttributeType.STRING,
      },
      projectionType: ProjectionType.INCLUDE,
      nonKeyAttributes: ["isSessionLive"],
    });

    this.sessionsTable.addGlobalSecondaryIndex({
      indexName: "stageGroupIdIndex",
      partitionKey: {
        name: "stageGroupId",
        type: aws_dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: "isSessionLive",
        type: aws_dynamodb.AttributeType.STRING,
      },
      projectionType: ProjectionType.INCLUDE,
      nonKeyAttributes: ["channelArn", "isSessionLive", "username"],
    });

    // In the IvsChannelStack constructor
    this.scheduledSessionsTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-scheduled-sessions-${props.stage}`,
      {
        tableName: `${nestedStackName}-scheduled-sessions-${props.stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "id",
          type: aws_dynamodb.AttributeType.STRING,
        },
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    // Add GSI for querying by host
    this.scheduledSessionsTable.addGlobalSecondaryIndex({
      indexName: "hostUsernameIndexV2",
      partitionKey: {
        name: "hostUsername",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.scheduledSessionsTable.addGlobalSecondaryIndex({
      indexName: "sessionIdIndexV2",
      partitionKey: {
        name: "sessionId",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.scheduledSessionsTable.addGlobalSecondaryIndex({
      indexName: "recurrenceIdIndex",
      partitionKey: {
        name: "recurrenceId",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    // Add a new DynamoDB table for storing scheduleId with participants list
    this.participantsTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-participants-${props.stage}`,
      {
        tableName: `${nestedStackName}-participants-${props.stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "participantId",
          type: aws_dynamodb.AttributeType.STRING,
        },

        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    // Add GSI for querying by scheduleId
    this.participantsTable.addGlobalSecondaryIndex({
      indexName: "participantIndex",
      partitionKey: {
        name: "participant",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.participantsTable.addGlobalSecondaryIndex({
      indexName: "scheduleIdIndex",
      partitionKey: {
        name: "scheduleId",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    //s3 bucket for channel assets
    this.channelAssetsBucket = new aws_s3.Bucket(
      this,
      `${nestedStackName}-assets-${props.stage}`,
      {
        bucketName: `${nestedStackName}-assets-${props.stage}`,
        blockPublicAccess: new aws_s3.BlockPublicAccess({
          blockPublicAcls: true,
          ignorePublicAcls: true,
          blockPublicPolicy: true,
          restrictPublicBuckets: true,
        }),
        cors: [
          {
            allowedOrigins: props.allowedOrigins,
            allowedHeaders: ["*"],
            allowedMethods: [
              aws_s3.HttpMethods.GET,
              aws_s3.HttpMethods.PUT,
              aws_s3.HttpMethods.POST,
            ],
            exposedHeaders: ["Location", "x-amz-version-id", "Date"],
          },
        ],
        objectOwnership: aws_s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    //origin access identity for s3 cloudfront
    const channelOriginAccessIdentity = new aws_cloudfront.OriginAccessIdentity(
      this,
      `${nestedStackName}-cloudfrontOriginAccessIdentity-${props.stage}`,
      {
        comment:
          "This OAI is used to allow cloudfront to get objects from the channel assets bucket",
      }
    );

    const cloudfrontPolicyStatementForS3 = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: ["s3:GetObject"],
      resources: [`${this.channelAssetsBucket.bucketArn}/*`],
      principals: [
        new aws_iam.CanonicalUserPrincipal(
          channelOriginAccessIdentity.cloudFrontOriginAccessIdentityS3CanonicalUserId
        ),
      ],
    });

    this.channelAssetsBucket.addToResourcePolicy(
      cloudfrontPolicyStatementForS3
    );

    //cloudfront distribution
    this.channelDistribution = new Distribution(
      this,
      `${nestedStackName}-distribution-${props.stage}`,
      {
        defaultBehavior: {
          origin: new aws_cloudfront_origins.S3Origin(
            this.channelAssetsBucket,
            {
              originAccessIdentity: channelOriginAccessIdentity,
            }
          ),
          allowedMethods: AllowedMethods.ALLOW_ALL,
          cachedMethods: CachedMethods.CACHE_GET_HEAD,
          originRequestPolicy: OriginRequestPolicy.CORS_S3_ORIGIN,
          responseHeadersPolicy: ResponseHeadersPolicy.CORS_ALLOW_ALL_ORIGINS,
          viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
      }
    );

    // Cloudwatch Chat Log Group
    this.chatLogGroup = new aws_logs.LogGroup(
      this,
      `${nestedStackName}-Chat-LogGroup-${props.stage}`,
      {
        removalPolicy: RemovalPolicy.DESTROY,
        logGroupName: `IVS-Chat-Loggroup-${props.stage}`,
      }
    );

    this.chatLoggingConfig = new aws_ivschat.CfnLoggingConfiguration(
      this,
      `${nestedStackName}-Chat-LogConfig-${props.stage}`,
      {
        name: "ivs-chat-logging-config",
        destinationConfiguration: {
          cloudWatchLogs: {
            logGroupName: this.chatLogGroup.logGroupName,
          },
        },
      }
    );

    //--- lambda to clear inactive stages

    // this.clearIdleStagesLambda = new NodejsFunction(
    //   this,
    //   `ivs-clear-idle-stages-${props.stage}`,
    //   {
    //     functionName: `ivs-clear-idle-stages-${props.stage}`,
    //     runtime: aws_lambda.Runtime.NODEJS_20_X,
    //     entry: path.join(__dirname, "../../api/lambdas/ClearIdleStages.ts"),
    //     handler: "clearIdleStages",
    //     environment: {
    //       SESSIONS_TABLE_NAME: this.sessionsTable.tableName,
    //     },
    //   }
    // );
    // Create an EventBridge Rule to schedule the Lambda
    // const eventsRule = new events.Rule(
    //   this,
    //   `ivs-clear-stages-rule-${props.stage}`,
    //   {
    //     ruleName: `ivs-clear-stages-rule-${props.stage}`,
    //     schedule: events.Schedule.expression("cron(0 3 * * ? *)"), // Run every day at 3am
    //     targets: [new targets.LambdaFunction(this.clearIdleStagesLambda)],
    //   }
    // );

    // Create IAM role with MediaConvert permissions
    const mediaConvertRole = new aws_iam.Role(this, `${nestedStackName}-mediaconvert-${props.stage}`, {
      roleName: `${nestedStackName}-mediaconvert-${props.stage}`,
      assumedBy: new aws_iam.ServicePrincipal('mediaconvert.amazonaws.com'),
      description: 'Role for MediaConvert to access S3 buckets',
    });

    mediaConvertRole.addToPolicy(
      new aws_iam.PolicyStatement({
        effect: aws_iam.Effect.ALLOW,
        actions: [
          "s3:GetObject",
          "s3:GetBucketLocation",
          "s3:ListBucket"
        ],
        resources: [
          this.channelAssetsBucket.bucketArn,
          `${this.channelAssetsBucket.bucketArn}/*`
        ],
      })
    );

    //----- policies ----//
    const channelAssetsObjectsPS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: ["s3:PutObject", "s3:DeleteObject", "s3:DeleteObjects"],
      resources: [`${this.channelAssetsBucket.bucketArn}/*`],
    });

    const channelSecretsManagerPS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: ["secretsmanager:GetSecretValue"],
      resources: ["*"],
    });

    const channelAssetsBucketPS = new aws_iam.PolicyStatement({
      actions: ["s3:ListBucket"],
      effect: aws_iam.Effect.ALLOW,
      resources: [this.channelAssetsBucket.bucketArn],
    });

    const channelsTablePS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
      ],
      resources: [
        this.channelsTable.tableArn,
        `${this.channelsTable.tableArn}/index/channelArnIndex`,
        `${this.channelsTable.tableArn}/index/usernameIndex`,
      ],
    });

    this.sessionsTablePS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
        "dynamodb:Scan",
      ],
      resources: [
        this.sessionsTable.tableArn,
        `${this.sessionsTable.tableArn}/index/channelIdIndex`,
        `${this.sessionsTable.tableArn}/index/isSessionLiveIndex`,
        `${this.sessionsTable.tableArn}/index/usernameIndex`,
        `${this.sessionsTable.tableArn}/index/channelArnIndex`,
        `${this.sessionsTable.tableArn}/index/stageGroupIdIndex`,
      ],
    });

    const scheduledSessionsTablePS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
      ],
      resources: [
        this.scheduledSessionsTable.tableArn,
        `${this.scheduledSessionsTable.tableArn}/index/hostUsernameIndexV2`,
      ],
    });

    const participantsTablePS = new aws_iam.PolicyStatement({
      effect: aws_iam.Effect.ALLOW,
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
      ],
      resources: [
        this.participantsTable.tableArn,
        `${this.participantsTable.tableArn}/index/participantIndex`,
      ],
    });



    const chatCloudWatchPolicyStatement = new aws_iam.PolicyStatement({
      actions: ["logs:FilterLogEvents"],
      effect: aws_iam.Effect.ALLOW,
      resources: ["*"],
    });

    this.ivsPolicyStatement = new aws_iam.PolicyStatement({
      actions: [
        "ivs:CreateChannel",
        "ivs:CreateStreamKey",
        "ivs:DeleteChannel",
        "ivs:DeleteStreamKey",
        "ivs:StopStream",
        "ivs:PutMetadata",
        "ivs:TagResource",
        "ivs:ListStages",
        "ivs:DeleteStage",
        "ivs:ListStageSessions",
        "ivsrealtime:StartComposition",
        "ivsrealtime:StopComposition",
        "ivsrealtime:GetComposition",
        "ivsrealtime:ListCompositions"
      ],
      effect: aws_iam.Effect.ALLOW,
      resources: ["*"],
    });

    // this.clearIdleStagesLambda.addToRolePolicy(this.ivsPolicyStatement);
    // this.clearIdleStagesLambda.addToRolePolicy(this.sessionsTablePS);

    const ivsChatPolicyStatement = new aws_iam.PolicyStatement({
      actions: [
        "ivschat:CreateChatToken",
        "ivschat:CreateRoom",
        "ivschat:DeleteMessage",
        "ivschat:DeleteRoom",
        "ivschat:DisconnectUser",
        "ivschat:SendEvent",
        "ivschat:TagResource",
        "ivschat:CreateLoggingConfiguration",
      ],
      effect: aws_iam.Effect.ALLOW,
      resources: ["*"],
    });

    const cfnRecordingConfiguration = new ivs.CfnRecordingConfiguration(
      this,
      "IvsCfnRecordingConfiguration",
      {
        destinationConfiguration: {
          s3: {
            bucketName: this.channelAssetsBucket.bucketName,
          },
        },
        name: `${nestedStackName}-recording-configuration-${props.stage}`,
        // recordingReconnectWindowSeconds: 123,
        // renditionConfiguration: {
        //   renditions: ['renditions'],
        //   renditionSelection: 'renditionSelection',
        // },
        // tags: [{
        //   key: 'key',
        //   value: 'value',
        // }],
        // thumbnailConfiguration: {
        //   recordingMode: 'recordingMode',
        //   resolution: 'resolution',
        //   storage: ['storage'],
        //   targetIntervalSeconds: 123,
        // },
      }
    );

    const cfnEncoderConfiguration = new ivs.CfnEncoderConfiguration(
      this,
      "IvsCfnEncoderConfiguration",
      {
        name: `${nestedStackName}-encoder-configuration-${props.stage}`,
        video: { // Update this config to change the video config
          bitrate: 2500000,
          framerate: 30,
          height: 360,
          width: 360,
        }
      }
    );

    // Create an IAM role for the IVS Storage Configuration
    const ivsStorageRole = new aws_iam.Role(
      this,
      `${nestedStackName}-ivs-storage-role-${props.stage}`,
      {
        assumedBy: new aws_iam.ServicePrincipal(`ivs-composite.${this.region}.amazonaws.com`),
        description: 'Role for IVS Storage Configuration',
      }
    );

    // Add permissions to the role with the right conditions for IVS Realtime
    ivsStorageRole.addToPolicy(
      new aws_iam.PolicyStatement({
        effect: aws_iam.Effect.ALLOW,
        actions: ["s3:PutObject", "s3:GetObject", "s3:PutObjectAcl"],
        resources: [`${this.channelAssetsBucket.bucketArn}/*`],
        conditions: {
          StringEquals: {
            "s3:x-amz-acl": "bucket-owner-full-control"
          },
          Bool: {
            "aws:SecureTransport": "true"
          }
        }
      })
    );

    // Create a trust relationship between IVS Composite and the bucket
    const ivsStoragePolicyStatement = new aws_iam.PolicyStatement({
      sid: `Composite-${props.stage}`,
      effect: aws_iam.Effect.ALLOW,
      actions: ["s3:PutObject", "s3:PutObjectAcl"],
      resources: [`${this.channelAssetsBucket.bucketArn}/*`],
      principals: [
        new aws_iam.ServicePrincipal(`ivs-composite.${this.region}.amazonaws.com`)
      ],
      conditions: {
        StringEquals: {
          "s3:x-amz-acl": "bucket-owner-full-control"
        },
        Bool: {
          "aws:SecureTransport": "true"
        }
      }
    });

    const cfnStorageConfiguration = new ivs.CfnStorageConfiguration(
      this,
      "IvsCfnStorageConfiguration",
      {
        s3: {
          bucketName: this.channelAssetsBucket.bucketName,
        },
        name: `${nestedStackName}-storage-configuration-${props.stage}`
      }
    );

    // Add this policy to the bucket directly
    this.channelAssetsBucket.addToResourcePolicy(ivsStoragePolicyStatement);

    this.containerEnv = {
      CHANNEL_ASSETS_BUCKET_NAME: this.channelAssetsBucket.bucketName,
      CHANNELS_TABLE_NAME: this.channelsTable.tableName,
      SESSIONS_TABLE_NAME: this.sessionsTable.tableName,
      IVS_CHANNEL_TYPE: props.ivsChannelType,
      IVS_ADVANCED_CHANNEL_TRANSCODE_PRESET:
        props.ivsAdvancedChannelTranscodePreset,
      IVS_CHAT_LOG_GROUP_NAME: this.chatLogGroup.logGroupName,
      IVS_CHAT_LOGGING_CONFIGURATION_ARN: this.chatLoggingConfig.attrArn,
      IVS_RECORDING_CONFIGURATION_ARN: cfnRecordingConfiguration.attrArn,
      SCHEDULED_SESSIONS_TABLE_NAME: this.scheduledSessionsTable.tableName,
      PARTICIPANTS_TABLE_NAME: this.participantsTable.tableName,
      CHANNEL_ASSETS_URL: `https://${this.channelDistribution.domainName}`,
      IVS_ENCODER_CONFIGURATION_ARN: cfnEncoderConfiguration.attrArn,
      IVS_STORAGE_CONFIGURATION_ARN: cfnStorageConfiguration.attrArn,
    };

    this.policies.push(
      channelAssetsObjectsPS,
      channelSecretsManagerPS,
      channelAssetsBucketPS,
      channelsTablePS,
      this.sessionsTablePS,
      ivsChatPolicyStatement,
      this.ivsPolicyStatement,
      chatCloudWatchPolicyStatement,
      scheduledSessionsTablePS,
      participantsTablePS
    );
  }
}
