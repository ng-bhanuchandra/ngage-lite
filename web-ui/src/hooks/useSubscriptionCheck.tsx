import React, { useCallback, useContext } from 'react';
import { useAuth } from '../providers/AuthTokenProvider';
import { DialogContext } from '../providers/ModalContext';
// Make sure the path matches where the SubscriptionModal component is located
import SubscriptionModal from '../components/Subscription/SubscriptionModal';

export const PREMIUM_FEATURES = {
    WHITEBOARD: 'premium_whiteboard',
    RECORDING: 'extended_recording',
    ADVANCED_ANALYTICS: 'advanced_analytics',
    BREAKOUT_ROOMS: 'breakout_rooms',
    VIRTUAL_BACKGROUNDS: 'virtual_backgrounds',
    // Add more premium features as needed
};

const useSubscriptionCheck = () => {
    const { hasSubscriptionFeature } = useAuth();
    const { openDialog } = useContext(DialogContext);

    const checkAccess = useCallback((featureKey: string): boolean => {
        return hasSubscriptionFeature(featureKey);
    }, [hasSubscriptionFeature]);

    const promptSubscription = useCallback((featureName: string) => {
        openDialog({
            header: "Premium Subscription Required",
            description: "Upgrade your account to access premium features",
            content: <SubscriptionModal featureName={featureName} />

        });
    }, [openDialog]);

    return {
        checkAccess,
        promptSubscription,
        PREMIUM_FEATURES
    };
};

export default useSubscriptionCheck;
