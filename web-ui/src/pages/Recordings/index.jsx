"use client";

import {
  PlayIcon,
  ChatBubbleIcon,
  CheckCircledIcon,
  CrossCircledIcon,
} from "@radix-ui/react-icons";
import { Button } from "../../shadcn/components/ui/button";
import { Input } from "../../shadcn/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../shadcn/components/ui/table";
import { HeartPulse } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../../shadcn/components/ui/pagination";
import { useEffect, useState,useRef } from "react";
import { Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import dayjs from "dayjs";
import duration from "dayjs/plugin/duration";
import { getSessionsByParticipant, getSessionsByUser, searchRecordings } from "../../api/recordings"; // TO DO remove unnecessary apis
import { formatDate } from "src/utils/Helpers";

// Extend dayjs with the duration plugin
dayjs.extend(duration);

const formatDuration = (start, end) => {
  if (start == null || end == null) return null;
  const startTime = dayjs.unix(start);
  const endTime = dayjs.unix(end);
  const durationInMilliseconds = endTime.diff(startTime);
  const durationObj = dayjs.duration(durationInMilliseconds);
  return `${durationObj.hours()} hours, ${durationObj.minutes()} minutes, ${durationObj.seconds()} seconds`;
};

let allRecordings = [];
const filterRecordingsLimit=100
export default function Recordings() {
  const [recordings, setRecordings] = useState([]);
  const [activePage, setActivePage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [nextKey, setNextKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState(""); // State for the input value
  const [noOfPages,setNoOfPages]=useState()
  const debounceTimeout = useRef(null);
  const navigate = useNavigate();
  const openURLInNewTab = (sessionDetails) => {
    navigate(`/play-recording?sessionId=${sessionDetails.sessionId}&sessionType=${sessionDetails.sessionType}`);
  };

  const getPaginationArray = () => {
    const pages = [];
    for (let i = 1; i <= noOfPages; i++) {
      pages.push(i);
    }
    return pages;
  };
  
  const paginateArray = (pageNumber, itemsPerPage) => {
    const startIndex = (pageNumber - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, allRecordings.length);

    const paginatedItems = [];
    for (let i = startIndex; i < endIndex; i++) {
      paginatedItems.push(allRecordings[i]);
    }
    return paginatedItems;
  };

  const fetchRecordings = async () => {
    try {
      setIsLoading(true);
      const [response, participantResponse] = await Promise.all([
        getSessionsByUser(),
        getSessionsByParticipant()
      ]);
      allRecordings = [...response.result, ...participantResponse.result];
      // allRecordings = recordingSessions;
      const sortedRecordings = sortRecordings(allRecordings)

      allRecordings = sortedRecordings;
      setNoOfPages(Math.ceil(allRecordings?.length / 10))
      setIsLoading(false);
      setRecordings(paginateArray(1, 10));
    } catch (error) {
      console.error("Error fetching recordings:", error);
    }
  };
  const fetchNextPage = () => {
    if (activePage < noOfPages) {
      setActivePage((prevPage) => prevPage + 1);
    }
  };

  const fetchPreviousPage = () => {
    if (activePage > 1) {
      setActivePage((prevPage) => prevPage - 1);
    }
  };
  useEffect(() => {
    const pagedRecordings = paginateArray(activePage, 10);
    setRecordings(pagedRecordings);
  }, [activePage]);

  useEffect(() => {
    fetchRecordings();
  }, []);

  const handleSearchInput = (query) => {
    setSearchQuery(query); // Update the state with the input value

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(async () => {
      try {
        if (!query || query.trim() === "" || query.trim().length < 3) {
          fetchRecordings(); // Call default fetch when query is cleared
          return;
        }
        setIsLoading(true); // Show loading state
        
        const { result } = await searchRecordings(query, filterRecordingsLimit)

        const filtered = result.sessions ? result.sessions : [];
        const sortedRecordings = sortRecordings(filtered)
        allRecordings = [...sortedRecordings]
        setNoOfPages(Math.ceil(filtered?.length / 10));
        setRecordings(paginateArray(1, 10));
        setNextKey(result?.lastEvaluatedKey || null);
        setActivePage(1);
      } catch (error) {
        console.error("Error searching sessions:", error);
      } finally {
        setIsLoading(false); // Hide loading state
      }
    }, 500); // 500ms debounce delay
  };

  const loadMore = async () => {
    if (!nextKey || !searchQuery.trim()) return;
    setIsLoading(true);
    try {
      const { result } = await searchRecordings(searchQuery, filterRecordingsLimit, nextKey)
      const newSessions = result?.sessions?.filter((r) => r.isSessionRecorded) || [];
      const updatedList = [...allRecordings, ...newSessions];
      const sortedRecordings = sortRecordings(updatedList)
      allRecordings = [...sortedRecordings]
      setNoOfPages(Math.ceil(updatedList.length / 10));
      setRecordings(paginateArray(1, 10));
      setNextKey(result?.lastEvaluatedKey || null);
    } catch (err) {
      console.error("Load more error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  function sortRecordings(recordings) {
    const sortedRecordings = recordings.filter(rec => rec.isSessionRecorded === true).slice().sort((a, b) => {
      const startTimeA = new Date(a.startTime);
      const startTimeB = new Date(b.startTime);
      return startTimeA < startTimeB ? 1 : -1;
    });

    return sortedRecordings;
  }

  return (
    <>
      <div className="w-full items-center justify-center px-12 py-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm space-y-4 mx-auto">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-gray-900">
              Completed Sessions ({allRecordings?.length || 0})
            </h2>
            <p className="text-sm text-gray-500">
              You can find your completed sessions here.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-2 sm:space-y-0">
            <Input
              type="text"
              placeholder="Search sessions..."
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              className="flex-1"
            />
            {nextKey && (
              <Button onClick={loadMore} disabled={isLoading} className="sm:w-auto w-full">
                {isLoading ? "Loading..." : "Load More"}
              </Button>
            )}
          </div>
        </div>
        {isLoading ? (
          <div className="grid py-4">
            <div className="flex w-full shrink-0 items-center justify-center rounded-md border border-dashed p-6">
              <div className="mx-auto flex max-w-[800px] flex-col items-center justify-center text-center">
                <Radio size={64} />
                <h3 className="mt-4 text-lg font-semibold">
                  {"Loading sessions"}
                </h3>
              </div>
            </div>
          </div>
        ) : allRecordings ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Start Time</TableHead>
                  <TableHead>End Time</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Masterclass/Broadcast</TableHead>
                  {/* <TableHead>Stream health</TableHead>
                  <TableHead>Chat</TableHead> */}
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recordings &&
                  recordings.map((video, index) => (
                    <TableRow key={index}>
                      <TableCell>{video?.insights?.title || "Untitled"}</TableCell>
                      <TableCell>{formatDate(video.startTime)}</TableCell>
                      <TableCell>
                        {video.endTime ? formatDate(video.endTime) : ""}
                      </TableCell>
                      <TableCell>
                        {formatDuration(video.startTime, video.endTime)}
                      </TableCell>
                      <TableCell>
                      {video.sessionType !== "LiveClass" ? (
                          <span>Masterclass</span>
                        ) : (
                          <span>Broadcast</span>
                        )}
                      </TableCell>
                      {/* <TableHead>
                        <Button
                          variant="link"
                          role="combobox"
                          onClick={() => console.log("stream health")}
                        >
                          <HeartPulse className="h-8 w-8 shrink-0" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button
                          variant="link"
                          role="combobox"
                          onClick={() => console.log("chat")}
                        >
                          <ChatBubbleIcon className="h-8 w-8 shrink-0" />
                        </Button>
                      </TableHead> */}
                      <TableHead className="text-right">
                        {video.endTime ? (
                          <Button
                            variant="link"
                            role="combobox"
                            onClick={() => openURLInNewTab(video)}
                          >
                            <PlayIcon className="h-8 w-8 shrink-0" />
                          </Button>
                        ) : (
                          <Badge
                            variant="withIconDestructive"
                            icon={<Radio size={14} />}
                            className="cursor-pointer"
                          >
                            LIVE
                          </Badge>
                        )}
                      </TableHead>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
              <Pagination className="mt-4">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      size="sm"
                      onClick={fetchPreviousPage}
                      disabled={activePage === 1}
                      className={activePage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>

                  {getPaginationArray().map((pageNumber) => (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        size="sm"
                        isActive={activePage === pageNumber}
                        onClick={() => setActivePage(pageNumber)}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  <PaginationItem>
                    <PaginationNext
                      size="sm"
                      onClick={fetchNextPage}
                      disabled={activePage === noOfPages}
                      className={activePage === noOfPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
          </>
        ) : (
          <div className="grid py-4">
            <div className="flex w-full shrink-0 items-center justify-center rounded-md border border-dashed p-6">
              <div className="mx-auto flex max-w-[800px] flex-col items-center justify-center text-center">
                <Radio size={64} />
                <h3 className="mt-4 text-lg font-semibold">
                  {"No completed sessions"}
                </h3>
                <p className="mb-4 mt-2 text-sm text-muted-foreground">
                  {
                    "Currently, there are no completed sessions. Check back later for updates and stay tuned for future sessions."
                  }
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
