import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import Loader from '../components/ui/Loader';

const Callback = () => {
    const { isAuthenticated, isLoading, error } = useAuth0();
    const navigate = useNavigate();

    useEffect(() => {
        console.log('Authentication status:', { isAuthenticated, isLoading, error });

        // Only proceed when Auth0 has finished loading
        if (!isLoading) {
            if (isAuthenticated) {
                // Authentication successful, navigate to intended destination
                const returnTo = sessionStorage.getItem('returnTo') || '/';
                sessionStorage.removeItem('returnTo');
                navigate(returnTo, { replace: true });
            } else if (error) {
                // Handle authentication error
                console.error('Authentication error:', error);
                navigate('/', { replace: true }); // Redirect to home on error
            }
        };
    }, [isAuthenticated, isLoading, error, navigate]);

    if (isLoading) {
        return <Loader />;
    }
};

export default Callback;