
import { useState, useEffect } from "react"
import { X, ClipboardList } from "lucide-react"
import { Button } from "@/componentsv2/ui/button"
import { cn } from "@/lib/utils"

interface PollNotificationProps {
  title: string
  message: string
  onClose: () => void
  onAction: () => void
  actionText: string
  autoClose?: number // in milliseconds
}

/**
 * PollNotification - A component that displays a notification for polls
 * 
 * This component shows a notification with a title, message, and action button.
 * It can automatically close after a specified time and has a progress bar.
 */
export function PollNotification({
  title,
  message,
  onClose,
  onAction,
  actionText,
  autoClose = 10000 // Default 10 seconds
}: PollNotificationProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [progress, setProgress] = useState(100)
  
  // Handle auto close with progress bar
  useEffect(() => {
    if (!autoClose) return
    
    const startTime = Date.now()
    const endTime = startTime + autoClose
    
    const interval = setInterval(() => {
      const now = Date.now()
      const remaining = endTime - now
      const progressValue = (remaining / autoClose) * 100
      
      if (remaining <= 0) {
        clearInterval(interval)
        setIsVisible(false)
        setTimeout(() => onClose(), 300) // Allow animation to complete
      } else {
        setProgress(progressValue)
      }
    }, 100)
    
    return () => clearInterval(interval)
  }, [autoClose, onClose])
  
  // Handle close with animation
  const handleClose = () => {
    setIsVisible(false)
    setTimeout(() => onClose(), 300) // Allow animation to complete
  }
  
  return (
    <div 
      className={cn(
        "fixed top-4 right-4 w-80 bg-white rounded-lg shadow-lg border border-border z-50 overflow-hidden",
        "transition-all duration-300 transform",
        isVisible ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
      )}
    >
      {/* Progress bar */}
      <div className="h-1 bg-primary/20 w-full">
        <div 
          className="h-full bg-primary transition-all duration-100" 
          style={{ width: `${progress}%` }}
        />
      </div>
      
      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
              <ClipboardList className="h-4 w-4 text-primary" />
            </div>
            <h3 className="font-medium text-sm">{title}</h3>
          </div>
          <button 
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <p className="text-sm text-muted-foreground mt-2">{message}</p>
        
        <div className="mt-3 flex justify-end">
          <Button 
            size="sm" 
            variant="default"
            className="text-xs px-3 py-1 h-auto"
            onClick={() => {
              onAction()
              handleClose()
            }}
          >
            {actionText}
          </Button>
        </div>
      </div>
    </div>
  )
}
