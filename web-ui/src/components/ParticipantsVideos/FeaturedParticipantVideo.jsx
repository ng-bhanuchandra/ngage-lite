import Video from "../StageVideo";


const Participant = ({ isInitializeComplete, participantInfo, width, height, activeScreenSharer }) => {
  if (!isInitializeComplete) return null;
  const { participant, streams, userId, id } = participantInfo;
  const username = userId ?? "Unknown";
  let streamsToDisplay = streams;
  return (
      <div key={participant?.id} style={{ width, height }} className="border border-slate-700">
      <Video
        className="w-full h-[65%] "
        //className="object-fill w-[100%] h-[100%]"
        participant={participantInfo}
        streamsToDisplay={streamsToDisplay}
        username={username}
      />
    </div>
  );
};

export default Participant;
