import React, { useContext, useState } from "react";
import {
    Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from "../../shadcn/components/ui/table";
import { Button } from "../../shadcn/components/ui/button";
import {
    ArrowUpAZ as ArrowUpAZIcon,
    ArrowDownAZ as ArrowDownAZIcon,
    Pencil,
    CircleX
} from "lucide-react";
import {
    deleteScheduledMeeting,
    updateScheduledMeeting,
    getScheduledMeetingsByHost
} from "../../api/scheduledMeetings";
import { useToast } from "../../shadcn/components/ui/use-toast";
import {
    Tooltip, TooltipContent, TooltipProvider, TooltipTrigger
} from "../../shadcn/components/ui/tooltip";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "../../shadcn/components/ui/dialog";
import { DialogContext } from "../../providers/ModalContext";
import { default as ConfirmationModal } from "../Logout";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
  } from "../../shadcn/components/ui/pagination";
  
import SessionInvitesList from "../InvitesList";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import { useNavigate } from "react-router-dom";
import { FEATURES, hasAccess } from "../../constants";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
dayjs.extend(timezone);

function UpcomingSessions({ sessions = [], onRowClick, onSessionsUpdated }) {
    const [sortDirection, setSortDirection] = useState("asc");
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [showInvitesDialog, setShowInvitesDialog] = useState(false);
    const { openDialog, closeDialog } = useContext(DialogContext);
    const [selectedSession, setSelectedSession] = useState(null);
    const { toast } = useToast();
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const { role } = useContext(UserSettingsContext);
  
    const canCreateSchedule = hasAccess(
      role,
      "features",
      FEATURES.CREATE_SCHEDULE
    );

    const handleSort = () => {
        setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    };

    const sortedSessions = [...sessions]
        .sort((a, b) => {
            const aTime = dayjs(a.startTime);
            const bTime = dayjs(b.startTime);
            return sortDirection === "asc" ? aTime.diff(bTime) : bTime.diff(aTime);
        });

    const totalItems = sortedSessions.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginatedSessions = sortedSessions.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const refreshSessions = async () => {
        if (onSessionsUpdated) {
            onSessionsUpdated();
        } else {
            try {
                setLoading(true);
                await getScheduledMeetingsByHost();
            } catch (error) {
                console.error("Failed to refresh sessions:", error);
            } finally {
                setLoading(false);
            }
        }
    };



    const handleConfirmDelete = (session) => {
        setSelectedSession(session);
        // Replace with dialog approach from Meeting component
        openDialog({
            header: "Delete Meeting",
            description: `Are you sure you want to delete "${selectedSession?.topic}"? This action cannot be undone.`,
            content: (
                <ConfirmationModal onCancel={closeDialog} onConfirm={handleDeleteSession} />    
            ),
        });
    };

    const handleDeleteSession = async () => {
        setLoading(true);
        try {
            await deleteScheduledMeeting(selectedSession.id);
            toast({
                title: "Session cancelled",
                description: "The session has been successfully cancelled.",
            });
            await refreshSessions();
            closeDialog();
        } catch (error) {
            toast({
                title: "Failed to cancel session",
                description: "There was an error cancelling the session. Please try again.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    /* const handleViewInvites = (session) => {
        setSelectedSession(session);
        setShowInvitesDialog(true);
    }; */


    const handleEditSession = (session) => {
        navigate('/schedule-session', { state: { meetingDetails: session } });
    };


   /*  const handleEditInvite = async (newEmail, index) => {
        if (!selectedSession) return;
        const participants = selectedSession.participants || [];
        const updatedParticipants = [...participants];
        updatedParticipants[index] = newEmail;
        try {
          await updateScheduledMeeting({
            meetingId: selectedSession.id,
            participants: updatedParticipants,
          });
          toast({
            title: "Participant updated",
            description: "The participant has been successfully updated.",
          });
          setSelectedSession({
            ...selectedSession,
            participants: updatedParticipants,
          });
          await refreshSessions(); // This will trigger a re-fetch
          setShowInvitesDialog(false); // Close the dialog after successful update
        } catch (error) {
          toast({
            title: "Failed to update participant",
            description: "There was an error updating the participant.",
            variant: "destructive",
          });
        }
      };
      
      const handleRemoveInvite = async (email, index) => {
        if (!selectedSession) return;
        const participants = selectedSession.participants || [];
        const updatedParticipants = participants.filter((_, i) => i !== index);
        try {
          await updateScheduledMeeting({
            meetingId: selectedSession.id,
            participants: updatedParticipants,
          });
          toast({
            title: "Participant removed",
            description: "The participant has been successfully removed.",
          });
          setSelectedSession({
            ...selectedSession,
            participants: updatedParticipants,
          });
          await refreshSessions(); // This will trigger a re-fetch
          setShowInvitesDialog(false); // Close the dialog after successful update
        } catch (error) {
          toast({
            title: "Failed to remove participant",
            description: "There was an error removing the participant.",
            variant: "destructive",
          });
        }
      };    */
      
    const SortIndicator = () => (
        <span className="inline-flex w-4 ml-1">
            {sortDirection === "asc"
                ? <ArrowUpAZIcon className="h-4 w-4" />
                : <ArrowDownAZIcon className="h-4 w-4" />}
        </span>
    );

    return (
        <div className="space-y-4">
            <div className="w-full overflow-auto">
                <Table className="w-full">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/4">Topic</TableHead>
                            <TableHead onClick={handleSort} className="cursor-pointer w-1/4">
                                <div className="flex items-center">
                                    <span>Date & Time</span>
                                    <SortIndicator />
                                </div>
                            </TableHead>
                            <TableHead className="w-1/6">Duration</TableHead>
                            <TableHead className="w-1/4">Invite List</TableHead>
                            <TableHead className="w-1/6">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedSessions.length > 0 ? (
                            paginatedSessions.map((session) => {
                                const participants = session.participants || [];

                                return (
                                    <TableRow key={session.id}>
                                        <TableCell className="font-medium">
                                            <span
                                                className="text-blue-600 hover:underline cursor-pointer"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onRowClick?.(session);
                                                  }}
                                            >
                                                {session.topic}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                <span>
                                                    {dayjs(session.startTime).format("DD MMM YYYY, h:mm A")}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{session.sessionDuration} minutes</TableCell>
                                        <TableCell>
                                            <div className="flex justify-between items-start">
                                                <div className="flex flex-col">
                                                    {session.isHost ? <>{participants.length > 0 ? (
                                                        <>{participants.slice(0, 2).map((email, idx) => (
                                                            <span key={idx} className="text-sm">{email}</span>
                                                        ))}
                                                        {participants.length > 2 && (
                                                            <TooltipProvider>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Button variant="ghost" size="sm" className="h-6 w-6 mx-2">
                                                                            More...
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <div className="max-w-xs">
                                                                            <p className="font-semibold mb-1">All Participants:</p>
                                                                            <ul className="list-disc pl-4">
                                                                                {participants.map((p, i) => (
                                                                                    <li key={i}>{p}</li>
                                                                                ))}
                                                                            </ul>
                                                                        </div>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        )}</>
                                                    ) : (
                                                        <span className="text-muted-foreground">No participants</span>
                                                    )}</>: <>{session.topic} <br/>by {session.host}</>}
                                                </div>
                                                {/* <div className="flex items-center space-x-1">
                                                    {participants.length > 2 && (
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                                                        More...
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <div className="max-w-xs">
                                                                        <p className="font-semibold mb-1">All Participants:</p>
                                                                        <ul className="list-disc pl-4">
                                                                            {participants.map((p, i) => (
                                                                                <li key={i}>{p}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    )}
                                                    {participants.length > 0 && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 p-0 flex items-center"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleViewInvites(session);
                                                            }}
                                                        >
                                                            <EllipsisVertical className="h-4 w-4 mr-1" />
                                                            <span className="text-xs">{participants.length}</span>
                                                        </Button>
                                                    )}
                                                </div> */}
                                            </div>
                                        </TableCell>
                                        {session.isHost ? (
                                            <TableCell>
                                                <div className="flex space-x-2">

                                                    {canCreateSchedule && <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleEditSession(session);
                                                        }}
                                                        className="w-8 h-8 p-0"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>}

                                                    {canCreateSchedule && <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={(e) => {
                                                            e.stopPropagation();

                                                            handleConfirmDelete(session);
                                                        }}
                                                        className="w-8 h-8 p-0"
                                                    >
                                                        <CircleX className="h-4 w-4" />
                                                    </Button>}
                                                </div>
                                            </TableCell>)
                                            : (
                                            <TableCell className="font-medium">
                                                <span
                                                className="text-blue-600 hover:underline cursor-pointer"
                                                onClick={() => onRowClick?.(session)}
                                                >
                                                {"Join"}
                                                </span>
                                            </TableCell>
                                            )}
                                    </TableRow>
                                );
                            })
                        ) : (
                           <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 border border-dashed rounded-md">
                                    <p className="text-muted-foreground">
                                     {"You don't have any upcoming sessions scheduled."}   
                                    </p>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            {sortedSessions.length > 0 && (
                <Pagination className="mt-4">
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious
                                onClick={() => setCurrentPage(currentPage > 1 ? currentPage - 1 : 1)}
                                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                            />
                        </PaginationItem>

                        {[...Array(totalPages)].map((_, i) => (
                            <PaginationItem key={i + 1}>
                                <PaginationLink
                                    onClick={() => setCurrentPage(i + 1)}
                                    isActive={currentPage === i + 1}
                                >
                                    {i + 1}
                                </PaginationLink>
                            </PaginationItem>
                        ))}

                        <PaginationItem>
                            <PaginationNext
                                onClick={() => setCurrentPage(currentPage < totalPages ? currentPage + 1 : totalPages)}
                                className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
            )}
            <Dialog open={showInvitesDialog} onOpenChange={setShowInvitesDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {selectedSession?.topic} - Manage Participants
                        </DialogTitle>
                    </DialogHeader>
                    <SessionInvitesList
                        invites={selectedSession?.participants || []}
                       /*  onEditInvite={handleEditInvite}
                        onRemoveInvite={handleRemoveInvite} */
                        onClose={() => setShowInvitesDialog(false)}
                        refreshSessions={refreshSessions} // Pass the refresh function
                    />
                </DialogContent>
            </Dialog>

        </div>
    );
}

export default UpcomingSessions;
