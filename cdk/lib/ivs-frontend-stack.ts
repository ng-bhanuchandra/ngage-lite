import fs from 'fs';
import path from 'path';

import {
  aws_cloudfront as cloudfront,
  aws_s3 as s3,
  aws_s3_deployment as s3Deployment,
  CfnOutput,
  Fn,
  Stack,
  StackProps,
  RemovalPolicy,
  aws_cloudfront_origins as origins
} from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { IVSResourceWithChannelsConfig } from './constants';

interface IVSFrontendDeploymentStackProps extends StackProps {
  resourceConfig: IVSResourceWithChannelsConfig
}

const DEFAULT_CLIENT_BASE_URLS = ['', 'http://localhost:3000'];
export class IVSFrontendDeploymentStack extends Stack {
  constructor(
    scope: Construct,
    id: string,
    props: IVSFrontendDeploymentStackProps
  ) {
    super(scope, id, props);
    const { resourceConfig } = props;
    const stackNamePrefix = 'ivs-frontend-stack';
    const { allowedOrigins, stageName } = resourceConfig
    // Frontend App S3 Bucket
    const frontendAppS3Bucket = new s3.Bucket(
      this,
      `${stackNamePrefix}-FE-Bucket-${stageName}`,
      {
        autoDeleteObjects: true,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        removalPolicy: RemovalPolicy.DESTROY
      }
    );

    // Frontend App Cloudfront Distribution
    const frontendAppDistribution = new cloudfront.Distribution(
      this,
      `${stackNamePrefix}-FE-CFDistribution-${stageName}`,
      {
        defaultBehavior: {
          origin: new origins.S3Origin(frontendAppS3Bucket),
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS
        },
        defaultRootObject: 'index.html',
        errorResponses: [
          {
            httpStatus: 403,
            responseHttpStatus: 200,
            responsePagePath: '/index.html'
          }
        ]
      }
    );

    const frontendAppBaseUrl = `https://${frontendAppDistribution.domainName}`;

    allowedOrigins.push(frontendAppBaseUrl);

    // Override the clientBaseUrl only if the client base url config is not empty or a default value
    if (
      DEFAULT_CLIENT_BASE_URLS.some(
        (defaultUrl) => defaultUrl === resourceConfig.clientBaseUrl
      )
    ) {
      resourceConfig.clientBaseUrl = frontendAppBaseUrl;
    }

    new CfnOutput(this, `frontendAppBaseUr`, {
      value: frontendAppBaseUrl,
      exportName: `${id}-frontendAppBaseUrl`
    });

    // Export the bucket name, distribution ID and domain name for reference in the deployment stack
    new CfnOutput(this, `${stackNamePrefix}-FE-Bucket-Name-${stageName}`, {
      value: frontendAppS3Bucket.bucketName,
      exportName: `${id}-FE-Bucket-Name`
    });
    new CfnOutput(this, `${stackNamePrefix}-FE-CFDistribution-ID-${stageName}`, {
      value: frontendAppDistribution.distributionId,
      exportName: `${id}-FE-CFDistribution-ID`
    });
    new CfnOutput(this, `${stackNamePrefix}-FE-CFDistribution-Domain-Name-${stageName}`, {
      value: frontendAppDistribution.distributionDomainName,
      exportName: `${id}-FE-CFDistribution-Domain-Name`
    });
 
    // Deployment
    const buildPath = path.join(__dirname, '../../web-ui/build');
    const hasBuild = fs.existsSync(buildPath);
    const sources = hasBuild ? [s3Deployment.Source.asset(buildPath)] : [];
    new s3Deployment.BucketDeployment(this, `${stackNamePrefix}-Deployment-${stageName}`, {
      destinationBucket: frontendAppS3Bucket,
      distribution: frontendAppDistribution,
      sources,
      memoryLimit: 512 // MB
    });

  }
}
