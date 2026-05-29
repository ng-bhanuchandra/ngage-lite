import React, { useEffect } from "react"
import { GripHorizontal } from "lucide-react"

interface DraggableWrapperProps {
  children: React.ReactNode
  defaultPosition?: { x: number; y: number }
}

export const DraggableWrapper: React.FC<DraggableWrapperProps> = ({
  children,
  defaultPosition = { x: 0, y: 0 }
}) => {
  const [isDragging, setIsDragging] = React.useState(false)
  const [position, setPosition] = React.useState(defaultPosition)
  const [windowSize, setWindowSize] = React.useState({ width: 0, height: 0 })
  const [positionPercent, setPositionPercent] = React.useState({
    x: (defaultPosition.x / window.innerWidth) * 100,
    y: (defaultPosition.y / window.innerHeight) * 100
  });
  const [hasBeenDragged, setHasBeenDragged] = React.useState(false);

  const dragRef = React.useRef<HTMLDivElement>(null)
  const startPosRef = React.useRef({ x: 0, y: 0 })
  const dragPosRef = React.useRef({ x: 0, y: 0 })

  // Update window size on mount and resize
  useEffect(() => {
    const updateWindowSize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      })

      // On resize, if it has been dragged, maintain relative position
      if (hasBeenDragged && dragRef.current) {
        const newX = (positionPercent.x * window.innerWidth) / 100;
        const newY = (positionPercent.y * window.innerHeight) / 100;

        // Ensure it stays within bounds
        const maxX = window.innerWidth - dragRef.current.offsetWidth;
        const maxY = window.innerHeight - dragRef.current.offsetHeight;

        setPosition({
          x: Math.max(0, Math.min(maxX, newX)),
          y: Math.max(0, Math.min(maxY, newY))
        });
      }
    }

    // Initial size
    updateWindowSize()

    // Listen for resize
    window.addEventListener('resize', updateWindowSize)
    return () => window.removeEventListener('resize', updateWindowSize)
  }, [hasBeenDragged, positionPercent])

  // Update position when defaultPosition changes
  useEffect(() => {
    setPosition(defaultPosition)
  }, [defaultPosition])

  // Initial positioning - place at bottom center (only if not dragged yet)
  useEffect(() => {
    if (dragRef.current && !hasBeenDragged) {
      const centerX = (window.innerWidth / 2) - (dragRef.current.offsetWidth / 2);
      const bottomY = window.innerHeight - (dragRef.current.offsetHeight + 20);
      setPosition({ x: centerX, y: bottomY });
      setPositionPercent({
        x: (centerX / window.innerWidth) * 100,
        y: (bottomY / window.innerHeight) * 100
      });
    }
  }, [hasBeenDragged]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!dragRef.current) return

    setIsDragging(true)
    
    // Store the initial positions
    startPosRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    }

    // Add a class to prevent text selection while dragging
    document.body.classList.add('dragging')
  }

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isDragging || !windowSize.width) return

    // Calculate new position
    const newX = e.clientX - startPosRef.current.x
    const newY = e.clientY - startPosRef.current.y

    // Get window boundaries
    const maxX = windowSize.width - (dragRef.current?.offsetWidth || 0)
    const maxY = windowSize.height - (dragRef.current?.offsetHeight || 0)

    // Keep within window bounds
    dragPosRef.current = {
      x: Math.max(0, Math.min(maxX, newX)),
      y: Math.max(0, Math.min(maxY, newY))
    }

    // Update position with requestAnimationFrame for smooth movement
    requestAnimationFrame(() => {
      setPosition(dragPosRef.current)
      setPositionPercent({
        x: (dragPosRef.current.x / window.innerWidth) * 100,
        y: (dragPosRef.current.y / window.innerHeight) * 100
      });
    })
  }, [isDragging, windowSize])

  const handleMouseUp = React.useCallback(() => {
    setIsDragging(false)
    document.body.classList.remove('dragging')
    setHasBeenDragged(true)
  }, [])

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  // Handle zoom events
  useEffect(() => {
    let prevZoom = window.devicePixelRatio;

    const checkZoom = () => {
      const currentZoom = window.devicePixelRatio;
      if (prevZoom !== currentZoom) {
        prevZoom = currentZoom;

        // Only reposition if it hasn't been dragged
        if (!hasBeenDragged && dragRef.current) {
          const centerX = (window.innerWidth / 2) - (dragRef.current.offsetWidth / 2);
          const bottomY = window.innerHeight - (dragRef.current.offsetHeight + 20);
          setPosition({ x: centerX, y: bottomY });
        } else if (hasBeenDragged && dragRef.current) {
          // If it has been dragged, maintain relative position
          const newX = (positionPercent.x * window.innerWidth) / 100;
          const newY = (positionPercent.y * window.innerHeight) / 100;

          // Ensure it stays within bounds
          const maxX = window.innerWidth - dragRef.current.offsetWidth;
          const maxY = window.innerHeight - dragRef.current.offsetHeight;

          setPosition({
            x: Math.max(0, Math.min(maxX, newX)),
            y: Math.max(0, Math.min(maxY, newY))
          });
        }
      }
      requestAnimationFrame(checkZoom);
    };

    const frameId = requestAnimationFrame(checkZoom);
    return () => cancelAnimationFrame(frameId);
  }, [hasBeenDragged, positionPercent]);

  return (
    <div
      ref={dragRef}
      className={`
        fixed flex flex-col items-center
        ${isDragging ? 'cursor-grabbing select-none' : ''}
      `}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transition: isDragging ? 'none' : undefined
      }}
    >
      {/* Drag handle */}
      <div
        className="px-4 py-1 rounded-t-xl bg-black/20 backdrop-blur-sm cursor-grab hover:bg-black/30 transition-colors flex flex-col items-center gap-2"
        onMouseDown={handleMouseDown}
      >
        <GripHorizontal className="h-4 w-4 text-white/80" />
      </div>
      
      {/* Content */}
      <div className="rounded-xl bg-black/20 backdrop-blur-sm p-2">
        {children}
      </div>
    </div>
  )
} 