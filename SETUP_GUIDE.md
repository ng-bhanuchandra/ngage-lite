# First-Time Setup Guide for Ngage Platform

This guide will help you set up and deploy the Ngage Platform from scratch. Follow each step carefully.

---

## Table of Contents

1. [Required Software](#required-software)
2. [Getting AWS Credentials](#getting-aws-credentials)
3. [Initial Setup](#initial-setup)
4. [Backend Setup](#backend-setup)
5. [Frontend Setup](#frontend-setup)
6. [Deployment](#deployment)
7. [Troubleshooting](#troubleshooting)

---

## Required Software

Install the following software in the order listed:

### 1. Node.js (v20.x)

**What it is:** JavaScript runtime needed to run the application.

**Installation:**

1. Visit: https://nodejs.org/
2. Download the **LTS (Long Term Support)** version (v20.x)
3. Run the installer and follow the prompts
4. **Important:** Check the box that says "Automatically install necessary tools"

**Verify Installation:**

```bash
node --version
# Should show v20.x.x

npm --version
# Should show 10.x.x or higher
```

### 2. Git

**What it is:** Version control system to manage code.

**Installation:**

1. Visit: https://git-scm.com/downloads
2. Download for Windows
3. Run installer with default settings

**Verify Installation:**

```bash
git --version
# Should show git version 2.x.x
```

### 3. AWS CLI (v2)

**What it is:** Command-line tool to interact with AWS services.

**Installation:**

1. Visit: https://aws.amazon.com/cli/
2. Download AWS CLI for Windows (64-bit)
3. Run the MSI installer
4. Follow the installation wizard

**Verify Installation:**

```bash
aws --version
# Should show aws-cli/2.x.x
```

### 4. Docker Desktop

**What it is:** Containerization platform used to build and run the application in isolated environments.

**System Requirements:**

- Windows 10/11 64-bit: Pro, Enterprise, or Education (Build 19041 or higher)
- Hardware virtualization must be enabled in BIOS
- At least 8GB RAM

**Installation:**

1. Visit: https://www.docker.com/products/docker-desktop/
2. Click **Download for Windows**
3. Run the **Docker Desktop Installer.exe** file
4. During installation:
   - Keep "Use WSL 2 instead of Hyper-V" checked (recommended)
   - Keep "Add shortcut to desktop" checked
5. Click **OK** to complete installation
6. **Restart your computer** when prompted (required)

**After Restart:**

1. Docker Desktop will start automatically
2. Accept the Docker Subscription Service Agreement
3. You may be prompted to install WSL 2 Linux kernel update:
   - Click the link provided
   - Download and install the WSL2 Linux kernel update package
   - Restart Docker Desktop

**Verify Installation:**

Open PowerShell and run:

```bash
docker --version
# Should show Docker version 24.x.x or higher

docker-compose --version
# Should show Docker Compose version 2.x.x or higher

# Test Docker is running
docker run hello-world
# Should download and run a test container successfully
```

**Troubleshooting Docker:**

- If Docker Desktop doesn't start, ensure virtualization is enabled in BIOS
- Check Windows features: "Hyper-V" or "WSL 2" must be enabled
- Run PowerShell as Administrator and execute: `wsl --install`

### 5. Visual Studio Code (Recommended)

**What it is:** Code editor for development.

**Installation:**

1. Visit: https://code.visualstudio.com/
2. Download and install
3. Recommended extensions(optional):
   - AWS Toolkit
   - TypeScript and JavaScript Language Features
   - ESLint

---

## Getting AWS Credentials

### Step 1: Access AWS Console

1. Contact your AWS administrator or team lead
2. Request access to the AWS account for this project

### Step 2: Create Access Keys

1. Once logged in, search for "IAM" in the AWS Console search bar
2. Click on "IAM" service
3. In the left sidebar, click "Users"
4. Click on your username
5. Go to "Security credentials" tab
6. Scroll to "Access keys" section
7. Click "Create access key"
8. Select "Command Line Interface (CLI)" as the use case
9. Check the confirmation box and click "Next"
10. (Optional) Add a description tag like "Local Development"
11. Click "Create access key"
12. **IMPORTANT:** Copy both:
    - Access key ID (starts with AKIA...)
    - Secret access key (shown only once)
13. **Store these securely** - you cannot retrieve the secret key again!

### Step 3: Configure AWS CLI Profile

Open PowerShell or Command Prompt and run:

```bash
aws configure --profile ngenux-ivs
```

You'll be prompted to enter:

- **AWS Access Key ID:** Paste the access key from Step 2
- **AWS Secret Access Key:** Paste the secret access key from Step 2
- **Default region name:** Enter `us-east-1` (or the region your team uses)
- **Default output format:** Enter `json`

**Verify Configuration:**

```bash
aws sts get-caller-identity --profile ngenux-ivs
```

This should display your user information without errors.

---

## Initial Setup

### Step 1: Clone the Repository

```bash
# Navigate to your projects folder
cd C:\Users\YourUsername\Projects

# Clone the repository (replace with your actual repo URL)
git clone <repository-url> ngenux-ivs-platform

# Navigate into the project
cd ngenux-ivs-platform
```

### Step 2: Verify Project Structure

Ensure you have these folders:

- `cdk/` (Backend infrastructure and API)
- `web-ui/` (Frontend React application)

---

## Backend Setup

The backend uses AWS CDK (Cloud Development Kit) to manage infrastructure.

### Step 1: Install Backend Dependencies

```bash
# Navigate to the backend folder
cd cdk

# Install all required packages
npm install
```

This will take 3-5 minutes to complete.

### Step 2: Deploy

PS: Before deploying, ensure your docker desktop is up.

```bash
# replace dev with the environment you want to deploy to (dev/qa/staging)
npm run deploy-dev
```

**What this does:**

- Creates all the required stacks, assets(Dynamo db tables, buckets, etc.) in AWS.
- Builds the project and deploys the backend API and infrastructure using AWS CDK

**Expected Output:** (assuming dev environment)

````
ivs-stack-dev-v2.apiBaseUrl = "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"

ivs-stack-dev-v2.containerEnvStr = ACCOUNT_ID="XXXXXXXXXXX" \

ALLOWED_ORIGINS="[\"*\"]" \

REGION="us-east-1" \

CHANNEL_ASSETS_BUCKET_NAME="ivs-channel-v2-assets-dev" \

CHANNELS_TABLE_NAME="ivs-channel-v2-dev" \

SESSIONS_TABLE_NAME="ivs-channel-v2-sessions-dev" \

IVS_CHANNEL_TYPE="BASIC" \

IVS_ADVANCED_CHANNEL_TRANSCODE_PRESET="" \

IVS_CHAT_LOG_GROUP_NAME="IVS-Chat-Loggroup-dev" \

IVS_CHAT_LOGGING_CONFIGURATION_ARN="arn:aws:ivschat:us-east-1:XXXXXXXXXXX:logging-configuration/XXXXXXXXXXXX" \

IVS_RECORDING_CONFIGURATION_ARN="arn:aws:ivs:us-east-1:XXXXXXXXXXX:recording-configuration/XXXXXXXXXXXX" \

SCHEDULED_SESSIONS_TABLE_NAME="ivs-channel-v2-scheduled-sessions-dev" \

PARTICIPANTS_TABLE_NAME="ivs-channel-v2-participants-dev" \

CHANNEL_ASSETS_URL="https://XXXXXXXXXX.cloudfront.net" \

IVS_ENCODER_CONFIGURATION_ARN="arn:aws:ivs:us-east-1:XXXXXXXXXXX:encoder-configuration/XXXXXXXXXXXX" \

IVS_STORAGE_CONFIGURATION_ARN="arn:aws:ivs:us-east-1:XXXXXXXXXXX:storage-configuration/XXXXXXXXXXXX" \

STREAM_TABLE_NAME="ivs-streams-v2-metric-dev" \

PAGINATION_TOKEN_KEY="XXXXXXXXXXXXXXXXXXXXXXXX" \

PAGINATION_TOKEN_IV="XXXXXXXXXXXXXXXXXXXXXXXX" \

STAGE_TABLE_NAME="ivs-stages-v2-table-dev" \

CHATBOT_CONVERSATIONS_TABLE_NAME="ivs-chat-v2-conversation-dev" \

RECORDINGS_STORAGE_BUCKET="ivs-channel-v2-assets-dev" \

NLB_DNS_NAME="ivs-st-ivsso-XXXXXXXXXXXXX-XXXXXXXXXXXXXX.elb.us-east-1.amazonaws.com" \

ALLOWED_ORIGINS_EXPANDED="*" \

CORS_ENABLED="true" \

SERVICE_NAME="all"

---

## Frontend Setup

The frontend is a React application built with Vite.

### Step 1: Install Frontend Dependencies

```bash
# Navigate to the frontend folder (from root)
cd ../web-ui

# Install all required packages
npm install
````

This will take around 10 minutes to complete.

### Step 2: Frontend Deployment

## Pre-requisite:

--Get the ivs-stack-dev-v2.apiBaseUrl value from backend deployment.
--Create a .env file in web-ui folder and add the the following variables to it:
VITE_API_BASE_URL= ivs-stack-dev-v2.apiBaseUrl
VITE_CHAT_REGION= us-east-1(or the region you used for deployment)

## Deployment

There are different environments you can deploy to:

### Available Environments

- **dev** - Development environment (for testing)
- **qa** - Quality Assurance environment (for testing before production)
- **staging** - Staging environment (pre-production)

### Deployment Process

```bash
# Navigate to the cdk folder
cd cdk
npm run fe-build-deploy-dev
```

**What happens:**

- Builds the React application
- Deploys to S3 and CloudFront
- Takes 5-10 minutes

## Post-Deployment

### Getting Your Application URLs

After successful deployment, the terminal will display:

- **API Endpoint URL** - Your backend API URL
- **CloudFront Distribution URL** - Your frontend application URL // TO DO

**Example Output:**

```
✅  ivs-frontend-stack-dev-v2

Outputs:
ivs-frontend-stack-dev-v2.CloudFrontURL = https://d1234567890.cloudfront.net
ivs-stack-dev-v2.ApiEndpoint = https://abcdefg.execute-api.us-east-1.amazonaws.com/
```

Copy these URLs - you'll need them to access your application.

### Accessing the Application

1. Open your browser
2. Navigate to the CloudFront URL
3. The application should load

---

## Local Development

### Running Frontend Locally

```bash
# Navigate to frontend
cd web-ui

# Start development server
npm start
```

**Access the app at:** http://localhost:3000

**What happens:**

- Vite dev server starts with hot-reload
- Changes to code automatically refresh the browser
- Useful for frontend development without deploying

---

## Troubleshooting

### Issue: "AWS credentials not found"

**Solution:**

1. Verify AWS credentials are configured:
   ```bash
   aws configure list --profile ngenux-ivs
   ```
2. Re-run the AWS CLI configuration if needed

### Issue: "Node version incompatible"

**Solution:**

1. Check Node version: `node --version`
2. Must be v20.x
3. Uninstall old version and install v20.x from nodejs.org

### Issue: "npm install fails with permission errors"

**Solution (Windows):**

1. Run PowerShell as Administrator
2. Navigate to project folder
3. Run `npm install` again

### Issue: "CDK bootstrap fails"

**Solution:**

1. Verify AWS credentials have sufficient permissions
2. Contact AWS administrator to grant CDK permissions
3. Ensure you're using the correct AWS profile

### Issue: "Deployment fails with CloudFormation errors"

**Solution:**

1. Read the error message carefully
2. Common causes:
   - Resource limits reached (contact AWS admin)
   - Invalid resource names
   - Missing permissions
3. Check AWS CloudFormation console for detailed error logs

### Issue: "Frontend build fails - out of memory"

**Solution:**

```bash
# Windows - already configured in package.json
npm run windows-build

# If still fails, increase memory:
set NODE_OPTIONS=--max-old-space-size=8192 && npm run build
```

### Issue: "Port 3000 already in use"

**Solution:**

1. Stop other Vite/development servers
2. Or change port in `vite.config.ts`

---

## Important Notes

### Security Best Practices

1. **Never commit AWS credentials** to Git
2. **Never share your secret access key** - treat it like a password
3. **Use IAM roles** instead of access keys when possible
4. **Rotate access keys** every 90 days

### Cost Management

1. Development/QA environments can incur AWS costs
2. Stop or delete resources when not in use
3. Monitor AWS billing dashboard regularly

### Getting Help

1. Check the error logs carefully
2. Search for the error message online
3. Ask your team lead or senior developer
4. Check AWS CloudWatch logs for backend issues
5. Check browser console for frontend issues

---

## Quick Reference Commands

### Backend Commands

```bash
cd cdk
npm install              # Install dependencies
npm run build            # Build TypeScript
npm run deploy-dev       # Deploy to dev
npm run deploy-qa        # Deploy to QA
npm run deploy-staging   # Deploy to staging
```

### Frontend Commands

```bash
cd web-ui
npm install                    # Install dependencies
npm start                      # Start local dev server
npm run windows-build          # Build for production (Windows)
```

## Summary Checklist

Before your first deployment, ensure:

- [ ] Node.js v20.x installed and verified
- [ ] Git installed
- [ ] AWS CLI v2 installed
- [ ] AWS credentials configured with profile `ngenux-ivs`
- [ ] Repository cloned
- [ ] Backend dependencies installed (`cd cdk && npm install`)
- [ ] Frontend dependencies installed (`cd web-ui && npm install`)
- [ ] CDK bootstrapped (`npm run cdk-bootstrap`)
- [ ] You know which environment to deploy to (dev/qa/staging)

Once everything is checked, you're ready to deploy!

---

## Next Steps

After successful deployment:

1. Access your application using the CloudFront URL
2. Test basic functionality
3. Monitor AWS CloudWatch for any errors
4. Set up continuous integration if needed
5. Document any environment-specific configuration

Good luck with your deployment!
