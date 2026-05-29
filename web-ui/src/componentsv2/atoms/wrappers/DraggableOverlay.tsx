"use client"

import React, { useState, useRef, useEffect } from 'react'
import { GripVertical, Minimize2, Maximize2 } from 'lucide-react'
import { Button } from '@/componentsv2/ui/button'
import { cn } from '@/lib/utils'

interface DraggableOverlayProps {
  children: React.ReactNode
  onClose: () => void
  initialPosition?: { x: number; y: number }
}

export const DraggableOverlay: React.FC<DraggableOverlayProps> = ({
  children,
  onClose,
  initialPosition = { x: 20, y: 20 }
}) => {
  const overlayRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(initialPosition)
  const [isDragging, setIsDragging] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const dragStartPos = useRef({ x: 0, y: 0 })
  const elementStartPos = useRef({ x: 0, y: 0 })
  const contentHeight = useRef<number>(0)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return

      const dx = e.clientX - dragStartPos.current.x
      const dy = e.clientY - dragStartPos.current.y

      setPosition({
        x: elementStartPos.current.x + dx,
        y: elementStartPos.current.y + dy
      })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!overlayRef.current) return

    setIsDragging(true)
    dragStartPos.current = { x: e.clientX, y: e.clientY }
    elementStartPos.current = position
  }

  // Store content height when minimizing
  const handleMinimizeToggle = () => {
    if (!isMinimized && overlayRef.current) {
      const contentElement = overlayRef.current.querySelector('[data-content]')
      if (contentElement) {
        contentHeight.current = contentElement.clientHeight
      }
    }
    setIsMinimized(!isMinimized)
  }

  return (
    <div 
      ref={overlayRef}
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`,
        transition: isDragging ? 'none' : 'all 0.2s ease-out'
      }}
      className={cn(
        "fixed z-50 w-[400px] bg-background/95 backdrop-blur-sm rounded-lg shadow-lg border select-none",
        isMinimized && "w-[200px]"
      )}
    >
      <div 
        className="flex items-center justify-between p-2 border-b cursor-move bg-muted/30"
        onMouseDown={handleMouseDown}
        style={{ touchAction: 'none' }}
      >
        <div className="flex items-center gap-2 px-2">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
          <div className="text-sm font-medium">Live Notes</div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8"
            onClick={handleMinimizeToggle}
          >
            {isMinimized ? (
              <Maximize2 className="h-4 w-4" />
            ) : (
              <Minimize2 className="h-4 w-4" />
            )}
          </Button>
          {/* <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button> */}
        </div>
      </div>
      <div 
        data-content
        className="max-h-[60vh] overflow-y-auto"
        style={{
          height: isMinimized ? '0px' : 'auto',
          opacity: isMinimized ? 0 : 1,
          visibility: isMinimized ? 'hidden' : 'visible'
        }}
      >
        {children}
      </div>
      {isMinimized && (
        <div className="p-2 text-xs text-muted-foreground">
          Click maximize to view notes
        </div>
      )}
    </div>
  )
} 