import { useAuth0 } from '@auth0/auth0-react';
import { Button } from "@/components/ui/button";
import { useAuth } from '../providers/AuthTokenProvider';

const Auth0Logout = () => {
    const { logout } = useAuth();

    return (
        <Button
            onClick={() => logout({ returnTo: window.location.origin })}
            className="w-full"
        >
            Log Out
        </Button>
    );
};

export default Auth0Logout; 