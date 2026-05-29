import { createContext, useCallback, useEffect, useState } from 'react';
import useLocalStorage from 'src/hooks/useLocalStorage';
import { extractShortSessionIdFromWindow } from 'src/utils/Helpers';

export const defaultPoll = {
  question: '',
  options: [
    { id: 1, value: '', votes: 0, selected: false },
    { id: 2, value: '', votes: 0, selected: false },
  ],
  duration: 15,
  totalVotes: 0,
  title: '',
  description: '',
  id: '',
  status: '',
  createdAt: new Date().toISOString(),
  selectedBy: [], 
};

const PollContext = createContext({
    pollsData: { polls: [], lastSessionKey: '' },
    updatePollData: (poll) => { },
    getPollById: () => { },
    removePollById: (pollId) => { },
    clearPolls: () => { },
    isAnyPollActive: false,
});

function PollProvider({ children }) {
  const sessionId = extractShortSessionIdFromWindow();
  const storageKey = `pollsData`;

  // Use localStorage for pollsData
  const [pollsData, setPollsData] = useLocalStorage(storageKey, { polls: [], lastSessionKey: sessionId });

  // Auto-clear polls if session changes
  useEffect(() => {
    const lastSessionId = pollsData?.lastSessionKey;
    if (lastSessionId !== sessionId) {
      // Set new empty polls for this session
      setPollsData({ polls: [], lastSessionKey: sessionId });
    }
    
  }, [sessionId]);

  const updatePollData = useCallback(
    (poll) => {
      setPollsData((prev) => {
        if (!poll || !poll.id) return prev;
        const polls = Array.isArray(prev.polls) ? prev.polls : [];
        const idx = polls.findIndex((p) => p.id === poll.id);
        let newPolls;
        if (idx !== -1) {
          // Update existing poll
          newPolls = [...polls];
          newPolls[idx] = { ...newPolls[idx], ...poll };
        } else if (poll.prepend) {
          // Add new poll to start if prepend is true
          const { prepend, ...rest } = poll;
          newPolls = [{ ...defaultPoll, ...rest }, ...polls];
        } else {
          // Add new poll
          newPolls = [...polls, { ...defaultPoll, ...poll }];
        }
        return {
          ...prev,
          polls: newPolls,
          lastSessionKey: prev.lastSessionKey
        };
      });
    },
    []
  );

  const getPollById = useCallback(
    (id) => (Array.isArray(pollsData.polls) ? pollsData.polls.find((p) => p.id === id) : undefined),
    [pollsData]
  );

  // Remove a poll by id
  const removePollById = useCallback((id) => {
    setPollsData((prev) => {
      const updatedPolls = prev.polls.filter((p) => p.id !== id)
      return {
      ...prev,
      polls: updatedPolls,
    }});
  }, []);

  // Clear all polls in pollsData.polls
  const clearPolls = useCallback(() => {
    setPollsData((prev) => ({
      ...prev,
      polls: [],
    }));
  }, []);

  // Check if any poll is active in pollsData.polls
  const isAnyPollActive = Array.isArray(pollsData.polls)
    ? pollsData.polls.some((p) => p.status === 'active')
    : false;

    return (
        <PollContext.Provider value={{
            pollsData,
            updatePollData,
            getPollById,
            removePollById,
            clearPolls,
            isAnyPollActive
        }}>
            {children}
        </PollContext.Provider>
    );
}

export { PollContext, PollProvider };
