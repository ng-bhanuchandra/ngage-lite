import { Button } from "@/components/ui/button";
import { MonitorUp, MonitorOff } from 'lucide-react';

export function ScreenShareButton({
  active,
  handleScreenShare,
  ...additionalProps
}) {
  return (
    <Button
      variant={!active ? "outline" : "destructOutline"}
      onClick={handleScreenShare}
      size="icon"
      className="rounded-full h-10 w-10"
      {...additionalProps}
    >
      {active ? (
        <MonitorOff className="h-5 w-5" />
      ) : (
        <MonitorUp className="h-5 w-5" />
      )}
    </Button>
  );
}
