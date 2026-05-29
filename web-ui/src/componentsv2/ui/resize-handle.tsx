import React from "react"
import { GripVertical } from "lucide-react"

// ResizeHandle atom: smooth draggable handle for resizing elements
interface ResizeHandleProps {
  onResize: (width: number) => void
  minWidth?: number
  maxWidth?: number
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  onResize,
  minWidth = 260,
  maxWidth = 480
}) => {
  // Track initial position and width
  const initialPosRef = React.useRef(0)
  const initialWidthRef = React.useRef(0)
  const isResizingRef = React.useRef(false)

  const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
    // Prevent text selection during resize
    e.preventDefault()
    
    const parentElement = e.currentTarget.parentElement
    if (!parentElement) return

    // Store initial values
    initialPosRef.current = e.clientX
    initialWidthRef.current = parentElement.offsetWidth
    isResizingRef.current = true

    // Add resize cursor to whole document while resizing
    document.body.style.cursor = 'col-resize'
    
    // Show the resize handle more prominently
    e.currentTarget.classList.add('resizing')
  }, [])

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isResizingRef.current) return

    // Calculate the width change
    const delta = e.clientX - initialPosRef.current
    const newWidth = Math.max(
      minWidth,
      Math.min(maxWidth, initialWidthRef.current + delta)
    )

    // Update width through callback
    onResize(newWidth)
  }, [maxWidth, minWidth, onResize])

  const handleMouseUp = React.useCallback(() => {
    if (!isResizingRef.current) return

    // Reset resize state
    isResizingRef.current = false
    document.body.style.cursor = ''

    // Remove resize styling
    const handle = document.querySelector('.resize-handle')
    handle?.classList.remove('resizing')
  }, [])

  // Add and remove event listeners
  React.useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [handleMouseMove, handleMouseUp])

  return (
    <div
      className="resize-handle absolute -left-1 top-0 bottom-0 w-2 cursor-col-resize hover:bg-accent/20 group"
      onMouseDown={handleMouseDown}
    >
      <div className="absolute inset-y-0 left-1/2 w-0.5 bg-accent/30 opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
        <GripVertical className="h-4 w-4 text-accent" />
      </div>
    </div>
  )
} 