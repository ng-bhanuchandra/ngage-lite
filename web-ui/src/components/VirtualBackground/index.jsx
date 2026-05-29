import { Button } from "@/components/ui/button";
import { Ban, CircleX, ImagePlus } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { backgrounds } from "../../constants";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import { VirtualBackgroundContext } from "../../providers/VirtualBackgroundContext";
import { createScreenShareStageStream } from "../../utils/StageStrategy";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import Popover from "../Popover";
import { cn } from "@/lib/utils";

const VirtualBackground = () => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    localVideoStreamRef,
    localVirtualVideoStreamRef,
    localVirtualVideoStageStreamRef,
  } = useContext(LocalMediaContext);

  const {
    virtualBgEnabled,
    virtualBgStream,
    enableVirtualBg,
    enableVirtualBgBlur,
    disableVirtualBg,
  } = useContext(VirtualBackgroundContext);

  const { cameraActive, setVbgIndex, isStageOwner } =
    useContext(UserSettingsContext);

  useEffect(() => {
    localVirtualVideoStreamRef.current = virtualBgEnabled
      ? virtualBgStream
      : null;

    if (virtualBgEnabled && virtualBgStream) {
      const [screenTrack] = virtualBgStream.getVideoTracks();
      localVirtualVideoStageStreamRef.current =
        createScreenShareStageStream(screenTrack);
    }
  }, [virtualBgStream, virtualBgEnabled, localVideoStreamRef.current]);

  const handleRemoveVirtualBg = () => {
    disableVirtualBg();
    setVbgIndex(-1);
    setIsOpen(!isOpen);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        disabled={!cameraActive}
        className="rounded-full h-10 w-10"
        size="icon"
      >
        <ImagePlus className="h-5 w-5" />
      </Button>

      <Popover
        isOpen={isOpen}
        handleClose={handleClose}
        content={
          <VirtualBackgroundSelector
            enableVirtualBg={enableVirtualBg}
            enableVirtualBgBlur={enableVirtualBgBlur}
            handleRemoveVirtualBg={handleRemoveVirtualBg}
            videoStream={localVideoStreamRef.current}
            handleClose={handleClose}
            setVbgIndex={setVbgIndex}
            isStageOwner={isStageOwner}
          />
        }
      />
    </>
  );
};

export default VirtualBackground;

const VirtualBackgroundSelector = ({
  enableVirtualBg,
  enableVirtualBgBlur,
  handleClose,
  handleRemoveVirtualBg,
  setVbgIndex,
  isStageOwner,
}) => {
  const handleEnableBg = (background) => {
    try {
      enableVirtualBg(background);
      setVbgIndex(Object.values(backgrounds).indexOf(background));
      handleClose();
    } catch (error) {
      console.error("Failed to set virtual background:", error);
    }
  };

  const handleBgBlur = (background) => {
    try {
      enableVirtualBg(background, true, "full");
      setVbgIndex(999);
      handleClose();
    } catch (error) {
      console.error("Failed to apply blur effect:", error);
    }
  };

  return (
    <div className="relative max-w-[500px] sm:max-w-[600px] md:max-w-[800px] p-0 md:p-2">
      <button
        onClick={handleClose}
        className="absolute -top-2 -right-4 md:-right-2"
      >
        <CircleX size={16} />
      </button>
      <div
        className={`grid ${
          isStageOwner ? `grid-cols-2` : `grid-cols-3`
        } gap-4 items-center justify-center mt-1`}
      >
        {!isStageOwner && (
          <button
            aria-label="Remove virtual background"
            className={`flex col-span-1 py-6 p-6 border border-gray-500 rounded items-center justify-center`}
            onClick={() => {
              handleRemoveVirtualBg();
            }}
          >
            <b>None</b>
          </button>
        )}

        <button
          aria-label="Apply blur effect"
          className={`flex col-span-1 py-6 p-6 border border-gray-500 rounded items-center justify-center`}
          onClick={() => handleBgBlur(backgrounds["none"])}
        >
          <b>Blur</b>
        </button>
        {/* {backgrounds.map((background, index) => (
          <div
            key={index}
            className={`col-span-1 border border-gray-500 rounded items-center justify-center cursor-pointer`}
            onClick={() => handleEnableBg(background)}
            role="button"
            aria-label={`Background ${index}`}
          >
            <img
              src={background}
              alt={`Background ${index}`}
              className="w-[300px] h-[75px] rounded"
            />
          </div>
        ))} */}

        {Object.entries(backgrounds).map(([key, url]) => (
          <button
            key={key}
            onClick={() => {
              if (key === "none") {
                handleRemoveVirtualBg();
              } else {
                handleEnableBg(url);
              }
            }}
            className={cn(
              "relative h-20 rounded-lg overflow-hidden border-2 transition-all",
              "border-transparent hover:border-primary/50"
            )}
          >
            {url ? (
              <img src={url} alt={key} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                <Ban className="w-6 h-6 text-gray-400" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 flex items-end p-2">
              <span className="text-xs text-white font-medium capitalize">
                {key}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
