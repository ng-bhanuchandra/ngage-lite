import { useState, useCallback, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { updateScheduledMeeting } from 'src/api/scheduledMeetings'
import { enableStageBroadcast, startSession } from 'src/api/session'
import { createStage } from 'src/api/stage'
import { useAuth } from 'src/providers/AuthTokenProvider'
import { UserSettingsContext } from 'src/providers/UserSettingsContext'


interface UseStartLiveClassOptions {
    recordStream?: boolean
    isStageBroadcast?: boolean
}

export const useStartLiveClass = (options: UseStartLiveClassOptions = {}) => {
    const { recordStream = false, isStageBroadcast = false } = options

    const { user } = useAuth()
    const navigate = useNavigate()
    const [isSubmitting, setIsSubmitting] = useState(false)

    const {
        setStageGroupId,
        setParticipantToken,
        setIsStageOwner,
        setSessionId,
        setSessionStartTime,
        sessionId,
        setParticipantId,
        setIngestEndpoint,
        setStreamKey,
    } = useContext(UserSettingsContext)


    const username = user?.name

    const handleStartLiveClass = useCallback(async (scheduledSessionId: string | null) => {
        setSessionId("") // resetting session id before start class
        setIsSubmitting(true)

        try {
            const userId = username
            const stageDataResult = await createStage({
                userId,
                attributes: {
                    username: userId,
                    "featured-channel-slot": "true",
                    isHost: "true",
                    created_timestamp: new Date().toISOString()
                },
            })

            if (!stageDataResult?.result) {
                throw new Error("Failed to create stage")
            }

            const { groupId, stage } = stageDataResult.result
            setStageGroupId(groupId)
            setParticipantToken(stage.token.token)
            setParticipantId(stage.token.participantId)
            setIsStageOwner(true)

            if (!sessionId) {
                const sessionResult = await startSession("LiveClass", groupId, null)
                if (!sessionResult?.result) {
                    throw new Error("Failed to start session")
                }

                const {
                    sessionId: newSessionId,
                    streamKey,
                    ingestEndpoint,
                } = sessionResult?.result

                // if (recordStream) {
                //     // await startRecording({ sessionId: newSessionId })
                // }

                setSessionId(newSessionId)
                setIngestEndpoint(ingestEndpoint)
                setStreamKey(streamKey)
                setSessionStartTime(new Date())
                if (newSessionId && scheduledSessionId) {
                  const payload = {
                    meetingId: scheduledSessionId,
                    status: "started",
                    sessionId: newSessionId,
                  };
                  await updateScheduledMeeting(payload);
                }
                if (isStageBroadcast) {
                    await enableStageBroadcast(newSessionId)
                }

                navigate(`/stagesession/${newSessionId}`, { state: { recordStream } })
            } else {
                navigate(`/stagesession/${sessionId}`)
                console.log("Session already started.")
            }
        } catch (error) {
            console.error("Error in handleStartLiveClass:", error)
            throw error // Re-throw so components can handle it if needed
        } finally {
            setIsSubmitting(false)
        }
    }, [
        navigate,
        sessionId,
        username,
        isStageBroadcast,
        recordStream,
        setStageGroupId,
        setParticipantToken,
        setIsStageOwner,
        setSessionId,
        setSessionStartTime,
        setParticipantId,
        setIngestEndpoint,
        setStreamKey
    ])

    return {
        handleStartLiveClass,
        isSubmitting
    }
}
