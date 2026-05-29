import { ChannelType } from "@aws-sdk/client-ivs";
import {
  NestedStack,
  NestedStackProps,
  RemovalPolicy,
  aws_dynamodb,
  aws_ec2,
  aws_ecr_assets,
  aws_ecs,
  aws_elasticloadbalancingv2 as elbv2,
  aws_iam,
  aws_apigateway,
  aws_events,
  Stack,
  aws_events_targets,
  aws_cloudfront,
} from "aws-cdk-lib";
import { ProjectionType } from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";
import * as path from "path";
import { FargateEcsService } from "../Constructs/FargateEcsService";

export interface MetricsStackProps extends NestedStackProps {
  stage: string;
  cluster: aws_ecs.Cluster;
  ivsChannelType: ChannelType;
  channelsTable: aws_dynamodb.Table;
  streamEventsLoadBalancer: elbv2.NetworkLoadBalancer;
  sessionsTable: aws_dynamodb.Table;
  vpc: aws_ec2.Vpc;
  channelDistribution: aws_cloudfront.Distribution;
  ivsPolicyStatement: aws_iam.PolicyStatement;
}

export class IvsMetricsStack extends NestedStack {
  public readonly streamTable: aws_dynamodb.Table;
  public readonly policies: aws_iam.PolicyStatement[] = [];
  public readonly containerEnv: { [key: string]: string };

  constructor(scope: Construct, id: string, props: MetricsStackProps) {
    super(scope, id, props);

    const region = Stack.of(this).region;
    const nestedStackName = "ivs-streams-v2";
    const {
      cluster,
      ivsChannelType,
      channelsTable,
      vpc,
      stage,
      streamEventsLoadBalancer,
      sessionsTable,
      channelDistribution,
      ivsPolicyStatement,
    } = props;

    // Dynamo DB Stream Table
    this.streamTable = new aws_dynamodb.Table(
      this,
      `${nestedStackName}-metric-${stage}`,
      {
        tableName: `${nestedStackName}-metric-${stage}`,
        billingMode: aws_dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: {
          name: "channelArn",
          type: aws_dynamodb.AttributeType.STRING,
        },
        sortKey: { name: "id", type: aws_dynamodb.AttributeType.STRING },
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    // This is required to sort the results by startTime
    this.streamTable.addLocalSecondaryIndex({
      indexName: "startTimeIndex",
      sortKey: { name: "startTime", type: aws_dynamodb.AttributeType.STRING },
    });

    this.streamTable.addGlobalSecondaryIndex({
      indexName: "streamIdIndex",
      partitionKey: {
        name: "id",
        type: aws_dynamodb.AttributeType.STRING,
      },
    });

    this.streamTable.addGlobalSecondaryIndex({
      indexName: "isOpenIndex",
      partitionKey: {
        name: "channelArn",
        type: aws_dynamodb.AttributeType.STRING,
      },
      sortKey: { name: "isOpen", type: aws_dynamodb.AttributeType.STRING },
      projectionType: ProjectionType.INCLUDE,
      nonKeyAttributes: [
        "endTime",
        "truncatedEvents",
        "channelArn",
        "startTime",
      ],
    });

    // IAM Policies
    const streamTablePolicyStatement = new aws_iam.PolicyStatement({
      actions: ["dynamodb:Query", "dynamodb:GetItem", "dynamodb:UpdateItem"],
      effect: aws_iam.Effect.ALLOW,
      resources: [
        this.streamTable.tableArn,
        `${this.streamTable.tableArn}/index/startTimeIndex`,
        `${this.streamTable.tableArn}/index/streamIdIndex`,
        `${this.streamTable.tableArn}/index/isOpenIndex`,
      ],
    });
    const metricsCloudWatchPolicyStatement = new aws_iam.PolicyStatement({
      actions: ["cloudwatch:GetMetricData"],
      effect: aws_iam.Effect.ALLOW,
      resources: ["*"],
    });
    const metricsIvsPolicyStatement = new aws_iam.PolicyStatement({
      actions: ["ivs:GetStreamSession"],
      effect: aws_iam.Effect.ALLOW,
      resources: ["*"],
    });

    this.policies.push(
      streamTablePolicyStatement,
      metricsCloudWatchPolicyStatement,
      metricsIvsPolicyStatement
    );

    // Stream Events Container Image
    const containerImage = aws_ecs.ContainerImage.fromAsset(
      path.join(__dirname, "../../streamEventsApi"),
      { platform: aws_ecr_assets.Platform.LINUX_AMD64 }
    );

    const streamEventsSecurityGroup = new aws_ec2.SecurityGroup(
      this,
      "StreamEvents-Security-Group",
      { vpc: vpc }
    );

    streamEventsSecurityGroup.addIngressRule(
      aws_ec2.Peer.anyIpv4(),
      aws_ec2.Port.tcp(8080),
      "Allow inbound traffic to 8080 IPv4"
    );
    streamEventsSecurityGroup.addIngressRule(
      aws_ec2.Peer.anyIpv4(),
      aws_ec2.Port.tcp(80),
      "Allow inbound traffic to 80 IPv4"
    );

    const channelsTablePolicyStatement = new aws_iam.PolicyStatement({
      actions: ["dynamodb:Query"],
      effect: aws_iam.Effect.ALLOW,
      resources: [
        channelsTable.tableArn,
        `${channelsTable.tableArn}/index/channelArnIndex`,
      ],
    });

    const sessionsTablePolicyStatement = new aws_iam.PolicyStatement({
      actions: [
        "dynamodb:Query",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
      ],
      effect: aws_iam.Effect.ALLOW,
      resources: [
        sessionsTable.tableArn,
        `${sessionsTable.tableArn}/index/channelIdIndex`,
        `${sessionsTable.tableArn}/index/isSessionLiveIndex`,
        `${sessionsTable.tableArn}/index/usernameIndex`,
        `${sessionsTable.tableArn}/index/channelArnIndex`,
        `${sessionsTable.tableArn}/index/stageGroupIdIndex`,
      ],
    });

    //ECS
    const { service: streamEventsService } = new FargateEcsService(
      this,
      `${nestedStackName}-service-${stage}`,
      {
        stage,
        cluster,
        containerImage,
        environment: {
          STREAM_TABLE_NAME: this.streamTable.tableName,
          CHANNELS_TABLE_NAME: channelsTable.tableName,
          SESSIONS_TABLE_NAME: sessionsTable.tableName,
          CHANNEL_ASSETS_URL: `https://${channelDistribution.domainName}`,
          REGION: region,
        },
        minScalingCapacity: 1,
        policies: [
          streamTablePolicyStatement,
          channelsTablePolicyStatement,
          sessionsTablePolicyStatement,
          ivsPolicyStatement,
        ],
        prefix: "ivs-stream-events",
        securityGroups: [streamEventsSecurityGroup],
      }
    );

    const streamEventsListener = streamEventsLoadBalancer.addListener(
      `events-listener-${stage}`,
      { port: 80, protocol: elbv2.Protocol.TCP }
    );
    streamEventsListener.addTargets("events-target", {
      healthCheck: {
        protocol: elbv2.Protocol.HTTP,
        path: "/status",
      },
      port: 8080,
      targets: [streamEventsService],
    });

    // Stream Events API Gateway
    const streamEventsApiGateway = new aws_apigateway.RestApi(
      this,
      `${nestedStackName}-events-API-gateway-${stage}`,
      {}
    );
    const link = new aws_apigateway.VpcLink(this, "link", {
      targets: [streamEventsLoadBalancer],
    });
    const integration = new aws_apigateway.Integration({
      integrationHttpMethod: "POST",
      options: {
        connectionType: aws_apigateway.ConnectionType.VPC_LINK,
        vpcLink: link,
      },
      type: aws_apigateway.IntegrationType.HTTP_PROXY,
    });
    streamEventsApiGateway.root
      .addResource("streamEvents")
      .addMethod("POST", integration);

    new aws_events.Rule(
      this,
      `${nestedStackName}-stream-events-rule-${stage}`,
      {
        eventPattern: {
          source: ["aws.ivs"],
          region: [region],
          detailType: [
            "IVS Stream State Change",
            "IVS Stream Health Change",
            "IVS Limit Breach",
            "IVS Recording State Change",
          ],
        },
        targets: [
          new aws_events_targets.ApiGateway(streamEventsApiGateway, {
            method: "POST",
            path: "/streamEvents",
          }),
        ],
      }
    );

    this.containerEnv = {
      IVS_CHANNEL_TYPE: ivsChannelType,
      /**
       * The following pagination values need to have specific lengths:
       * - PAGINATION_TOKEN_KEY should be 32 characters long
       * - PAGINATION_TOKEN_IV should be 16 characters long
       * These values are used to encode and decode the stream sessions pagination tokens
       * and should be changed before deploying to production.
       */
      PAGINATION_TOKEN_KEY: "mqGmnKzveqqSQLbdXspNgJFHpLdCsy78",
      PAGINATION_TOKEN_IV: "GhAnBByRBTJL9tgN",
      STREAM_TABLE_NAME: this.streamTable.tableName,
    };
  }
}
