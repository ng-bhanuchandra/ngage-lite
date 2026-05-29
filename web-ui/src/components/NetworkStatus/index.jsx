import React from "react";
import PropTypes from "prop-types";
import { useNetworkQuality } from "../../hooks/useNetworkQuality";
import { NetworkQuality } from "../../utils/constants";

const NetworkStatus = ({ className, showLabel, showDetails, size }) => {
  const { networkQuality, network, shouldUseAudioOnly } = useNetworkQuality();

  const getNetworkColor = () => {
    switch (networkQuality) {
      case NetworkQuality.EXCELLENT:
      case NetworkQuality.GOOD:
        return "text-green-400";
      case NetworkQuality.FAIR:
        return "text-yellow-400";
      case NetworkQuality.POOR:
        return "text-orange-400";
      case NetworkQuality.VERY_POOR:
        return "text-red-400";
      case NetworkQuality.UNKNOWN:
      default:
        return "text-gray-400";
    }
  };

  const getNetworkLabel = () => {
    switch (networkQuality) {
      case NetworkQuality.EXCELLENT:
        return "Excellent";
      case NetworkQuality.GOOD:
        return "Good";
      case NetworkQuality.FAIR:
        return "Fair";
      case NetworkQuality.POOR:
        return "Poor";
      case NetworkQuality.VERY_POOR:
        return "Very Poor";
      case NetworkQuality.UNKNOWN:
      default:
        return "Unknown";
    }
  };

  const getBarCount = () => {
    switch (networkQuality) {
      case NetworkQuality.EXCELLENT:
        return 4;
      case NetworkQuality.GOOD:
        return 3;
      case NetworkQuality.FAIR:
        return 2;
      case NetworkQuality.POOR:
        return 1;
      default:
        return 0;
    }
  };

  const getBars = () => {
    const bars = [];
    const barCount = getBarCount();

    for (let i = 0; i < 4; i++) {
      bars.push(
        <div
          key={i}
          className={`w-1 rounded-sm ${
            i < barCount ? getNetworkColor() : "text-gray-600"
          } bg-current`}
          style={{ height: `${(i + 1) * 3}px` }}
        />
      );
    }
    return bars;
  };

  if (!network.online) {
    return (
      <div className={`flex items-center gap-2 text-red-400 ${className}`}>
        <div className="flex items-end gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-1 rounded-sm text-red-400 bg-current"
              style={{ height: `${(i + 1) * 3}px` }}
            />
          ))}
        </div>
        {showLabel && <span className="text-sm font-medium">Offline</span>}
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-2 ${className}`}
      title={`Network Quality: ${getNetworkLabel()}`}
    >
      {/* Signal bars indicator */}
      <div className="flex items-end gap-0.5">{getBars()}</div>

      {showLabel && (
        <div className="flex items-center gap-2">
          <span
            className={`text-sm font-medium capitalize ${getNetworkColor()}`}
          >
            {networkQuality === NetworkQuality.VERY_POOR
              ? "Very Poor"
              : networkQuality}
          </span>
          {/* 
          {showDetails && network.effectiveType && (
            <span className="text-xs text-gray-400 uppercase">
              {network.effectiveType}
            </span>
          )} */}

          {/* {showDetails && network.downlink && (
            <span className="text-xs text-gray-400">
              {network.downlink.toFixed(1)} Mbps
            </span>
          )} */}
        </div>
      )}

      {showDetails && shouldUseAudioOnly && (
        <span className="text-xs text-orange-400">Audio-only recommended</span>
      )}
    </div>
  );
};

NetworkStatus.propTypes = {
  className: PropTypes.string,
  showLabel: PropTypes.bool,
  showDetails: PropTypes.bool,
  size: PropTypes.string,
};

NetworkStatus.defaultProps = {
  className: "",
  showLabel: true,
  showDetails: true,
  size: "sm",
};

export default NetworkStatus;
