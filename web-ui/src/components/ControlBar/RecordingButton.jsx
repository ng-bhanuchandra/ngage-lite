import { Button } from "@/components/ui/button";
import {Disc } from 'lucide-react';
import { useState } from "react";
export function RecordingButton({ recordingStarted, handleRecordings,disabled, ...additionalProps }) {
  const [isDisabled, setIsDisabled] = useState(false);

  const handleClick = () => {
    if (disabled) return; // Prevent interaction if disabled externally
    setIsDisabled(true);
    handleRecordings();
    setTimeout(() => {
      setIsDisabled(false);
    }, 2000); // Disable for 1 second
  };

  return (
    <Button variant={!recordingStarted ? "outline" : "destructOutline"} onClick={handleClick} disabled={isDisabled || disabled} {...additionalProps} >
      {!recordingStarted ? (
        <Disc className="text-inherit h-4 w-4 md:h-6 md:w-6" color="black" />
      ) : (
        <Disc className="text-inherit h-4 w-4 md:h-6 md:w-6" color="red" />
      )}
    </Button>
  );
}
