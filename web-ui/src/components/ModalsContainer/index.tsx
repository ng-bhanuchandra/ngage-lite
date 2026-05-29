import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ReactNode } from "react";
import { X } from "lucide-react";

// Type for SimpleModal props
interface SimpleModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

// SimpleModal Component
function SimpleModal({ open, onClose, title, children }: SimpleModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md relative">
        <button className="absolute top-2 right-2" onClick={onClose}>
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-lg font-bold mb-4">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Type for ModalsContainer props
interface ModalsContainerProps {
  showWhiteboard: boolean;
  setShowWhiteboard: (value: boolean) => void;
  showDocs: boolean;
  setShowDocs: (value: boolean) => void;
  showPoll: boolean;
  setShowPoll: (value: boolean) => void;
  showCode: boolean;
  setShowCode: (value: boolean) => void;
  showQA: boolean;
  setShowQA: (value: boolean) => void;
  showReactions: boolean;
  setShowReactions: (value: boolean) => void;
  showBreakdown: boolean;
  setShowBreakdown: (value: boolean) => void;
  handleSendReaction: (emoji: string) => void;
}
export default function ModalsContainer({
  showWhiteboard,
  setShowWhiteboard,
  showDocs,
  setShowDocs,
  showPoll,
  setShowPoll,
  showCode,
  setShowCode,
  showQA,
  setShowQA,
  showReactions,
  setShowReactions,
  showBreakdown,
  setShowBreakdown,
  handleSendReaction,
}: ModalsContainerProps) {
  return (
    <>
      <SimpleModal open={showWhiteboard} onClose={() => setShowWhiteboard(false)} title="Whiteboard / PDF">
        <div className="flex flex-col gap-4">
          <input type="file" accept="application/pdf,image/*" className="block" />
          <div className="border rounded p-2 text-center text-muted-foreground h-48 flex items-center justify-center">
            Whiteboard area (collaborative drawing coming soon)
          </div>
          <Button onClick={() => toast.success("Whiteboard shared!")}>Share Whiteboard</Button>
        </div>
      </SimpleModal>

      <SimpleModal open={showDocs} onClose={() => setShowDocs(false)} title="Attach Document">
        <div className="flex flex-col gap-4">
          <input type="file" accept="application/pdf,.doc,.docx,.ppt,.pptx,image/*" className="block" />
          <Button onClick={() => toast.success("Document attached!")}>Attach</Button>
        </div>
      </SimpleModal>

      <SimpleModal open={showPoll} onClose={() => setShowPoll(false)} title="Push Poll / Quiz / Survey">
        <div className="flex flex-col gap-4">
          <input type="text" placeholder="Enter your question..." className="border rounded px-2 py-1" />
          <input type="text" placeholder="Option 1" className="border rounded px-2 py-1" />
          <input type="text" placeholder="Option 2" className="border rounded px-2 py-1" />
          <Button onClick={() => toast.success("Poll pushed!")}>Push Poll</Button>
        </div>
      </SimpleModal>

      <SimpleModal open={showCode} onClose={() => setShowCode(false)} title="Live Code / Collaborative Editor">
        <div className="flex flex-col gap-4">
          <div className="border rounded p-2 text-center text-muted-foreground">
            Live code/collaborative editor coming soon
          </div>
        </div>
      </SimpleModal>

      <SimpleModal open={showQA} onClose={() => setShowQA(false)} title="Q&A / Question Queue">
        <div className="flex flex-col gap-4">
          <div className="border rounded p-2 text-center text-muted-foreground">
            Q&A and question queue coming soon
          </div>
        </div>
      </SimpleModal>

      <SimpleModal open={showReactions} onClose={() => setShowReactions(false)} title="Send Reaction">
        <div className="flex gap-2 justify-center">
          {["👍", "👏", "😂", "😮", "❤️", "🎉"].map((emoji) => (
            <button key={emoji} className="text-2xl" onClick={() => handleSendReaction(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      </SimpleModal>
    </>
  );
}