import PropTypes from "prop-types";
import Video from "../StageVideo";

const TeacherMainView = ({
  teacherParticipant,
  participants,
  isStageOwner,
  containerRef,
}) => {
  // Ensure participants is an array
  const participantsList = participants || [];

  // Filter out teacher from other participants
  const teacherUserId = teacherParticipant?.userId;
  const teacherId = teacherParticipant?.id;

  const otherParticipants = participantsList.filter(
    participant => 
      participant.userId !== teacherUserId && 
      participant.id !== teacherId
  );

  return (
    <div className="w-full h-full flex flex-col">
      {/* Top Section - Participant Tiles with Pagination */}
      {/* <div className="h-24 flex-shrink-0 p-4">
        <ParticipantPagination
          participants={otherParticipants}
          isStageOwner={isStageOwner}
          height="h-19"
          showPaginationButtons={true}
        />
      </div> */}

      {/* Bottom/Center Section - Teacher Video */}
      <div
        className="flex-1 pb-1 px-1 min-h-0 flex items-center justify-center h-full w-full"
        ref={containerRef}
      >
        {teacherParticipant ? (
            <Video
              participant={teacherParticipant}
              streamsToDisplay={teacherParticipant?.streams || []}
              username={teacherParticipant?.userId ?? "Teacher"}
              isHost={true}
              participantSize={1}
              showOverlay={false}
              className={"h-full w-full rounded-sm"}
              mainDivClassName={
                "h-full w-full flex items-center justify-center"
              }
              subDivClassName={"h-full w-full flex items-center justify-center"}
            />
        ) : (
          <div className="w-full h-full flex items-center justify-center rounded-md sm:rounded-lg bg-zinc-800/20 border-2 border-dashed border-white/10">
            <div className="text-center px-3 py-4 sm:px-4 sm:py-6">
              <div className="text-base sm:text-lg md:text-xl mb-2 text-white/50">
                No teacher connected
              </div>
              <div className="text-xs sm:text-sm text-white/30">
                Waiting for the teacher to join...
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherMainView;

TeacherMainView.propTypes = {
  teacherParticipant: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    userId: PropTypes.string,
    streams: PropTypes.array,
    attributes: PropTypes.object,
  }),
  participants: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      userId: PropTypes.string,
      streams: PropTypes.array,
      attributes: PropTypes.object,
    })
  ),
  isStageOwner: PropTypes.bool,
  containerRef: PropTypes.oneOfType([
    PropTypes.func,
    PropTypes.shape({ current: PropTypes.any }),
  ]),
};

TeacherMainView.defaultProps = {
  teacherParticipant: null,
  participants: [],
  isStageOwner: false,
  containerRef: null,
};
