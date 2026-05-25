import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Copy, ArrowLeft, Video } from "lucide-react";
import { SchedulePostDialog } from "@/components/SchedulePostDialog";
import { useInstagramConnection } from "@/hooks/useInstagramConnection";

interface VideoContent {
  id: string;
  file_url: string;
  ai_caption: string | null;
  ai_hashtags: string | null;
  ai_hook: string | null;
  cover_image_url: string | null;
  created_at: string;
  brand_id: string;
}

export default function VideoContentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [videoContent, setVideoContent] = useState<VideoContent | null>(null);
  const [schedulingHistory, setSchedulingHistory] = useState<any[]>([]);
  const { isInstagramConnected } = useInstagramConnection();

  useEffect(() => {
    if (user && id) {
      fetchVideoContent();
      fetchSchedulingHistory();
    }
  }, [user, id]);

  const fetchVideoContent = async () => {
    try {
      const { data, error } = await supabase
        .from("video_content")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setVideoContent(data);
    } catch (error: any) {
      console.error("Error fetching video content:", error);
      toast.error("Error loading video content");
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedulingHistory = async () => {
    if (!id) return;
    try {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select("*")
        .eq("video_content_id", id)
        .order("scheduled_date", { ascending: false });

      if (error) throw error;
      setSchedulingHistory(data || []);
    } catch (error: any) {
      console.error("Error fetching scheduling history:", error);
    }
  };

  const handleRetryPost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .update({ status: "scheduled" })
        .eq("id", postId);

      if (error) throw error;
      toast.success("Post queued for retry");
      fetchSchedulingHistory();
    } catch (error: any) {
      toast.error("Failed to retry post");
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" className="min-h-[60vh]" />
      </AppLayout>
    );
  }

  if (!videoContent) {
    return (
      <AppLayout>
        <div className="p-8 max-w-4xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">Video content not found</p>
              <Button onClick={() => navigate("/content")} className="mt-4">
                Back to Content
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/content")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Content
          </Button>
          <div className="flex items-center gap-3 mb-2">
            <Video className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Video Content</h1>
          </div>
          <p className="text-muted-foreground">
            Created {new Date(videoContent.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="grid gap-6">
          {/* Video Player */}
          <Card>
            <CardHeader>
              <CardTitle>Video</CardTitle>
            </CardHeader>
            <CardContent>
              <video
                controls
                className="w-full rounded-lg"
                src={videoContent.file_url}
              >
                Your browser does not support the video tag.
              </video>
            </CardContent>
          </Card>

          {/* Cover Image */}
          {videoContent.cover_image_url && (
            <Card>
              <CardHeader>
                <CardTitle>Cover Image</CardTitle>
              </CardHeader>
              <CardContent>
                <img
                  src={videoContent.cover_image_url}
                  alt="Cover"
                  className="w-full rounded-lg"
                />
              </CardContent>
            </Card>
          )}

          {/* AI Hook */}
          {videoContent.ai_hook && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Hook</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(videoContent.ai_hook!, "Hook")}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-foreground">{videoContent.ai_hook}</p>
              </CardContent>
            </Card>
          )}

          {/* AI Caption */}
          {videoContent.ai_caption && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Caption</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(videoContent.ai_caption!, "Caption")}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-foreground whitespace-pre-wrap">{videoContent.ai_caption}</p>
              </CardContent>
            </Card>
          )}

          {/* AI Hashtags */}
          {videoContent.ai_hashtags && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Hashtags</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(videoContent.ai_hashtags!, "Hashtags")}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {videoContent.ai_hashtags.split(/\s+/).map((tag, index) => (
                    <Badge key={index} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Scheduling History */}
          {schedulingHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Scheduling History</CardTitle>
                <CardDescription>View past and upcoming scheduled posts for this video</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {schedulingHistory.map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3 flex-1">
                        <Badge variant={
                          schedule.status === 'sent' ? 'default' : 
                          schedule.status === 'failed' ? 'destructive' : 
                          'secondary'
                        }>
                          {schedule.platform}
                        </Badge>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {new Date(`${schedule.scheduled_date}T${schedule.scheduled_time}`).toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">
                            Status: {schedule.status}
                          </p>
                          {schedule.error_message && (
                            <p className="text-xs text-destructive mt-1">{schedule.error_message}</p>
                          )}
                        </div>
                      </div>
                      {schedule.status === 'failed' && (
                        <Button size="sm" variant="outline" onClick={() => handleRetryPost(schedule.id)}>
                          Retry
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Schedule Post */}
          {isInstagramConnected && (
            <Card>
              <CardHeader>
                <CardTitle>Schedule Post</CardTitle>
                <CardDescription>Schedule this video to be posted automatically</CardDescription>
              </CardHeader>
              <CardContent>
                <SchedulePostDialog
                  contentId={videoContent.id}
                  brandId={videoContent.brand_id}
                  contentType="video"
                  isVideo={true}
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AppLayout>
  );
}