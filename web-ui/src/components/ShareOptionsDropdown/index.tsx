import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../componentsv2/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Share2, MonitorUp, Pencil, FolderUp } from "lucide-react";

// Define the props for the ShareOptionsDropdown component
interface ShareOptionsDropdownProps {
  screenShareActive: boolean;
  whiteboardActive: boolean;
  noteboardActive: boolean;
  handleScreenShare: () => void;
  handleFileShare: () => void;
  hasScreenShareAccess: boolean;
  permissions: boolean;
  activeScreenSharer: { userId: string } | null;
  username: string | null;
  screenShareAnnotationActive?: boolean;
}

export default function ShareOptionsDropdown({
  screenShareActive,
  whiteboardActive,
  noteboardActive,
  handleScreenShare,
  handleFileShare,
  hasScreenShareAccess,
  permissions,
  activeScreenSharer,
  username,
  screenShareAnnotationActive,
}: ShareOptionsDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={screenShareActive && !whiteboardActive && !noteboardActive ? "default" : "outline"}
          size="icon"
          className="rounded-full h-10 w-10 relative"
          aria-label="Share options"
        >
          <Share2 className={`h-5 w-5 text-primary}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" sideOffset={5} alignOffset={0} className="w-64">
        {hasScreenShareAccess && (
          <>
            {!screenShareAnnotationActive && (
              <DropdownMenuItem
                className="gap-2"
                onClick={handleScreenShare}
                disabled={
                  !permissions ||
                  whiteboardActive ||
                  (!!activeScreenSharer && activeScreenSharer.userId !== `${username}-screen`)
                }
              >
                <MonitorUp className="h-4 w-4" />
                <span>{screenShareActive && !whiteboardActive && !noteboardActive ? "Stop Screen Share" : "Share Screen"}</span>
              </DropdownMenuItem>
            )}
            {!(screenShareActive && !screenShareAnnotationActive) && (
              <DropdownMenuItem
                className="gap-2"
                onClick={()=>{}}
                disabled
              >
                <Pencil className="h-4 w-4" />
                <span>{screenShareAnnotationActive ? "Stop Screen Share with Annotation" : "Share Screen with Annotation"}</span>
              </DropdownMenuItem>
            )}
          </>
        )}
        <DropdownMenuItem onClick={handleFileShare} className="gap-2">
          <FolderUp className="h-4 w-4" />
          <span>Share Files (Coming Soon)</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}