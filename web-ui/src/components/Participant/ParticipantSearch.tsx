import React from "react"
import { Search } from "lucide-react"

// ParticipantSearch atom: compact search input with icon
interface ParticipantSearchProps {
  value: string
  onChange: (value: string) => void
}

export const ParticipantSearch: React.FC<ParticipantSearchProps> = ({ value, onChange }) => (
  <div className="relative flex-1">
    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder="Search participant"
      className="w-full pl-8 pr-2 h-8 text-xs border rounded-md bg-transparent hover:bg-accent/50 focus:bg-accent/50 focus:outline-none transition-colors"
    />
  </div>
) 