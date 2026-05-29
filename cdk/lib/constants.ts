import { ChannelType, TranscodePreset } from "@aws-sdk/client-ivs";
import { aws_elasticloadbalancingv2, aws_logs as logs } from "aws-cdk-lib";

export const defaultTargetProps: Partial<aws_elasticloadbalancingv2.AddApplicationTargetsProps> =
  {
    healthCheck: { path: "/status" },
    port: 8080,
    protocol: aws_elasticloadbalancingv2.ApplicationProtocol.HTTP,
  };

export interface IVSResourceWithChannelsConfig {
  stageName: string;
  allowedOrigins: string[];
  clientBaseUrl: string;
  ivsChannelType: ChannelType;
  ivsAdvancedChannelTranscodePreset: TranscodePreset | string;
  maxAzs: number;
  minScalingCapacity: number;
}
