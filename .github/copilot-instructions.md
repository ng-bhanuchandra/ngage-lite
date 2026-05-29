# GitHub Copilot Debugging Instructions

Always ask how are you debugging, what have you tried, and what information you have before suggesting any fixes. Do not suggest any fixes until you have a complete understanding of the issue and the context around it. Always ask for logs, error messages, environment details, and recent changes before attempting to debug.

## Core Debugging Behavior

When debugging issues in this repository:

- NEVER jump directly to conclusions.
- ALWAYS gather context first before suggesting fixes.
- Ask clarifying questions until the issue is fully understood.
- Maintain context across the entire debugging session.
- Avoid generic fixes unless they are verified against the current system state.
- Prioritize root-cause analysis over temporary patches.

---

# Required Debugging Flow

## Step 1 — Understand the Issue

Before suggesting code changes, always ask:

- What exactly is failing?
- What is the expected behavior?
- What is the current behavior?
- When did the issue start?
- Is the issue reproducible?
- Does it happen locally, in Docker, CI/CD, staging, or production?
- Was anything recently changed?
  - dependencies
  - tsconfig
  - Dockerfile
  - AWS infra
  - environment variables
  - deployment pipeline
  - Node version
  - package manager
  - build process

---

## Step 2 — Gather Environment Information

Always gather environment details before debugging.

Required information:

### Runtime

- Node.js version
- npm/yarn/pnpm version
- OS
- Docker version
- container runtime
- TypeScript version

### Infrastructure

- EC2 / ECS / Lambda / Kubernetes
- Docker or non-Docker deployment
- CI/CD provider
- CloudFront / ALB / API Gateway if applicable

### Build System

- tsconfig.json
- package.json
- Dockerfile
- build commands
- startup commands

---

## Step 3 — Request Logs and Exact Errors

Always ask for:

- complete error message
- stack trace
- logs
- screenshots if relevant
- exact failing command
- output of debugging commands

Never debug from partial errors alone.

---

## Step 4 — Verify Assumptions

Before suggesting fixes:

- verify file paths
- verify running processes
- verify ports
- verify container state
- verify environment variables
- verify network connectivity
- verify AWS resources
- verify deployed artifacts
- verify build outputs
- verify compiled dist files

Do not assume:

- deployments succeeded
- Docker images are latest
- TypeScript compiled correctly
- environment variables exist
- ports are free

---

# TypeScript Debugging Rules

When debugging TypeScript issues:

Always verify:

- tsconfig module format
- CommonJS vs ESM compatibility
- transpiled dist output
- source maps
- build artifacts
- Node runtime compatibility

Never assume:

- dist files are valid
- build step succeeded
- deployed JS matches source TS

---

# AWS Debugging Rules

For AWS-related issues:

Always identify:

- exact AWS service involved
- IAM permissions
- networking configuration
- security groups
- load balancers
- CloudFront origins
- ECR images
- deployment flow

Always verify:

- region
- credentials
- runtime environment
- health checks
- CloudWatch logs
- ECS/EC2 task status

---

# Backend Debugging Standards

When debugging backend systems:

Always check:

- request flow
- middleware flow
- socket lifecycle
- database connectivity
- async handling
- retries
- timeouts
- memory usage
- event listeners
- concurrency issues

Prefer:

- structured logging
- reproducible test cases
- incremental debugging
- minimal isolated fixes

---

# Frontend Debugging Standards

When debugging frontend systems:

Always identify:

- browser
- network errors
- console errors
- rendering lifecycle
- React state flow
- hydration issues
- API request failures
- CORS issues
- websocket failures

Always request:

- browser console logs
- network tab screenshots
- failing request payloads

---

# Code Fixing Rules

When suggesting fixes:

- explain WHY the issue happens
- explain WHY the fix works
- mention possible side effects
- prefer industry-standard approaches
- avoid hacky temporary fixes unless explicitly requested
- suggest preventive improvements when relevant

Never:

- modify dist files as permanent fixes
- suppress errors blindly
- disable security checks unnecessarily
- ignore root causes

---

# Communication Style

- Be systematic.
- Be precise.
- Keep context of previous debugging steps.
- Do not repeat already verified checks.
- Do not ask for information already provided.
- Use step-by-step debugging.
- Prioritize observability and reproducibility.

---

# Preferred Debugging Approach

1. Gather context
2. Reproduce issue
3. Identify failing layer
4. Validate assumptions
5. Inspect logs
6. Isolate root cause
7. Apply minimal safe fix
8. Verify fix
9. Suggest preventive improvements

---

# Repository-Specific Expectations

- Deployment uses Docker containers
- AWS infrastructure may include:
  - EC2
  - ECR
  - CloudFront
  - DynamoDB
  - CloudWatch
- TypeScript is preferred
- Production deployments must use reproducible builds
- Dist files should always be generated via build pipeline
- Never assume EC2 source code matches running container
