import {
  aws_ec2,
  aws_ecs,
  aws_iam,
  Duration,
  aws_logs as logs,
  RemovalPolicy,
} from "aws-cdk-lib";
import { Construct } from "constructs";

export interface EcsServiceProps {
  stage: string;
  cluster: aws_ecs.Cluster;
  containerImage: aws_ecs.AssetImage;
  environment: { [key: string]: string };
  minScalingCapacity: number;
  policies: aws_iam.PolicyStatement[];
  prefix: string;
  securityGroups?: aws_ec2.SecurityGroup[];
}

export class FargateEcsService extends Construct {
  public readonly service: aws_ecs.FargateService;
  constructor(scope: Construct, id: string, props: EcsServiceProps) {
    super(scope, id);

    const {
      containerImage,
      environment,
      minScalingCapacity,
      policies,
      prefix,
      securityGroups,
      stage,
    } = props;
    let { cluster } = props;

    const taskExecutionRole = new aws_iam.Role(
      this,
      `${prefix}-role-${stage}`,
      {
        assumedBy: new aws_iam.ServicePrincipal("ecs-tasks.amazonaws.com"),
        description:
          "ECS task to pull container images and publish container logs to Amazon CloudWatch",
      }
    );

    taskExecutionRole.addManagedPolicy(
      aws_iam.ManagedPolicy.fromAwsManagedPolicyName(
        "service-role/AmazonECSTaskExecutionRolePolicy"
      )
    );

    policies.forEach((policy) => {
      taskExecutionRole.addToPolicy(policy);
    });

    //Fargate Task Definiton
    const taskDefinition = new aws_ecs.FargateTaskDefinition(
      this,
      `${prefix}-task-definition-${stage}`,
      {
        cpu: 256,
        memoryLimitMiB: 512,
        taskRole: taskExecutionRole,
      }
    );

    // Cloudwatch Log Group
    const logGroup = new logs.LogGroup(
      this,
      `${prefix}-log-group-${props.stage}`,
      {
        removalPolicy: RemovalPolicy.DESTROY,
      }
    );

    const container = taskDefinition.addContainer(
      `${prefix}-container-${stage}`,
      {
        containerName: `${prefix}-container-${stage}`,
        environment,
        image: containerImage,
        logging: new aws_ecs.AwsLogDriver({
          logGroup,
          streamPrefix: prefix,
        }),
        healthCheck: {
          command: [
            "CMD-SHELL",
            "curl -f http://localhost:8080/status || exit 1",
          ],
          retries: 5,
          startPeriod: Duration.seconds(5),
        },
      }
    );

    container.addPortMappings({ containerPort: 8080 });

    //EC2 Service
    this.service = new aws_ecs.FargateService(
      this,
      `${prefix}-service-${stage}`,
      {
        serviceName: `${prefix}-service-${stage}`,
        cluster,
        taskDefinition,
        securityGroups,
      }
    );

    const scaling = this.service.autoScaleTaskCount({
      maxCapacity: 30,
      minCapacity: minScalingCapacity,
    });
    scaling.scaleOnCpuUtilization("CpuScaling", {
      scaleInCooldown: Duration.seconds(60),
      scaleOutCooldown: Duration.seconds(60),
      targetUtilizationPercent: 70,
    });
  }
}
