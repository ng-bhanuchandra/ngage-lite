import { useContext, useState } from "react";
import {
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Send,
  Crown, Hand, AlertTriangle
} from "lucide-react";

import TooltipComponent from "../Tooltip";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import { LocalMediaContext } from "../../providers/LocalMediaContext";
import ParticipantOptions from "./ParticipantsOptions";
import { FEATURES, hasAccess } from "../../constants";
import { useAuth } from "../../providers/AuthTokenProvider";
import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from "@/componentsv2/ui/avatar";
import { toTitleCase } from "src/utils/Helpers";
import TruncatedTooltipText from "../TruncatedTooltipText";

export function ParticipantList({
  participants,
  stageParticipants,
  mode,
  moderator,
  toggleParticipantAudio,
  toggleParticipantVideo,
  inviteToStage,
  handleRemoveStageUser,
  handlePrivateMessage,
  stageOwner,
  raisedHands = [],
  lowerParticipantHand,
  localAudioDeviceError = false,
  localVideoDeviceError = false
}) {
  const [open, setOpen] = useState(false);
  
  const filteredStageParticipants = stageParticipants?.filter(
    (each) => each.attributes?.role !== "SCREEN_SHARE"
  );

  // const { isMicActive, isCamActive } = useContext(StageLayoutContext);
  const { micMuted, cameraActive, role } =
    useContext(UserSettingsContext);
  const { user } = useAuth();
  const username = user?.name;
  const { localStageAudioStreamRef, localStageVideoStreamRef, localVirtualVideoStageStreamRef } = useContext(LocalMediaContext);

  // Helper to check if participant is the local user
  const isLocalUser = (participant) => {
    return participant.userId === username || participant.attributes?.username === username || participant.isLocal;
  };

  const localMicActive = (participant) => {
    // Device error means mic cannot be active regardless of SDK mute state
    if (participant?.hasAudioError) return false;
    if (isLocalUser(participant)) {
      // micMuted from UserSettingsContext is the authoritative control-bar state
      if (micMuted) return false;
      if (localStageAudioStreamRef?.current && typeof localStageAudioStreamRef.current.isMuted === 'boolean') {
        return !localStageAudioStreamRef.current.isMuted;
      }
      return participant?.audioMuted !== undefined ? !participant.audioMuted : !micMuted;
    }
    return participant?.audioMuted !== undefined ? !participant.audioMuted : false;
  };

  const localCamActive = (participant) => {
    // Device error means camera cannot be active regardless of SDK mute state
    if (participant?.hasVideoError) return false;
    if (isLocalUser(participant)) {
      // cameraActive from UserSettingsContext is the authoritative control-bar
      // state. Check it first — the virtual background stream ref may not be
      // muted even when the user has toggled camera off.
      if (cameraActive === false) return false;
      // Check virtual background stream first, then regular video stream
      const videoStreamRef = localVirtualVideoStageStreamRef?.current || localStageVideoStreamRef?.current;
      if (videoStreamRef && typeof videoStreamRef.isMuted === 'boolean') {
        return !videoStreamRef.isMuted;
      }
      return participant?.videoStopped !== undefined ? !participant.videoStopped : cameraActive;
    }
    return participant?.videoStopped !== undefined ? !participant.videoStopped : false;
  };
  
  // Check if participant has device issues (including local user)
  const hasDeviceIssue = (participant) => {
    if (isLocalUser(participant)) {
      return localAudioDeviceError || localVideoDeviceError;
    }
    return participant?.audioVideoIssue || participant?.hasAudioError || participant?.hasVideoError;
  };
  
  // Check if participant has audio issue
  const hasAudioIssue = (participant) => {
    if (isLocalUser(participant)) {
      return localAudioDeviceError;
    }
    // Check if this specific participant has audio issues
    return participant?.hasAudioError && !localMicActive(participant);
  };
  
  // Check if participant has video issue
  const hasVideoIssue = (participant) => {
    if (isLocalUser(participant)) {
      return localVideoDeviceError;
    }
    // Check if this specific participant has video issues
    return participant?.hasVideoError && !localCamActive(participant);
  };

  const stageParticipantCount = filteredStageParticipants?.length || 0;
  const otherParticipantCount = participants?.length || 0;
  const totalParticipantCount = stageParticipantCount + otherParticipantCount;

  const hasModifyAVControlsAccess = hasAccess(role, "features", FEATURES.MODIFY_AV_CONTROLS)
  const hasPrivateMessageAccess = hasAccess(role, "features", FEATURES.PRIVATE_MESSAGE)
  const hasRemoveParticipantAccess = hasAccess(role, "features", FEATURES.REMOVE_PARTICIPANT)
  const renderStageParticipants = () => {

    return filteredStageParticipants?.map((participant) => (
      <div className="flex items-center p-1.5 rounded-lg hover:bg-accent/50" key={participant.userId}>
        <div className="flex items-center gap-2 w-4/5">
          <Avatar className="h-7 w-7">
            <AvatarImage src={participant?.avatar} />
            <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px]">{participant.userId?.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <TruncatedTooltipText className="text-xs truncate" maxLength={15} text={toTitleCase(participant.userId || participant.value)} />
          {hasAccess(role, "features", FEATURES.LOWER_HAND) ?
            <span className="cursor-pointer" onClick={() => lowerParticipantHand(participant.userId)}> {raisedHands.includes(participant.userId) && (
              <Hand className={`h-5 w-5 text-yellow-500`} />)}</span> : <> {raisedHands.includes(participant.userId) && (
                <Hand className={`h-5 w-5 text-yellow-500`} />)}</>}
        </div>
        {hasModifyAVControlsAccess && hasRemoveParticipantAccess && hasPrivateMessageAccess ? (
          <>
            <div className="flex gap-1.5">
              <span
                className={hasAudioIssue(participant) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                onClick={hasAudioIssue(participant) ? undefined : () => toggleParticipantAudio(participant.userId)}
              >
                {localMicActive(participant) ? (
                  <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue Detected" : "Mute"}>
                    <Mic className="text-inherit h-4 w-4 mx-2" />
                  </TooltipComponent>
                ) : (
                  <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue - Mic Off" : "Unmute"}>
                    <MicOff className="text-inherit h-4 w-4 mx-2" color="red" />
                  </TooltipComponent>
                )}
              </span>
              <span
                className={hasVideoIssue(participant) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                onClick={hasVideoIssue(participant) ? undefined : () => toggleParticipantVideo(participant.userId)}
              >
                {localCamActive(participant) ? (
                  <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue Detected" : "Off Camera"}>
                    <Camera className="text-inherit h-4 w-4 mx-2" />
                  </TooltipComponent>
                ) : (
                  <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue - Camera Off" : "On Camera"}>
                    <CameraOff
                      className="text-inherit h-4 w-4 mx-2"
                      color="red"
                    />
                  </TooltipComponent>
                )}
              </span>
              {hasDeviceIssue(participant) && (
                <TooltipComponent content="Audio or Video Connection Issue">
                  <AlertTriangle className="h-4 w-4 text-red-500 mx-2" />
                </TooltipComponent>
              )}
              {username !== participant.userId && (hasPrivateMessageAccess || hasRemoveParticipantAccess) && !hasDeviceIssue(participant) ? (
              <ParticipantOptions
                userId={participant.userId}
                handleRemoveStageUser={handleRemoveStageUser}
                setOpen={setOpen}
                handlePrivateMessage={handlePrivateMessage}
              />
            ) : username === participant.userId && !hasDeviceIssue(participant) ? (
              <span>
                <Crown className="h-4 w-4 text-amber-400 mx-2" />
              </span>
            ) : null}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-end w-1/3">
            <span className={hasDeviceIssue(participant) ? "opacity-50" : ""}>
              {localMicActive(participant) ? (
                <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue Detected" : "Mic On"}>
                  <Mic className="text-inherit h-4 w-4 mx-2" />
                </TooltipComponent>
              ) : (
                <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue - Mic Off" : "Mic Off"}>
                  <MicOff className="text-inherit h-4 w-4 mx-2" color="red" />
                </TooltipComponent>
              )}
            </span>
            <span className={hasDeviceIssue(participant) ? "opacity-50" : ""}>
              {localCamActive(participant) ? (
                <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue Detected" : "Camera On"}>
                  <Camera className="text-inherit h-4 w-4 mx-2" />
                </TooltipComponent>
              ) : (
                <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue - Camera Off" : "Camera Off"}>
                  <CameraOff
                    className="text-inherit h-4 w-4 mx-2"
                    color="red"
                  />
                </TooltipComponent>
              )}
            </span>
            {hasDeviceIssue(participant) && (
              <TooltipComponent content="Audio or Video Connection Issue">
                <AlertTriangle className="h-4 w-4 text-red-500 mx-2" />
              </TooltipComponent>
            )}
            {!hasDeviceIssue(participant) && (
              <span>
                {stageOwner === participant.userId ? (
                  <Crown className="h-4 w-4 text-amber-400 mx-2" />
                ) : (
                  <div className="text-inherit h-4 w-4 mx-2" />
                )}
              </span>
            )}
          </div>
        )}
      </div>
    ));
  };

  const renderOtherParticipants = () => {
    return participants?.map((participant) => (
      <div
        key={participant.value}
      // onSelect={(currentValue) => {
      //   setValue(currentValue === value ? "" : currentValue);
      // }}
      >
        {participant.value}
        {moderator && mode === "HYBRID" ? (
          <div
            className={"group w-full flex justify-between items-center px-2"}
          >
            {participant.label}
            {hasAccess(role, "features", FEATURES.INVITE_TO_STAGE) && (
              <TooltipComponent content={"Invite to Stage"}>
                <span
                  className="cursor-pointer"
                  onClick={() => inviteToStage(participant.value)}
                >
                  <Send className="cursor-pointer hidden group-hover:block text-inherit h-4 w-4 mx-2" />
                </span>
              </TooltipComponent>
            )}
          </div>
        ) : (
          <div className={"w-full flex justify-between items-center px-2"}>
            {participant.label}
          </div>
        )}
      </div>
    ));
  };

  const renderAllParticipants = () => {
    return (
      <>
        {filteredStageParticipants?.map((participant) => (
          <div className="flex items-center p-1.5 rounded-lg hover:bg-accent/50" key={participant.userId}>
            <div className="flex items-center gap-2 w-4/5">
              <Avatar className="h-7 w-7">
                <AvatarImage src={participant?.avatar} />
                <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px]">{(participant.userId || '').slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <TruncatedTooltipText className="text-xs truncate" maxLength={15} text={toTitleCase(participant.userId)} />
              {hasAccess(role, "features", FEATURES.LOWER_HAND) ?
                <span className="cursor-pointer" onClick={() => lowerParticipantHand(participant.userId)}> {raisedHands.includes(participant.userId) && (
                  <Hand className={`h-5 w-5 text-yellow-500`} />)}</span> : <> {raisedHands.includes(participant.userId) && (
                    <Hand className={`h-5 w-5 text-yellow-500`} />)}</>}
            </div>
            {/* Make mic/camera icons clickable for stage participants, same as renderStageParticipants */}
            {hasModifyAVControlsAccess && hasRemoveParticipantAccess && hasPrivateMessageAccess ? (
              <div className="flex gap-1.5">
                <span
                  className={hasAudioIssue(participant) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                  onClick={hasAudioIssue(participant) ? undefined : () => toggleParticipantAudio(participant.userId)}
                >
                  {localMicActive(participant) ? (
                    <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue Detected" : "Mute"}>
                      <Mic className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue - Mic Off" : "Unmute"}>
                      <MicOff className="text-inherit h-4 w-4 mx-2" color="red" />
                    </TooltipComponent>
                  )}
                </span>
                <span
                  className={hasVideoIssue(participant) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                  onClick={hasVideoIssue(participant) ? undefined : () => toggleParticipantVideo(participant.userId)}
                >
                  {localCamActive(participant) ? (
                    <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue Detected" : "Off Camera"}>
                      <Camera className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue - Camera Off" : "On Camera"}>
                      <CameraOff
                        className="text-inherit h-4 w-4 mx-2"
                        color="red"
                      />
                    </TooltipComponent>
                  )}
                </span>
                {hasDeviceIssue(participant) && (
                  <TooltipComponent content="Audio or Video Connection Issue">
                    <AlertTriangle className="h-4 w-4 text-red-500 mx-2" />
                  </TooltipComponent>
                )}
                {!hasDeviceIssue(participant) && (
                  <>
                    {stageOwner === participant.userId ? (
                      <Crown className="h-4 w-4 text-amber-400 mx-2" />
                    ) : (
                      <div className="text-inherit h-4 w-4 mx-2" />
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-end w-1/3">
                <span className={hasDeviceIssue(participant) ? "opacity-50" : ""}>
                  {localMicActive(participant) ? (
                    <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue Detected" : "Mic On"}>
                      <Mic className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={hasAudioIssue(participant) ? "Audio Issue - Mic Off" : "Mic Off"}>
                      <MicOff className="text-inherit h-4 w-4 mx-2" color="red" />
                    </TooltipComponent>
                  )}
                </span>
                <span className={hasDeviceIssue(participant) ? "opacity-50" : ""}>
                  {localCamActive(participant) ? (
                    <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue Detected" : "Camera On"}>
                      <Camera className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={hasVideoIssue(participant) ? "Video Issue - Camera Off" : "Camera Off"}>
                      <CameraOff
                        className="text-inherit h-4 w-4 mx-2"
                        color="red"
                      />
                    </TooltipComponent>
                  )}
                </span>
                {hasDeviceIssue(participant) && (
                  <TooltipComponent content="Audio or Video Connection Issue">
                    <AlertTriangle className="h-4 w-4 text-red-500 mx-2" />
                  </TooltipComponent>
                )}
                {!hasDeviceIssue(participant) && (
                  <span>
                    {stageOwner === participant.userId ? (
                      <Crown className="h-4 w-4 text-amber-400 mx-2" />
                    ) : (
                      <div className="text-inherit h-4 w-4 mx-2" />
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
        {participants?.map((participant) => (
          <div className="flex items-center p-1.5 rounded-lg hover:bg-accent/50" key={participant.value}>
            <div className="flex items-center gap-2 w-full">
              <Avatar className="h-7 w-7">
                <AvatarImage src={participant?.avatar} />
                <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px]">{(participant.value || participant.label || '').slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <TruncatedTooltipText
                className="text-xs truncate"
                maxLength={15}
                text={toTitleCase(participant.label || participant.value)}
              />
              {hasAccess(role, "features", FEATURES.LOWER_HAND) ? (
                <span
                  className="cursor-pointer"
                  onClick={() => lowerParticipantHand(participant.userId)}
                >
                  {" "}
                  {raisedHands.includes(participant.userId) && (
                    <Hand className={`h-5 w-5 text-yellow-500`} />
                  )}
                </span>
              ) : (
                <>
                  {" "}
                  {raisedHands.includes(participant.userId) && (
                    <Hand className={`h-5 w-5 text-yellow-500`} />
                  )}
                </>
              )}
            </div>
            {hasModifyAVControlsAccess ||
            hasRemoveParticipantAccess ||
            hasPrivateMessageAccess ? (
              <div className="flex gap-1.5">
                <span
                  className="cursor-pointer"
                  onClick={() => toggleParticipantAudio(participant.value)}
                >
                  {localMicActive(participant) ? (
                    <TooltipComponent content={"Mute"}>
                      <Mic className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={"Unmute"}>
                      <MicOff
                        className="text-inherit h-4 w-4 mx-2"
                        color="red"
                      />
                    </TooltipComponent>
                  )}
                </span>
                <span
                  className="cursor-pointer"
                  onClick={() => toggleParticipantVideo(participant.value)}
                >
                  {localCamActive(participant) ? (
                    <TooltipComponent content={"Off Camera"}>
                      <Camera className="text-inherit h-4 w-4 mx-2" />
                    </TooltipComponent>
                  ) : (
                    <TooltipComponent content={"On Camera"}>
                      <CameraOff
                        className="text-inherit h-4 w-4 mx-2"
                        color="red"
                      />
                    </TooltipComponent>
                  )}
                </span>
                {stageOwner === participant.userId ? (
                  <Crown className="h-4 w-4 text-amber-400 mx-2" />
                ) : (
                  <div className="text-inherit h-4 w-4 mx-2" />
                )}
              </div>
            ) : (
              <div className="flex items-center justify-end w-1/3">
                <span>
                  <MicOff className="text-inherit h-4 w-4 mx-2" color="red" />
                </span>
                <span>
                <CameraOff className="text-inherit h-4 w-4 mx-2" color="red" />
                </span>
                <span>
                  {stageOwner === participant.userId ? (
                    <Crown className="h-4 w-4 text-amber-400 mx-2" />
                  ) : (
                    <div className="text-inherit h-4 w-4 mx-2" />
                  )}
                </span>
              </div>
            )}
          </div>
        ))}
      </>
    );
  };

  return (
    <div className="overflow-y-auto max-h-[calc(100vh-200px)]">
      {mode === "HYBRID" && (
        <>
          {!!filteredStageParticipants ?.length && (
            <div
            >
              {`Stage Participants (${stageParticipantCount})`}
              {renderStageParticipants()}
            </div>
          )}
          {!!participants?.length && (
            <div
            >
              {`Other Participants (${otherParticipantCount})`}
              {renderOtherParticipants()}
            </div>
          )}
        </>
      )}
      {mode === "CLASS" && (
        <>{renderAllParticipants()}</>
      )}

      {mode === "LIVE" && (
        <>{renderAllParticipants()}</>
      )}

    </div>
  );
}