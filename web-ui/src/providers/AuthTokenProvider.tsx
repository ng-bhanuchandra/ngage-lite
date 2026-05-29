import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import useNavigate from 'react-router-dom';
interface SubscriptionType {
    level: string;
    status: string;
    features: string[];
    expiresAt?: string;
}

interface AuthContextType {
    authToken: string | null;
    setAuthToken: (token: string | null) => void;
    userRole: string[];
    loading: boolean;
    isTokenValid: boolean;
    refreshToken: () => Promise<void>;
    hasRole: (role: string) => boolean;
    isAdmin: boolean;
    isTeacher: boolean;
    isModerator: boolean;
    logout: () => void;
    user: any;
    token: string | null;
    isAuthenticated: boolean;
    userSubscription: SubscriptionType | null;
    refreshSubscription: () => void;
    hasSubscriptionFeature: (feature: string) => boolean;
}

// Create context
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Time buffer in seconds before token expiry to trigger refresh (90 minutes)
const TOKEN_REFRESH_BUFFER = 5400;

// Minimum interval between refresh schedules to prevent excessive calls (5 minutes)
const MIN_RESCHEDULE_INTERVAL = 5 * 60 * 1000;

// Minimum interval between token fetches (5 seconds)
const MIN_FETCH_INTERVAL = 5 * 60 * 1000;

// The namespace you defined in Auth0 for custom claims
const AUTH0_NAMESPACE = import.meta.env.VITE_AUTH0_AUDIENCE || 'https://example.com/';

/**
 * Provider component that makes auth token and user role available throughout the app
 */
export const AuthTokenProvider = ({ children }: { children: React.ReactNode }) => {
    const { getAccessTokenSilently, isAuthenticated, user, logout } = useAuth0();
    const [authToken, setAuthToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = useState<string[]>([]);
    const [updatedUser, setUpdatedUser] = useState<any>(null);
    const [userSubscription, setUserSubscription] = useState<SubscriptionType | null>(null);

    // Use refs to store state that we don't want to trigger re-renders
    const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
    const lastScheduledRefreshRef = useRef(0);
    const isRefreshingTokenRef = useRef(false);
    const lastFetchTimeRef = useRef(0);

    // Store the fetchToken function reference in a ref to avoid dependency issues
    const fetchTokenRef = useRef(null);

    // Extract roles from Auth0 user object
    const extractRolesFromUser = useCallback((userData: any) => {
        if (!userData) return [];

        // Try to find roles in different possible locations
        let roles = [];

        // Check for roles in the namespace
        if (userData[`${AUTH0_NAMESPACE}roles`]) {
            roles = userData[`${AUTH0_NAMESPACE}roles`];
        }
        // Check for standard roles property
        else if (userData.roles) {
            roles = userData.roles;
        }
        // Check in user_metadata
        else if (userData.user_metadata && userData.user_metadata.roles) {
            roles = userData.user_metadata.roles;
        }
        // Check in app_metadata
        else if (userData.app_metadata && userData.app_metadata.roles) {
            roles = userData.app_metadata.roles;
        }

        // Ensure roles is an array
        if (!Array.isArray(roles)) {
            roles = typeof roles === 'string' ? [roles] : [];
        }

        return roles;
    }, []);

    // Schedule token refresh before it expires
    const scheduleTokenRefresh = useCallback((currentToken: string, expirationTime: number) => {
        // Prevent excessive rescheduling - if we've scheduled recently, don't do it again
        const now = Date.now();
        if (now - lastScheduledRefreshRef.current < MIN_RESCHEDULE_INTERVAL) {
            console.log("Skipping token refresh schedule - scheduled too recently");
            return;
        }

        // Clear any existing timer
        if (refreshTimerRef.current) {
            clearTimeout(refreshTimerRef.current);
            refreshTimerRef.current = null;
        }

        if (!expirationTime) {
            console.log("No expiration time provided, skipping refresh schedule");
            return;
        }

        // Calculate time until refresh (expiration minus buffer)
        const timeUntilRefresh = Math.max(0, expirationTime - now - (TOKEN_REFRESH_BUFFER * 1000));

        console.log(`Token will refresh in ${Math.floor(timeUntilRefresh / 1000)} seconds`);

        // Set timer to refresh token
        refreshTimerRef.current = setTimeout(() => {
            console.log('Time to refresh token...');

            // Use the function stored in the ref to avoid closure issues
            if (!isRefreshingTokenRef.current && fetchTokenRef.current) {
                isRefreshingTokenRef.current = true;
                fetchTokenRef.current().finally(() => {
                    isRefreshingTokenRef.current = false;
                });
            }
        }, timeUntilRefresh);

        // Update the last scheduled refresh time
        lastScheduledRefreshRef.current = now;
    }, []); // No dependencies - all state accessed via refs

    // Create a stable fetchToken function that doesn't depend on scheduleTokenRefresh
    // and store it in a ref to break circular dependencies
    // useEffect(() => {
    //     fetchTokenRef.current = async () => {
    //         // Throttle fetch calls - don't fetch too frequently
    //         const now = Date.now();
    //         if (now - lastFetchTimeRef.current < MIN_FETCH_INTERVAL) {
    //             console.log("Skipping token fetch - fetched too recently");
    //             return;
    //         }

    //         // Don't fetch if already in progress
    //         if (isRefreshingTokenRef.current) {
    //             console.log("Token refresh already in progress, skipping");
    //             return;
    //         }

    //         // Don't fetch if not authenticated
    //         if (!isAuthenticated) {
    //             setAuthToken(null);
    //             //localStorage.removeItem('authToken');
    //             setUserRole([]);
    //             setLoading(false);
    //             return;
    //         }

    //         try {
    //             isRefreshingTokenRef.current = true;
    //             lastFetchTimeRef.current = now;
    //             setLoading(true);

    //             let accessToken;
    //             try {
    //                 // First try using cache (works on Firefox mobile where iframe-based
    //                 // silent auth is blocked by Enhanced Tracking Protection)
    //                 accessToken = await getAccessTokenSilently();
    //             } catch (cacheError) {
    //                 console.warn("Cached token fetch failed, trying forced refresh:", cacheError);
    //                 // Fallback: force a fresh token (may use refresh token if useRefreshTokens is enabled)
    //                 accessToken = await getAccessTokenSilently({
    //                     cacheMode: 'off'
    //                 });
    //             }

    //             // Get user roles from Auth0 user object
    //             const roles = extractRolesFromUser(user);

    //             // Store token
    //             setAuthToken(accessToken);
    //             localStorage.setItem('authToken', accessToken);

    //             // Store roles
    //             setUserRole(roles);

    //             // Schedule token refresh - use a conservative estimate for token expiration (24 hours)
    //             const estimatedExpiration = Date.now() + (24 * 60 * 60 * 1000);
    //             scheduleTokenRefresh(accessToken, estimatedExpiration);
    //         } catch (error) {
    //             console.error("Error getting access token:", error);
    //             localStorage.removeItem('authToken');
    //             setAuthToken(null);
    //             setUserRole([]);
    //         } finally {
    //             setLoading(false);
    //             isRefreshingTokenRef.current = false;
    //         }
    //     };
    // }, [isAuthenticated, getAccessTokenSilently, user, extractRolesFromUser, scheduleTokenRefresh]);

    // Handle logout and token cleanup
    const handleLogout = useCallback(() => {
        // Clear the token and role
        setAuthToken(null);
        localStorage.removeItem('authToken');
        setUserRole(undefined);
        window.location.href = '/login'; // Redirect to login page after logout
    }, [logout]);

    // Initial token fetch and setting up refresh cycle
    useEffect(() => {
        // Only fetch token if we have a fetch function and it's not already fetching
        if (fetchTokenRef.current && !isRefreshingTokenRef.current) {
            fetchTokenRef.current();
        }

        // Cleanup function
        return () => {
            if (refreshTimerRef.current) {
                clearTimeout(refreshTimerRef.current);
            }
        };
    }, [isAuthenticated]); // Only re-run when authentication state changes

    // Update roles when user object changes, but don't constantly refetch the token
    useEffect(() => {
        if (isAuthenticated && user) {
            const roles = extractRolesFromUser(user);
            setUserRole(roles);
            const tempUser = user
            tempUser.name = user.nickname.replace(/[^\w\s]/gi, ''); // Remove special characters from name
            setUpdatedUser(tempUser);
        }
    }, [user, isAuthenticated, extractRolesFromUser]);

    // Check token validity - simplified version that just checks if we have a token
    // and if the user is authenticated (Auth0 handles actual token validation)
    const isTokenValid = useCallback(() => {
        return !!authToken && isAuthenticated;
    }, [authToken, isAuthenticated]);

    // Force refresh token with throttling
    const refreshToken = useCallback(() => {
        // Only start a refresh if one is not already in progress and we have a function to fetch
        if (!isRefreshingTokenRef.current && fetchTokenRef.current) {
            return fetchTokenRef.current();
        }
        return Promise.resolve();
    }, []); // No dependencies - use refs for current state

    // Check if user has a specific role
    const hasRole = useCallback((roleToCheck: string) => {
        if (!userRole || !Array.isArray(userRole)) return false;
        return userRole.includes(roleToCheck);
    }, [userRole]);

    // Derived properties for convenience
    const isAdmin = hasRole('admin');
    const isTeacher = hasRole('teacher');
    const isModerator = hasRole('moderator') || isAdmin;

    // Function to check user subscription status
    const checkSubscriptionStatus = useCallback(async () => {
        try {
            // This is a placeholder - replace with your actual API call
            // For development, we're mocking a subscription response

            // Mocked response for development
            setUserSubscription({
                level: 'basic',
                status: 'active',
                features: ['recording_30min']
            });

            /* Uncomment for real API implementation
            const response = await fetch('/api/check-subscription', {
              headers: {
                Authorization: `Bearer ${authToken}`
              }
            });
            
            if (response.ok) {
              const data = await response.json();
              setUserSubscription(data.subscription);
            } else {
              setUserSubscription(null);
            }
            */
        } catch (error) {
            console.error("Error checking subscription:", error);
            setUserSubscription(null);
        }
    }, [/* authToken */]); // Commented dependency to avoid unnecessary re-renders

    // Check subscription when user changes
    useEffect(() => {
        if (updatedUser && authToken) {
            checkSubscriptionStatus();
        } else {
            setUserSubscription(null);
        }
    }, [updatedUser, authToken, checkSubscriptionStatus]);

    // Helper function to check if user has a specific subscription feature
    const hasSubscriptionFeature = useCallback((feature: string): boolean => {
        if (!userSubscription) return false;
        return userSubscription.features?.includes(feature) || userSubscription.level === 'premium';
    }, [userSubscription]);

    // Add refreshSubscription method to manually refresh subscription status
    const refreshSubscription = useCallback(() => {
        if (updatedUser && authToken) {
            checkSubscriptionStatus();
        }
    }, [updatedUser, authToken, checkSubscriptionStatus]);

    return (
        <AuthContext.Provider
            value={{
                authToken,
                userRole,
                user: updatedUser,
                loading,
                isAuthenticated,
                setAuthToken,
                isTokenValid: isTokenValid(),
                refreshToken,
                hasRole,
                isAdmin,
                isTeacher,
                isModerator,
                logout: handleLogout,
                token: authToken,
                userSubscription,
                refreshSubscription,
                hasSubscriptionFeature,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const authToken = JSON.parse(localStorage.getItem('authToken'));
    if(!authToken) return { isAuthenticated : false}; 
    const user = !!authToken ? JSON.parse(atob(authToken.split('.')[1])) : null; // Decode token to get user info
    return {
        isAuthenticated: !!authToken,
        authToken,
        user:{...user, name: user?.username},
        isTeacher: JSON.parse(localStorage.getItem('role')).toLowerCase() === 'teacher',
        loading: false
    }
};