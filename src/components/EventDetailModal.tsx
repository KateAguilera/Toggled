import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, Loader2, Trash2, Instagram, Facebook, type LucideIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface EventDetailModalProps {
  event: any;
  open: boolean;
  onClose: () => void;
  onDelete: () => void;
  onUpdate: () => void;
  onStatusChange?: (newStatus: string) => void;
}

const PLATFORM_ICONS: Record<string, LucideIcon> = {
  Instagram: Instagram,
  Facebook: Facebook,
};

export function EventDetailModal({ event, open, onClose, onDelete, onUpdate, onStatusChange }: EventDetailModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editDate, setEditDate] = useState(format(event.start, "yyyy-MM-dd"));
  const [editTime, setEditTime] = useState(format(event.start, "HH:mm"));

  const scheduledPost = event.resource.scheduledPost;
  const brand = event.resource.brand;
  const content = event.resource.content;
  const PlatformIcon = PLATFORM_ICONS[scheduledPost.platform] ?? Calendar;

  const handleUpdate = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .update({
          scheduled_date: editDate,
          scheduled_time: editTime,
        })
        .eq("id", scheduledPost.id)
        .eq("user_id", user!.id);

      if (error) throw error;

      toast({ title: "Success", description: "Schedule updated successfully" });
      setEditing(false);
      onUpdate();
      onClose();
    } catch {
      toast({ title: "Error", description: "Failed to update schedule", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
        options.push(timeString);
      }
    }
    return options;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {PlatformIcon && <PlatformIcon className="h-5 w-5" />}
            Scheduled Post Details
          </DialogTitle>
          <DialogDescription>
            View and manage this scheduled post
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Brand & Status */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Brand</p>
              <p className="font-semibold">{brand?.brand_name || "Unknown"}</p>
            </div>
            <Badge
              className={cn(
                scheduledPost.status === "scheduled" && "bg-blue-500",
                scheduledPost.status === "sent" && "bg-green-500",
                scheduledPost.status === "failed" && "bg-red-500"
              )}
            >
              {scheduledPost.status}
            </Badge>
          </div>

          {/* Platform */}
          <div>
            <p className="text-sm text-muted-foreground mb-1">Platform</p>
            <div className="flex items-center gap-2">
              {PlatformIcon && <PlatformIcon className="h-4 w-4" />}
              <span className="font-medium">{scheduledPost.platform}</span>
            </div>
          </div>

          {/* Content Type */}
          <div>
            <p className="text-sm text-muted-foreground mb-1">Content Type</p>
            <Badge variant="outline">{scheduledPost.content_type}</Badge>
          </div>

          {/* Content Preview */}
          {content && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Preview</p>
              <div className="rounded-lg border p-4 bg-muted/20">
                {(content.generated_image_url || content.cover_image_url) && (
                  <img
                    src={content.generated_image_url || content.cover_image_url}
                    alt="Preview"
                    className="w-full max-w-xs rounded-lg mb-3"
                  />
                )}
                {(content.headline || content.ai_caption || content.caption) && (
                  <p className="text-sm line-clamp-3">
                    {content.headline || content.ai_caption || content.caption}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Date & Time */}
          {editing ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  min={format(new Date(), "yyyy-MM-dd")}
                />
              </div>
              <div>
                <Label htmlFor="edit-time">Time</Label>
                <Select value={editTime} onValueChange={setEditTime}>
                  <SelectTrigger id="edit-time">
                    <Clock className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {generateTimeOptions().map((timeOption) => (
                      <SelectItem key={timeOption} value={timeOption}>
                        {timeOption}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Date</p>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{format(event.start, "MMM dd, yyyy")}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Time</p>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{format(event.start, "HH:mm")}</span>
                </div>
              </div>
            </div>
          )}

          {/* Status Change */}
          {onStatusChange && (
            <div>
              <Label htmlFor="status">Change Status</Label>
              <Select 
                value={scheduledPost.status} 
                onValueChange={(value) => onStatusChange(value)}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Error Message */}
          {scheduledPost.error_message && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800">{scheduledPost.error_message}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-4 border-t">
            {scheduledPost.status === "scheduled" && (
              <>
                {editing ? (
                  <>
                    <Button onClick={handleUpdate} disabled={loading} className="flex-1">
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditing(false);
                        setEditDate(format(event.start, "yyyy-MM-dd"));
                        setEditTime(format(event.start, "HH:mm"));
                      }}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Button onClick={() => setEditing(true)} variant="outline" className="flex-1">
                      Edit Schedule
                    </Button>
                    <Button onClick={onDelete} variant="destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </>
                )}
              </>
            )}
            {scheduledPost.status !== "scheduled" && (
              <Button onClick={onClose} variant="outline" className="flex-1">
                Close
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
