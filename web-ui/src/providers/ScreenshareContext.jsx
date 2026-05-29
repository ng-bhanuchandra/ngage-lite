import React, { createContext, useMemo, useContext } from "react";
import useScreenshareStage from "../hooks/useScreenshare";
import { StageContext } from "./StageContext";

const ScreenShareContext = createContext({
  publishScreenshare: undefined,
  screenshareStageJoined: undefined,
  unpublishScreenshare: undefined,
});

function ScreenShareProvider({ children }) {
  const { 
    publishScreenshare, 
    screenshareStageJoined, 
    unpublishScreenshare,
    screenshareReady,
    screenshareAnnotationModeRef
  } = useScreenshareStage();
  const { localParticipant } = useContext(StageContext);

  const value = useMemo(
    () => ({
      publishScreenshare,
      screenshareStageJoined,
      unpublishScreenshare,
      screenshareReady,
      screenshareAnnotationModeRef,
      localParticipant,
    }),
    [
      publishScreenshare,
      screenshareStageJoined,
      unpublishScreenshare,
      screenshareReady,
      screenshareAnnotationModeRef,
      localParticipant,
    ]
  );

  return (
    <ScreenShareContext.Provider value={value}>
      {children}
    </ScreenShareContext.Provider>
  );
}

export default ScreenShareProvider;
export { ScreenShareContext };