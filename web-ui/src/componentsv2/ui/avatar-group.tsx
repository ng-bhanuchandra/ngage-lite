
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip";
import { cn } from "@/lib/utils";

interface AvatarGroupProps {
  users: Array<{
    id: string;
    userId: string;
    avatar?: string;
  }>;
  max?: number;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "h-6 w-6",
  md: "h-8 w-8",
  lg: "h-10 w-10"
};

export function AvatarGroup({ users, max = 4, size = "md" }: AvatarGroupProps) {
  const displayUsers = users.slice(0, max);
  const remaining = users.length - max;
  const avatarSize = sizeClasses[size];

  return (
    <div className="flex -space-x-3">
      {displayUsers.map((user) => (
        <Tooltip key={user.id}>
          <TooltipTrigger asChild>
            <div className="transition-transform hover:translate-y-[-2px] hover:z-10">
        <Avatar
          key={user.id} 
          className={`${avatarSize} ring-2 ring-background cursor-pointer`}
        >
          <AvatarImage src={user.avatar} alt={user.userId} />
          <AvatarFallback className="bg-secondary text-secondary-foreground">
            {user.userId.slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{user.userId}</p>
          </TooltipContent>
        </Tooltip>
      ))}
      {remaining > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
        <div
          className={`${avatarSize} rounded-full bg-secondary flex items-center justify-center ring-2 ring-background transition-transform hover:translate-y-[-2px] hover:z-10 cursor-pointer`}
        >
          <span className="text-xs font-medium text-secondary-foreground">
            +{remaining}
          </span>
        </div>
          </TooltipTrigger>
          <TooltipContent side="top">
            <div className="flex flex-col gap-1">
              <p className="font-medium text-sm">
                {remaining} more member{remaining === 1 ? '' : 's'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto p-1">
                {users.slice(max).map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-1 text-xs"
                  >
                    <div
                      className={cn(
                        'h-1.5 w-1.5 rounded-full flex-shrink-0',
                        'bg-white'
                      )}
                    />
                    <span>{user.userId}</span>
                  </div>
                ))}
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
} 