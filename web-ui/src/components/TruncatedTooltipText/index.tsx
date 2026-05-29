import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/componentsv2/ui/tooltip";

interface TruncatedTooltipTextProps {
  text: string;
  maxLength?: number;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

const TruncatedTooltipText: React.FC<TruncatedTooltipTextProps> = ({
  text,
  maxLength = 16,
  className = "text-lg font-medium cursor-pointer",
  as: Component = "span",
}) => {
  const isTruncated = text?.length > maxLength;
  const displayText = isTruncated ? `${text?.slice(0, maxLength)}...` : text;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Component className={className} tabIndex={0}>
            {displayText}
          </Component>
        </TooltipTrigger>
        {isTruncated && (
          <TooltipContent>
            <span>{text}</span>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
};

export default TruncatedTooltipText;