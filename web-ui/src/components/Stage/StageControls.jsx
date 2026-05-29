import React, { useEffect, useState } from 'react'
import StageControlBar from '../ControlBar/StageControlBar';
import { DraggableWrapper } from '../DraggableWrapper/DraggableWrapper';

const StageControls = ({
    leavingStage,
    handleLeaveStage,
    isBroadcasting,
    handleStartBroadcast,
    handleStopBroadcast,
    activeScreenSharer,
    toggleChatPanel,
    setActiveTab,
    handleFullScreen,
    setActiveTitleTab,
    shouldUseAudioOnly,
    networkQuality,
    localAudioDeviceError,
    localVideoDeviceError
}) => {
  const [defaultPosition, setDefaultPosition] = useState({ x: 0, y: 0 })
  useEffect(() => {
    // Calculate center position after component mounts
    const centerX = (window.innerWidth / 2) - 300
    const bottomY = window.innerHeight - 100
    setDefaultPosition({ x: centerX, y: bottomY })
  }, [])

  return (
    <DraggableWrapper 
      defaultPosition={defaultPosition}
    >
      <div className="z-[9999] relative">
      <StageControlBar
        leavingStage={leavingStage}
        handleLeaveStage={handleLeaveStage}
        handleBroadcast={
          isBroadcasting ? handleStopBroadcast : handleStartBroadcast
        }
        activeScreenSharer={activeScreenSharer} 
        toggleChatPanel={toggleChatPanel}
        setActiveTab={setActiveTab}
        handleFullScreen={handleFullScreen}
        setActiveTitleTab={setActiveTitleTab}
        shouldUseAudioOnly={shouldUseAudioOnly}
        networkQuality={networkQuality}
        localAudioDeviceError={localAudioDeviceError}
        localVideoDeviceError={localVideoDeviceError}
      />
      </div>
    </DraggableWrapper>
  )};

export default  StageControls;
