import React from "react";
import { X, VideoOff } from "lucide-react";
import Video from "./index"; // Ensure this path correctly points to the Video component

interface PipVideoProps {
  participants?: any;
  onClose: () => void;
}

const PipVideo: React.FC<PipVideoProps> = ({ participants, onClose }) => {
  const hasParticipants = participants && participants.length > 0;

  return (
    <div className="absolute bottom-4 right-4 w-48 h-36 rounded-lg overflow-hidden shadow-lg border-2 border-secondary z-20 cursor-pointer hover:opacity-90 transition-opacity group">
      {/* Close button */}
      <button
        className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-30"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        title="Close PIP"
      >
        <X className="h-3 w-3" />
      </button>

      {/* Video container */}
      <div className="w-full h-full">
        {hasParticipants ? (
          <Video
            className="w-full h-full object-cover"
            participant={participants![0]}
            streamsToDisplay={participants![0].streams}
            username={participants![0].userId ?? "Unknown"}
            isHost={false}
            mainDivClassName="h-full"
            subDivClassName="h-full"
            participantSize="1" // Adjust this based on your requirements
          />
        ) : (
          <div className="w-full h-full bg-zinc-800 flex flex-col items-center justify-center gap-1">
            <VideoOff className="h-6 w-6 text-zinc-400" />
            {/* <span className="text-xs text-zinc-400">
              Click to enable camera
            </span> */}
          </div>
        )}
      </div>
    </div>
  );
};

export default PipVideo;
