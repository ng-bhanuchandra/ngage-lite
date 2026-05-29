import React from "react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../componentsv2/ui/tooltip";

interface SidebarTabButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  tooltip: string;
  badge?: React.ReactNode;
}

function SidebarTabButton({
  icon,
  label,
  isActive,
  onClick,
  tooltip,
  badge,
}: SidebarTabButtonProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className={cn(
              "flex-1 flex items-center justify-center px-3 py-2 transition-colors relative",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={onClick}
            aria-label={label}
          >
            <div className="relative">
              {icon}
              {badge}
            </div>
            {isActive && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>{tooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default SidebarTabButton;