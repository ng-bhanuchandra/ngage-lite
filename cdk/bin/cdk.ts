import "source-map-support/register";
import { App } from "aws-cdk-lib";
import { IvsStack } from "../lib/ivs-stack";
import { IVSFrontendDeploymentStack } from "../lib/ivs-frontend-stack";
import { IVSResourceWithChannelsConfig } from "../lib/constants";

const app = new App();

const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = process.env.CDK_DEFAULT_REGION;

new IvsStack(app, "ivs-stack-staging-v2", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  stackName: "ivs-stack-staging-v2",
  stage: "staging",
  allowedOrigins: ["*"],
  clientBaseUrl: "http://localhost:3000",
  ivsChannelType: "BASIC",
  ivsAdvancedChannelTranscodePreset: "",
  maxAzs: 2,
  minScalingCapacity: 1,
});

new IVSFrontendDeploymentStack(app, "ivs-frontend-stack-staging-v2", {
  env: { account, region },
  tags: { stage: "staging", project: "ivs" },
  resourceConfig: app.node.tryGetContext("staging"),
});

new IvsStack(app, "ivs-stack-dev-v2", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  stackName: "ivs-stack-dev-v2",
  stage: "dev",
  allowedOrigins: ["*"],
  clientBaseUrl: "http://localhost:3000",
  ivsChannelType: "BASIC",
  ivsAdvancedChannelTranscodePreset: "",
  maxAzs: 2,
  minScalingCapacity: 1,
});

new IVSFrontendDeploymentStack(app, "ivs-frontend-stack-dev-v2", {
  env: { account, region },
  tags: { stage: "dev", project: "ivs" },
  resourceConfig: app.node.tryGetContext("dev"),
});

//stack for QA
new IvsStack(app, "ivs-stack-qa-v2", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  stackName: "ivs-stack-qa-v2",
  stage: "qa",
  allowedOrigins: ["*"],
  clientBaseUrl: "http://localhost:3000",
  ivsChannelType: "BASIC",
  ivsAdvancedChannelTranscodePreset: "",
  maxAzs: 2,
  minScalingCapacity: 1,
});

new IVSFrontendDeploymentStack(app, "ivs-frontend-stack-qa-v2", {
  env: { account, region },
  tags: { stage: "qa", project: "ivs" },
  resourceConfig: app.node.tryGetContext("qa"),
});
