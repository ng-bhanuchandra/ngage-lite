import { Button } from "@/componentsv2/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/componentsv2/ui/tooltip";
import React from "react";


interface ButtonWithTooltipProps {
  tooltip: string;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  size?: "icon" | "sm" | "lg" | "default";
  variant?: "ghost" | "default" | "outline" | "destructive";
  disabled?: boolean;
}

const ButtonWithTooltip: React.FC<ButtonWithTooltipProps> = ({
  tooltip,
  onClick,
  children,
  className = "h-7 w-7 rounded-full",
  size = "icon",
  variant = "ghost",
  disabled = false
}) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size={size}
          variant={variant}
          className={className}
          onClick={onClick}
          disabled={disabled}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export default ButtonWithTooltip;