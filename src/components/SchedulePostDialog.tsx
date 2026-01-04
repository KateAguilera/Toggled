import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import { Calendar as CalendarIcon, Clock, Loader2, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ScheduledPost {
  id: string;
  platform: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  error_message: string | null;
}

interface SchedulePostDialogProps {
  contentId: string;
  contentType: "static" | "carousel" | "video";
  isVideo?: boolean;
}

const PLATFORMS = ["Instagram", "Facebook", "LinkedIn"];

export function SchedulePostDialog({ contentId, contentType, isVideo = false }: SchedulePostDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { currentWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState("12:00");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      fetchScheduledPosts();
    }
  }, [open]);

  const fetchScheduledPosts = async () => {
    try {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select("*")
        .eq("generated_content_id", contentId)
        .order("scheduled_date", { ascending: true })
        .order("scheduled_time", { ascending: true });

      if (error) throw error;
      setScheduledPosts(data || []);
    } catch (error: any) {
      console.error("Error fetching scheduled posts:", error);
    }
  };

  const handleSchedule = async () => {
    if (!user || !currentWorkspace || !date || selectedPlatforms.length === 0) {
      toast({ title: "Error", description: "Please select at least one platform and a date", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const schedules = selectedPlatforms.map((platform) => ({
        user_id: user.id,
        workspace_id: currentWorkspace.id,
        generated_content_id: contentId,
        platform,
        scheduled_date: format(date, "yyyy-MM-dd"),
        scheduled_time: time,
        status: "scheduled",
      }));

      const { error } = await supabase.from("scheduled_posts").insert(schedules);

      if (error) throw error;

      toast({ title: "Success", description: "Post scheduled successfully!" });
      setSelectedPlatforms([]);
      fetchScheduledPosts();
    } catch (error: any) {
      console.error("Error scheduling post:", error);
      toast({ title: "Error", description: "Failed to schedule post", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (scheduleId: string) => {
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .delete()
        .eq("id", scheduleId);

      if (error) throw error;

      toast({ title: "Success", description: "Schedule deleted" });
      fetchScheduledPosts();
    } catch (error: any) {
      console.error("Error deleting schedule:", error);
      toast({ title: "Error", description: "Failed to delete schedule", variant: "destructive" });
    }
  };

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
    );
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <CalendarIcon className="h-4 w-4 mr-2" />
          Schedule Post
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule Post</DialogTitle>
          <DialogDescription>
            Choose platforms, date, and time to automatically post your content
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Platform Selection */}
          <div className="space-y-3">
            <Label>Select Platforms *</Label>
            <div className="space-y-2">
              {PLATFORMS.map((platform) => (
                <div key={platform} className="flex items-center space-x-2">
                  <Checkbox
                    id={platform}
                    checked={selectedPlatforms.includes(platform)}
                    onCheckedChange={() => togglePlatform(platform)}
                  />
                  <Label htmlFor={platform} className="cursor-pointer font-normal">
                    {platform}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Date Selection */}
          <div className="space-y-3">
            <Label>Select Date *</Label>
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
              className={cn("rounded-md border pointer-events-auto")}
            />
          </div>

          {/* Time Selection */}
          <div className="space-y-3">
            <Label htmlFor="time">Select Time *</Label>
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger id="time">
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

          <Button
            onClick={handleSchedule}
            disabled={loading || selectedPlatforms.length === 0 || !date}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              "Schedule Post"
            )}
          </Button>

          {/* Scheduled Posts List */}
          {scheduledPosts.length > 0 && (
            <div className="space-y-3 pt-6 border-t">
              <Label>Upcoming Schedules</Label>
              <div className="space-y-2">
                {scheduledPosts.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{schedule.platform}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(schedule.scheduled_date), "MMM dd, yyyy")} at {schedule.scheduled_time}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full",
                            schedule.status === "scheduled" && "bg-blue-100 text-blue-700",
                            schedule.status === "sent" && "bg-green-100 text-green-700",
                            schedule.status === "failed" && "bg-red-100 text-red-700"
                          )}
                        >
                          {schedule.status}
                        </span>
                        {schedule.error_message && (
                          <span className="text-xs text-red-600">{schedule.error_message}</span>
                        )}
                      </div>
                    </div>
                    {schedule.status === "scheduled" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(schedule.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
