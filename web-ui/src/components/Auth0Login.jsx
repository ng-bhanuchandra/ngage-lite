import { useAuth0 } from '@auth0/auth0-react';
import { Button } from "@/components/ui/button";

const Auth0Login = () => {
    const { loginWithRedirect } = useAuth0();

    return (
        <Button
            onClick={() => loginWithRedirect()}
            className="w-full"
        >
            Log In
        </Button>
    );
};

export default Auth0Login; 