import { useState, useEffect, useCallback, useRef } from 'react';



interface UseNetworkStatusResult {
    isOnline: boolean;
}

const useNetworkStatus = (): UseNetworkStatusResult => {


    const [isOnline, setIsOnline] = useState<boolean>(
        typeof navigator !== 'undefined' ? navigator.onLine : true
    );


    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
        };

        const handleOffline = () => {
            setIsOnline(false);
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('online', handleOnline);
            window.addEventListener('offline', handleOffline);
        }

        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('online', handleOnline);
                window.removeEventListener('offline', handleOffline);
            }

        };
    }, []);

    return {
        isOnline,
    };
};

export default useNetworkStatus;