import { useState } from "react";
import { MessageSquare } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type FeedbackButtonProps = {
  triggerClassName?: string;
};

export function FeedbackButton({ triggerClassName = "ch-nav-theme-btn" }: FeedbackButtonProps) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  function handleSend() {
    if (!feedback.trim()) return;
    setSending(true);
    console.log("[Feedback]", feedback.trim());
    setSending(false);
    setFeedback("");
    setOpen(false);
    toast({ title: "Thanks for your feedback!" });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(triggerClassName)}
        aria-label="Give feedback"
      >
        <MessageSquare className="h-3.5 w-3.5" strokeWidth={2.25} />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm border-[#cac8ce]/80 bg-[#DDDCDD] dark:border-[#6b677a]/80 dark:bg-[#575464]">
          <DialogHeader>
            <DialogTitle>Give feedback</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="What's on your mind? A bug, a suggestion, anything..."
            className="min-h-[120px] resize-none text-sm"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSend();
            }}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={!feedback.trim() || sending}
            >
              Send
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
