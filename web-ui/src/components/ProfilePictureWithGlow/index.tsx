import React from "react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/componentsv2/ui/avatar";
import { Squares } from "@/componentsv2/ui/squares-background";

interface ProfilePictureWithGlowProps {
  isMicMute: () => boolean;
  isTalking: boolean;
  username: string | undefined;
  size?: number;
}

const ProfilePictureWithGlow: React.FC<ProfilePictureWithGlowProps> = ({
  isMicMute,
  isTalking,
  username,
  size = 27,
}) => {
  return (
    <div className={cn("absolute inset-0 w-full rounded-xl")}>
      <Squares
        direction="diagonal"
        speed={0.5}
        squareSize={40}
        borderColor="#333"
        hoverFillColor="#222"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 pointer-events-none">
        {/* Profile Picture with Enhanced Glow */}
        <div className="relative group">
          {/* Talking Indicator - Animated Gradient Border */}
          <div
            className={cn(
              "absolute -inset-2",
              "before:absolute before:inset-0",
              "before:rounded-full before:p-[4px]",
              "before:bg-gradient-to-r before:from-green-500 before:via-emerald-400 before:to-teal-500",
              "before:animate-gradient-flow before:content-['']",
              "after:absolute after:inset-0",
              "after:rounded-full after:p-[4px]",
              "after:bg-gradient-to-r after:from-emerald-400 after:via-teal-500 after:to-green-500",
              "after:animate-pulse-ring after:content-['']",
              !isMicMute() ? "opacity-100" : "opacity-0",
              "transition-opacity duration-300"
            )}
          />

          {/* Talking Indicator - Pulsing Rings */}
          {isTalking && (
            <>
              <div className="absolute -inset-8 rounded-full border-2 border-green-500/20 animate-ping" />
              <div className="absolute -inset-6 rounded-full border-2 border-green-500/30 animate-ping animation-delay-300" />
              <div className="absolute -inset-4 rounded-full border-2 border-green-500/40 animate-ping animation-delay-600" />
            </>
          )}

          {/* Profile Picture Container */}
          <div 
            className="relative rounded-full overflow-hidden"
            style={{ height: `${size * 4}px`, width: `${size * 4}px` }}
          >
            {/* Glowing Border */}
            <div
              className={cn(
                "absolute inset-0 rounded-full p-[4px]",
                "bg-gradient-to-r",
                !isMicMute()
                  ? "from-green-500 via-emerald-400 to-teal-500 animate-gradient-flow"
                  : "from-purple-600 via-pink-500 to-blue-600",
                "opacity-90"
              )}
            >
              <div className="h-full w-full max-w-full rounded-full overflow-hidden">
                <Avatar className="h-full w-full object-cover transform scale-110 hover:scale-125 transition-transform duration-500">
                  <AvatarFallback>
                    {username && username.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePictureWithGlow;