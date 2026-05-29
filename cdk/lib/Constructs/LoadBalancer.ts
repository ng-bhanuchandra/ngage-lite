import {
  aws_ec2 as ec2,
  aws_elasticloadbalancingv2 as elbv2,
  aws_certificatemanager as acm,
} from "aws-cdk-lib";
import { Construct } from "constructs";

interface LoadBalancerProps {
  prefix: string;
  vpc: ec2.Vpc;
  stage: string;
  certificateArn?: string; // Optional certificate ARN
}

export default class LoadBalancer extends Construct {
  public readonly loadBalancer: elbv2.ApplicationLoadBalancer;
  public readonly listener: elbv2.ApplicationListener;
  constructor(scope: Construct, id: string, props: LoadBalancerProps) {
    super(scope, id);

    const { prefix, vpc, stage } = props; // Default to true

    const loadBalancer = new elbv2.ApplicationLoadBalancer(
      this,
      `${prefix}-ALB-${stage}`,
      { internetFacing: true, vpc }
    );
    this.loadBalancer = loadBalancer;

    // Create the HTTP listener for main application traffic
    const listener = loadBalancer.addListener(`${prefix}-Listener-${stage}`, {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
    });
    this.listener = listener;
  }
}
