import { Tooltip, TooltipContent, TooltipTrigger } from "../../componentsv2/ui/tooltip";
import { Button } from "@/components/ui/button";

export default function TooltipButton({ variant, size, className, onClick, ariaLabel, disabled, icon, tooltipText }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={className}
          onClick={onClick}
          aria-label={ariaLabel}
          disabled={disabled}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p>{tooltipText}</p>
      </TooltipContent>
    </Tooltip>
  );
}