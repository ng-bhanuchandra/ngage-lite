import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { useEffect, useState } from 'react';
import Loader from '../components/ui/Loader';

const Auth0ProviderWithNavigate = ({ children }) => {
    const domain = import.meta.env.VITE_AUTH0_DOMAIN;
    const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
    const audience = import.meta.env.VITE_AUTH0_AUDIENCE;
    const redirectUri = import.meta.env.VITE_AUTH0_CALLBACK_URL;

    const onRedirectCallback = (appState) => {
        // Only redirect if returnTo is available to avoid unnecessary redirects
        if (appState?.returnTo) {
            window.location.href = appState.returnTo;
        }
    };

    if (!(domain && clientId && redirectUri)) {
        return null;
    }

    return (
        <Auth0Provider
            domain={domain}
            clientId={clientId}
            authorizationParams={{
                audience: audience,
                redirect_uri: redirectUri,
            }}
            onRedirectCallback={onRedirectCallback}
            cacheLocation="localstorage"
            useRefreshTokens={true}
            useRefreshTokensFallback={true}
        >
            <RequireAuth>{children}</RequireAuth>
        </Auth0Provider>
    );
};

const RequireAuth = ({ children }) => {
    const { isAuthenticated, loginWithRedirect, isLoading } = useAuth0();
    const [isRedirecting, setIsRedirecting] = useState(false);

    useEffect(() => {
        // Only redirect if:
        // 1. Not loading (we know auth state)
        // 2. Not authenticated
        // 3. Not already redirecting (prevents multiple redirects)
        if (!isLoading && !isAuthenticated && !isRedirecting) {
            setIsRedirecting(true);
            // Store the current path for later use
            sessionStorage.setItem('returnTo', window.location.pathname);
            loginWithRedirect({
                appState: {
                    returnTo: window.location.pathname,
                },
            });
        }
    }, [isLoading, isAuthenticated, loginWithRedirect, isRedirecting]);

    if (isLoading || isRedirecting) {
        return <Loader size='xl' />;
    }

    return isAuthenticated ? children : null;
};

export default Auth0ProviderWithNavigate;