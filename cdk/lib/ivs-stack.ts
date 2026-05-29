import {
  CfnOutput,
  Duration,
  Stack,
  StackProps,
  aws_cloudfront,
  aws_cloudfront_origins,
  aws_ec2,
  aws_ecr_assets,
  aws_ecs,
  aws_iam,
  aws_ecs as ecs,
  aws_elasticloadbalancingv2 as elbv2,
} from "aws-cdk-lib";
import { Construct } from "constructs";
import { ChannelType, TranscodePreset } from "@aws-sdk/client-ivs";
import { IvsChannelStack } from "./nestedStacks/ivs-channels-ns";
import * as path from "path";
import { IvsMetricsStack } from "./nestedStacks/ivs-metrics-ns";
import LoadBalancer from "./Constructs/LoadBalancer";
import { defaultTargetProps } from "./constants";
import { FargateEcsService } from "./Constructs/FargateEcsService";
import { IvsStageStack } from "./nestedStacks/ivs-stage-ns";

export interface IvsStackProps extends StackProps {
  stage: string;
  allowedOrigins: string[];
  clientBaseUrl: string;
  ivsAdvancedChannelTranscodePreset: TranscodePreset | string;
  ivsChannelType: ChannelType;
  maxAzs: number;
  minScalingCapacity: number;
}

export class IvsStack extends Stack {
  constructor(scope: Construct, id: string, props: IvsStackProps) {
    super(scope, id, props);

    const accountId = Stack.of(this).account;
    const region = Stack.of(this).region;
    const stackNamePrefix = "ivs-stack-v2";

    //VPC for ECS
    const vpc = new aws_ec2.Vpc(this, `${stackNamePrefix}-vpc-${props.stage}`, {
      maxAzs: props.maxAzs,
    });

    // ECS Cluster
    const cluster = new ecs.Cluster(
      this,
      `${stackNamePrefix}-cluster-${props.stage}`,
      { vpc: vpc }
    );

    //container image for ECS
    const containerImage = aws_ecs.ContainerImage.fromAsset(
      path.join(__dirname, "../api"),
      { platform: aws_ecr_assets.Platform.LINUX_AMD64 }
    );

    // Stream Events Load Balancer
    const streamEventsLoadBalancer = new elbv2.NetworkLoadBalancer(
      this,
      `ivs-stream-events-nlb-${props.stage}`,
      { vpc: vpc }
    );

    const channelsStack = new IvsChannelStack(this, "Channels", {
      stage: props.stage,
      allowedOrigins: props.allowedOrigins,
      ivsChannelType: props.ivsChannelType,
      ivsAdvancedChannelTranscodePreset:
        props.ivsAdvancedChannelTranscodePreset,
    });

    const {
      containerEnv: channelsContainerEnv,
      channelsTable,
      sessionsTable,
      policies: channelsPolicies,
      channelDistribution,
      sessionsTablePS,
      channelAssetsBucket,
      ivsPolicyStatement,
    } = channelsStack;

    const metricsStack = new IvsMetricsStack(this, "Metrics", {
      stage: props.stage,
      cluster,
      ivsChannelType: props.ivsChannelType,
      channelsTable,
      streamEventsLoadBalancer,
      sessionsTable,
      vpc,
      channelDistribution,
      ivsPolicyStatement,
    });
    const {
      containerEnv: metricsContainerEnv,
      policies: metricsPolicies,
      streamTable,
    } = metricsStack;

    const stageStack = new IvsStageStack(this, "Stages", {
      stage: props.stage,
      channelAssetsBucket,
    });

    const { containerEnv: stagesContainerEnv, policies: stagesPolicies } =
      stageStack;
    // clearSessionsLambda.addToRolePolicy(sessionsTablePS);

    // Attach extra policies and env variables to the Channels stack
    channelsPolicies.push(
      new aws_iam.PolicyStatement({
        actions: ["dynamodb:Query", "dynamodb:UpdateItem"],
        effect: aws_iam.Effect.ALLOW,
        resources: [
          streamTable.tableArn,
          `${streamTable.tableArn}/index/startTimeIndex`,
        ],
      }),
      new aws_iam.PolicyStatement({
        actions: ["dynamodb:Scan"],
        effect: aws_iam.Effect.ALLOW,
        resources: [
          streamTable.tableArn,
          `${streamTable.tableArn}/index/isOpenIndex`,
        ],
      })
    );
    channelsContainerEnv.STREAM_TABLE_NAME = streamTable.tableName;

    const baseContainerEnv = {
      ACCOUNT_ID: accountId,
      ALLOWED_ORIGINS: JSON.stringify(props.allowedOrigins),
      REGION: region,
    };
    let defaultLoadBalancer;    // Get certificate ARN from props or environment variable
    const certificateArn = process.env.CERTIFICATE_ARN;

    const { listener: sharedListener, loadBalancer: sharedLoadBalancer} =
      new LoadBalancer(this, `shared-load-balancer-${props.stage}`, {
        stage: props.stage,
        prefix: "shared",
        vpc,
        certificateArn: certificateArn, // Use certificate if available
      });

    const sharedContainerEnv = {
      ...baseContainerEnv,
      ...channelsContainerEnv,
      ...metricsContainerEnv,
      ...stagesContainerEnv,
    };
    const { service: sharedService } = new FargateEcsService(
      this,
      `${stackNamePrefix}-shared-service-${props.stage}`,
      {
        stage: props.stage,
        cluster,
        containerImage,
        environment: {
          ...sharedContainerEnv,
          SERVICE_NAME: "all",
        },
        minScalingCapacity: props.minScalingCapacity,
        policies: [
          ...channelsPolicies,
          ...metricsPolicies,
          ...stagesPolicies,
        ],
        prefix: "shared",
      }
    );

    defaultLoadBalancer = sharedLoadBalancer;
    sharedListener.addTargets("shared-target", {
      ...defaultTargetProps,
      targets: [sharedService],
    });    // Cloudfront Distribution
    const defaultOriginProps = {
      protocolPolicy: aws_cloudfront.OriginProtocolPolicy.HTTP_ONLY,
      connectionTimeout: Duration.seconds(10),
      readTimeout: Duration.seconds(30),
      keepaliveTimeout: Duration.seconds(60),
    };

    const defaultLoadBalancerOrigin =
      new aws_cloudfront_origins.LoadBalancerV2Origin(
        defaultLoadBalancer,
        defaultOriginProps
      );

    const defaultBehavior = {
      allowedMethods: aws_cloudfront.AllowedMethods.ALLOW_ALL,
      cachePolicy: aws_cloudfront.CachePolicy.CACHING_DISABLED,
      originRequestPolicy: aws_cloudfront.OriginRequestPolicy.ALL_VIEWER,
      origin: defaultLoadBalancerOrigin,
    };

    const additionalBehaviors = {
      "/channels": {
        ...defaultBehavior,
        cachePolicy: new aws_cloudfront.CachePolicy(
          this,
          `${stackNamePrefix}-channels-resource-cache-policy`,
          {
            defaultTtl: Duration.seconds(2),
            enableAcceptEncodingBrotli: true,
            enableAcceptEncodingGzip: true,
          }
        ),
      },
    };

    const distribution = new aws_cloudfront.Distribution(
      this,
      `${stackNamePrefix}-CF-distribution-${props.stage}`,
      { additionalBehaviors, defaultBehavior }
    );

    const containerEnvStr = `${Object.entries({
      ...sharedContainerEnv,
      SERVICE_NAME: "all",
    })
      .map(([key, val]) => `${key}=${JSON.stringify(val)}`)
      .join(" \\\n")}`;
    const apiBaseUrl = `https://${distribution.domainName}`;

    new CfnOutput(this, "containerEnvStr", { value: containerEnvStr });
    new CfnOutput(this, "apiBaseUrl", { value: apiBaseUrl });
  }
}
