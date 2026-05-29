# IVS-App

This repository consists of two main components: the **CDK** for AWS cloud stack deployment and the **web-ui** for the frontend React application. Each part plays a crucial role in the overall project architecture, with the **CDK** managing cloud infrastructure and the **web-ui** providing the user interface.

## CDK for AWS Cloud Stack Deployment

The **CDK** component is responsible for defining and deploying the cloud infrastructure necessary to support the **web-ui** application on AWS. It allows for infrastructure as code, enabling automatic and reproducible deployments.

### Getting Started with CDK

To work with the **CDK** project, ensure you have **AWS CLI** installed and configured. For more details on setting up and deploying the **CDK stack**, please refer to the specific **README** within the **CDK** folder.

## web-ui: Frontend React Application

The **web-ui** folder contains a React application initialized with **Create React App** and customized with additional features such as **Tailwind CSS** for styling and the **Shadcn UI** component library. For more details on setting up frontend app, please refer to the specific **README** within the **web-ui** folder.

<!--To Deploy -->
# Steps to Deploy from local

npm i -g cdk

set up aws cli on local [AWS CLI](#https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)

add aws profile named [ngenux-ivs]

# For Backend

cd cdk

npm run deploy-dev

# For Frontend
cd cdk

npm run fe-build-deploy-dev
# Steps to run Front-end on local
cd web-ui

add .env (Get local .env values from peer developers or use apiBaseUrl from backend deployment to replace in env.example)

npm i

npm run start
