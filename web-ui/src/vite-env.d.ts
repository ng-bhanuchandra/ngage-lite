/// <reference types="vite/client" />

interface ImportMeta {
    readonly env: {
        readonly VITE_AUTH0_DOMAIN: string;
        readonly VITE_AUTH0_CLIENT_ID: string;
        readonly VITE_AUTH0_AUDIENCE: string;
        readonly VITE_AUTH0_CALLBACK_URL: string;
        readonly VITE_AUTH0_NAMESPACE: string;
        readonly VITE_API_BASE_URL: string;
        readonly VITE_WEBSOCKET_URL: string;
        readonly VITE_CHAT_REGION: string;
        readonly VITE_AI_CHATBOT: string;
        readonly VITE_APP_STAGE: string;
        readonly VITE_REDIRECT_URL?: string;
        readonly VITE_S3_BUCKET_NAME: string;
        // Add any other environment variables you use
        [key: string]: string | undefined;
    };
}