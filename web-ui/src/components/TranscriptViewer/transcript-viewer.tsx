
import { useState } from "react"
import { Clock, ChevronDown, ChevronUp } from "lucide-react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

// Sample transcript data structure
interface TranscriptSegment {
  id: string
  start: number // in seconds
  end: number // in seconds
  text: string
}

interface TranscriptViewerProps {
  transcript: TranscriptSegment[]
  onTimestampClick: (time: number) => void
  currentTime?: number
  maxCharacters?: number
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
}

export function TranscriptViewer({
  transcript,
  onTimestampClick,
  currentTime = 0,
  maxCharacters = 500,
}: TranscriptViewerProps) {
  return (
    <div className="w-full border rounded-md">
      
      <ScrollArea className="h-[400px]">
        <div className="p-4 space-y-4">
          {transcript.map((segment) => (
            <TranscriptSegment
              key={segment.id}
              segment={segment}
              onTimestampClick={onTimestampClick}
              isActive={currentTime >= segment.start && currentTime < segment.end}
              maxCharacters={maxCharacters}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

interface TranscriptSegmentProps {
  segment: TranscriptSegment
  onTimestampClick: (time: number) => void
  isActive: boolean
  maxCharacters: number
}

function TranscriptSegment({ segment, onTimestampClick, isActive, maxCharacters }: TranscriptSegmentProps) {
  const [isOpen, setIsOpen] = useState(false)
  const needsTruncation = segment.text.length > maxCharacters

  const displayText = needsTruncation && !isOpen ? `${segment.text.substring(0, maxCharacters)}...` : segment.text

  return (
    <div className={`p-3 rounded-md transition-colors ${isActive ? "bg-muted" : ""}`}>
      <div className="flex items-start gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground hover:bg-muted"
          onClick={() => {
            console.log(`Clicked timestamp at ${segment.start}s`)
            onTimestampClick(segment.start)
          }}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>{formatTime(segment.start)}</span>
        </Button>

        {needsTruncation ? (
          <Collapsible open={isOpen} onOpenChange={setIsOpen} className="flex-1">
            <div className="flex flex-col">
              <p className="text-sm">{displayText}</p>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="self-start mt-1">
                  {isOpen ? (
                    <span className="flex items-center text-xs">
                      Show less <ChevronUp className="ml-1 h-3 w-3" />
                    </span>
                  ) : (
                    <span className="flex items-center text-xs">
                      Show more <ChevronDown className="ml-1 h-3 w-3" />
                    </span>
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                {/* This is empty because we're handling the content display logic above */}
              </CollapsibleContent>
            </div>
          </Collapsible>
        ) : (
          <p className="text-sm">{segment.text}</p>
        )}
      </div>
    </div>
  )
}
