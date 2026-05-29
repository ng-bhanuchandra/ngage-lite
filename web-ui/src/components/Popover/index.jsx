import { useEffect, useRef } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverAnchor
} from "@/componentsv2/ui/popover";

const PopoverDemo = ({ isOpen, handleClose, content }) => {
  const popoverRef = useRef();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, handleClose]);

  return (
    <Popover
      open={isOpen}
      onOpenChange={(e) => {
        console.log("e", e);
      }}
    >
      <PopoverTrigger asChild>
        <span>{/* Empty Placeholder */}</span>
      </PopoverTrigger>
      <PopoverAnchor />

      <PopoverContent ref={popoverRef} side="top" sideOffset={40}>
        {content}
      </PopoverContent>
    </Popover>
  );
};

export default PopoverDemo;
