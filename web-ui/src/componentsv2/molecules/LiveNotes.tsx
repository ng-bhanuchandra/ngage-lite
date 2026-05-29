"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/componentsv2/ui/textarea";
import { PlusCircle, Star, StarOff, Edit2, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
// import { MarkdownToolbar } from "@/componentsv2/molecules/MarkdownToolbar"

interface Note {
  id: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  timestamp: Date;
  lastEditedAt?: Date;
  isHighlighted?: boolean;
  isAIGenerated?: boolean;
}

interface LiveNotesProps {
  notes: Note[];
  onAddNote?: (content: string) => void;
  onEditNote?: (id: string, content: string) => void;
  onDeleteNote?: (id: string) => void;
  onHighlightNote?: (id: string) => void;
  isHost?: boolean;
  readOnly?: boolean;
}

export function LiveNotes({
  notes,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onHighlightNote,
  isHost = false,
  readOnly = false,
}: LiveNotesProps) {
  const [newNote, setNewNote] = React.useState("");
  const [editingNoteId, setEditingNoteId] = React.useState<string | null>(null);
  const [editContent, setEditContent] = React.useState("");
  const newNoteRef = React.useRef<HTMLTextAreaElement>(null);
  const editNoteRef = React.useRef<HTMLTextAreaElement>(null);

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (newNote.trim()) {
      onAddNote?.(newNote);
      setNewNote("");
    }
  };

  const handleStartEdit = (note: Note) => {
    setEditingNoteId(note.id);
    setEditContent(note.content);
  };

  const handleSaveEdit = (id: string) => {
    if (onEditNote && editContent.trim()) {
      onEditNote(id, editContent);
    }
    setEditingNoteId(null);
    setEditContent("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="shrink-0 px-4 py-2 border-b">
        <h3 className="text-lg font-semibold">Notes</h3>
        <p className="text-sm text-muted-foreground">
          {readOnly
            ? "Session notes and highlights"
            : "Collaborate on session notes in real-time"}
        </p>
      </div>

      <ScrollArea className="flex-1 h-[calc(100%-80px)]">
        <div className="p-4 space-y-4">
          {notes.map((note) => (
            <div
              key={note.id}
              className={cn(
                "group relative rounded-lg border transition-colors",
                note.isHighlighted && "bg-primary/5 border-primary/20",
                note.isAIGenerated &&
                  "bg-gradient-to-r from-purple-50/50 to-blue-50/50 border-purple-100 dark:from-purple-900/10 dark:to-blue-900/10 dark:border-purple-800/30 hover:from-purple-50/70 hover:to-blue-50/70 dark:hover:from-purple-900/20 dark:hover:to-blue-900/20"
              )}
            >
              <div
                className={cn(
                  "flex items-start justify-between gap-2",
                  note.isAIGenerated
                    ? "px-2.5 py-1.5 border-b border-purple-100/50 dark:border-purple-800/30"
                    : "px-3 py-2 border-b"
                )}
              >
                <div className="flex items-center gap-1.5">
                  <Avatar
                    className={cn(
                      "h-5 w-5",
                      note.isAIGenerated &&
                        "ring-1 ring-purple-200 dark:ring-purple-800"
                    )}
                  >
                    <AvatarImage src={note.author?.avatar} />
                    <AvatarFallback
                      className={cn(
                        "text-[10px]",
                        note.isAIGenerated &&
                          "bg-gradient-to-r from-purple-500 to-blue-500 text-white"
                      )}
                    >
                      {note.author?.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium flex items-center gap-1">
                    {note.author?.name}
                    {note.isAIGenerated && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] px-1 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 font-semibold">
                        <span className="h-1 w-1 rounded-full bg-purple-500 animate-pulse"></span>
                        AI
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {!!note?.timestamp && formatDistanceToNow(note?.timestamp, { addSuffix: true })}
                  </span>
                </div>

                {note.isHighlighted && (
                  <Star className="h-3.5 w-3.5 text-primary" />
                )}
              </div>

              {/* 
              <div
                className={cn(
                  "prose prose-sm max-w-none dark:prose-invert",
                  note.isAIGenerated ? "p-2.5 text-sm" : "p-3"
                )}
              >
                {note.content}
              </div>
              */}

              <div className={cn(
                  "prose prose-sm max-w-none dark:prose-invert",
                  note.isAIGenerated ? "p-2.5 text-sm" : "p-3"
                )}>
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                >
                  {note.content}
                </ReactMarkdown>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {!readOnly && (
        <div className="shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-3">
          <div className="space-y-2">
            {/* <MarkdownToolbar 
              textareaRef={newNoteRef}
              onFormatText={setNewNote}
            /> */}
            <Textarea
              ref={newNoteRef}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a note... (Supports Markdown)"
              className="min-h-[80px] text-sm"
            />
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">
                Supports Markdown formatting
              </span>
              <Button onClick={handleSubmitNote} className="gap-2">
                <PlusCircle className="h-4 w-4" />
                Add Note
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
