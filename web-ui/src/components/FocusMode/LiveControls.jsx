import React, { useEffect, useState } from 'react'
import LiveControlBar from '../FocusMode/LiveControlBar';
import { DraggableWrapper } from '../DraggableWrapper/DraggableWrapper';


const LiveControls = ({
    setActiveTab
}) => {
    const [defaultPosition, setDefaultPosition] = useState({ x: 0, y: 0 })
    useEffect(() => {
        const centerX = (window.innerWidth / 2) - 300
        const bottomY = window.innerHeight - 100
        setDefaultPosition({ x: centerX, y: bottomY })
    }, [])

    return (
        <DraggableWrapper defaultPosition={defaultPosition}>
            <LiveControlBar
                setActiveTab={setActiveTab}
            />
        </DraggableWrapper>
    )
};

export default LiveControls;
