import React from "react"
import { ArrowUpDown, Filter } from "lucide-react"
import { Button } from "../../componentsv2/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../componentsv2/ui/dropdown-menu"

// ParticipantSortFilter molecule: icon-only sort and filter controls
// Props: sort (string), onSortChange (function), filter (string), onFilterChange (function)
interface ParticipantSortFilterProps {
  sort: "az" | "za"
  onSortChange: (sort: "az" | "za") => void
  filter: "all" | "mobile" | "phone" | "raised"
  onFilterChange: (filter: "all" | "raised") => void
  // onFilterChange: (filter: "all" | "mobile" | "phone" | "raised") => void
}

export const ParticipantSortFilter: React.FC<ParticipantSortFilterProps> = ({
  sort,
  onSortChange,
  filter,
  onFilterChange
}) => {
  // Get display text for current filter
  const getFilterText = () => {
    switch (filter) {
      // case "mobile": return "Mobile"
      // case "phone": return "Phone Dial-in"
      case "raised": return "Raised Hands"
      default: return "All"
    }
  }

  return (
    <div className="flex gap-1">
      {/* Sort dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowUpDown className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-24">
          <DropdownMenuItem onClick={() => onSortChange("az")}>
            A to Z
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onSortChange("za")}>
            Z to A
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Filter dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <Filter className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-32">
          <DropdownMenuItem onClick={() => onFilterChange("all")}>
            All
          </DropdownMenuItem>
          {/* <DropdownMenuItem onClick={() => onFilterChange("mobile")}>
            Mobile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onFilterChange("phone")}>
            Phone Dial-in
          </DropdownMenuItem> */}
          <DropdownMenuItem onClick={() => onFilterChange("raised")}>
            Raised Hands
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
} 