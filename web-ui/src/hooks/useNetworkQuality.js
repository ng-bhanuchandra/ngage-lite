import { useCallback, useMemo } from 'react';
import { useNetworkState } from "@uidotdev/usehooks";
import { NetworkQuality, ConnectionType } from '../utils/constants';

/**
 * Custom hook for network quality assessment and monitoring
 * @returns {Object} Network state, quality assessment, and utility functions
 */
export const useNetworkQuality = () => {
  const network = useNetworkState();

  // Robust network quality assessment function
  const assessNetworkQuality = useCallback((effectiveType, downlink) => {

    // Handle missing values
    if (!effectiveType && (downlink === undefined || downlink === null)) {
      return NetworkQuality.UNKNOWN;
    }

    // Use effectiveType as primary indicator when available
    if (effectiveType) {
      switch (effectiveType) {
        case ConnectionType.SLOW_2G:
          return NetworkQuality.VERY_POOR;
        case ConnectionType.TWO_G:
          return NetworkQuality.POOR;
        case ConnectionType.THREE_G:
          return NetworkQuality.FAIR;
        case ConnectionType.FOUR_G:
          // For 4g, use downlink to differentiate between good and excellent
          if (downlink !== undefined && downlink >= 10) {
            const quality = downlink >= 25 ? NetworkQuality.EXCELLENT : NetworkQuality.GOOD;
            return quality;
          }
          return NetworkQuality.GOOD; // Default for 4g without downlink info
        case ConnectionType.FIVE_G:
          // 5G typically has excellent performance
          return NetworkQuality.EXCELLENT;
        default:
          break;
      }
    }

    // Fallback to downlink-only assessment
    if (downlink !== undefined && downlink !== null) {
      if (downlink < 0.5) {
        return NetworkQuality.VERY_POOR;
      }
      if (downlink < 1.5) {
        return NetworkQuality.POOR;
      }
      if (downlink < 3) {
        return NetworkQuality.FAIR;
      }
      if (downlink < 10) {
        return NetworkQuality.GOOD;
      }
      const quality = downlink >= 25 ? NetworkQuality.EXCELLENT : NetworkQuality.GOOD;
      return quality;
    }

    return NetworkQuality.UNKNOWN;
  }, []);

  // Current network quality based on real-time network data
  const networkQuality = useMemo(() => {
    return assessNetworkQuality(network.effectiveType, network.downlink);
  }, [network.effectiveType, network.downlink, assessNetworkQuality]);

  // Check if network quality has changed significantly
  const hasSignificantChange = useCallback((previousState) => {
    if (!previousState) return true;

    return (
      // Network status change (offline to online)
      (network.online && !previousState.online) ||
      // Network type change
      (network.online && previousState.online && network.effectiveType !== previousState.effectiveType) ||
      // Significant downlink change (more than 0.5 Mbps difference)
      (network.online && previousState.online &&
        network.downlink !== undefined && previousState.downlink !== undefined &&
        Math.abs(network.downlink - previousState.downlink) > 0.5)
    );
  }, [network]);

  // Check if should use audio-only mode
  const shouldUseAudioOnly = useMemo(() => {
    return networkQuality === NetworkQuality.VERY_POOR;
  }, [networkQuality]);

  // Get network quality level as number for comparisons
  const getQualityLevel = useCallback(() => {
    const levels = {
      [NetworkQuality.UNKNOWN]: 0,
      [NetworkQuality.VERY_POOR]: 1,
      [NetworkQuality.POOR]: 2,
      [NetworkQuality.FAIR]: 3,
      [NetworkQuality.GOOD]: 4,
      [NetworkQuality.EXCELLENT]: 5
    };
    return levels[networkQuality] || 0;
  }, [networkQuality]);

  return {
    // Network state from useNetworkState
    network,

    // Computed values
    networkQuality,
    shouldUseAudioOnly,

    // Utility functions
    assessNetworkQuality,
    hasSignificantChange,
    getQualityLevel,

    // Network quality constants
    QUALITY_LEVELS: NetworkQuality
  };
};

export default useNetworkQuality;
