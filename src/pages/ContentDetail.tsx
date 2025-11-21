import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Copy, ArrowLeft, Sparkles, Image as ImageIcon, Download, LayoutTemplate } from "lucide-react";
import { SchedulePostDialog } from "@/components/SchedulePostDialog";
import { TemplateRenderer } from "@/components/TemplateRenderer";

interface ContentDetail {
  id: string;
  headline: string;
  subheadline: string;
  caption: string;
  hashtags: string;
  cta: string;
  image_prompt: string;
  generated_image_url: string;
  recommended_template_id: string;
  template_id: string;
  created_at: string;
  render_data?: any;
  brands: {
    brand_name: string;
  };
  content_requests: {
    request_text: string;
    content_type: string;
  };
  static_templates?: {
    id: string;
    template_name: string;
    template_json: string;
  } | null;
}

export default function ContentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState<ContentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [schedulingHistory, setSchedulingHistory] = useState<any[]>([]);

  useEffect(() => {
    if (id) {
      fetchContent();
      fetchSchedulingHistory();
    }
  }, [id]);

  const fetchContent = async () => {
    try {
      const { data, error } = await supabase
        .from("generated_content")
        .select(`
          *,
          brands (brand_name),
          content_requests (request_text, content_type),
          static_templates!generated_content_template_id_fkey (id, template_name, template_json)
        `)
        .eq("id", id)
        .maybeSingle();

      if (!data) {
        toast.error("Content not found");
        navigate("/content");
        return;
      }

      if (error) throw error;
      setContent(data);
    } catch (error: any) {
      toast.error("Error loading content");
      navigate("/content");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const copyAll = () => {
    if (!content) return;
    const text = `${content.headline ? `Headline: ${content.headline}\n\n` : ''}${content.subheadline ? `Subheadline: ${content.subheadline}\n\n` : ''}Caption: ${content.caption}\n\nHashtags: ${content.hashtags}\n\nCTA: ${content.cta}\n\nImage Prompt: ${content.image_prompt}`;
    navigator.clipboard.writeText(text);
    toast.success("All content copied to clipboard!");
  };

  const fetchSchedulingHistory = async () => {
    if (!id) return;
    try {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select("*")
        .eq("generated_content_id", id)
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

  const downloadImage = () => {
    if (!content?.generated_image_url) return;
    
    const link = document.createElement('a');
    link.href = content.generated_image_url;
    link.download = `${content.brands?.brand_name || 'content'}-${content.id.slice(0, 8)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image download started!");
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!content) return null;

  return (
    <AppLayout>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/content")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to All Content
          </Button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-primary" />
                {content.brands?.brand_name}
              </h1>
              <p className="text-muted-foreground">{content.content_requests?.request_text}</p>
            </div>
            <Button onClick={copyAll}>
              <Copy className="h-4 w-4 mr-2" />
              Copy All
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Meta Information */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                <Badge variant="secondary">
                  {content.content_requests?.content_type || 'static'}
                </Badge>
                <span>•</span>
                <span>{new Date(content.created_at).toLocaleDateString()}</span>
                {content.static_templates && (
                  <>
                    <span>•</span>
                    <button
                      onClick={() => navigate(`/templates/${content.static_templates?.id}`)}
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      <LayoutTemplate className="h-4 w-4" />
                      Template: {content.static_templates.template_name}
                    </button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Generated Content */}
          <Card>
            <CardHeader>
              <CardTitle>Generated Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {content.headline && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-semibold">Headline</Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(content.headline, "Headline")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xl font-bold">{content.headline}</p>
                </div>
              )}

              {content.subheadline && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-semibold">Subheadline</Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(content.subheadline, "Subheadline")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-base text-muted-foreground">{content.subheadline}</p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-semibold">Caption</Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(content.caption, "Caption")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-foreground leading-relaxed">{content.caption}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-semibold">Hashtags</Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(content.hashtags, "Hashtags")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-primary font-medium">{content.hashtags}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-semibold">Call to Action</Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(content.cta, "CTA")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-foreground font-medium">{content.cta}</p>
              </div>
            </CardContent>
          </Card>

          {/* Image Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Visual Assets
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-semibold">Image Prompt</Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(content.image_prompt, "Image prompt")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground italic">{content.image_prompt}</p>
              </div>

              {content.generated_image_url && !content.render_data && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-semibold">Generated Image</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={downloadImage}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                  <img 
                    src={content.generated_image_url} 
                    alt="Generated content" 
                    className="rounded-lg max-w-full border"
                  />
                </div>
              )}

              {content.render_data && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-semibold">Rendered Template</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={downloadImage}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                  <TemplateRenderer
                    layout={content.render_data.layout}
                    assets={content.render_data.assets}
                    content={content.render_data.content}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Scheduling History */}
          {schedulingHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Scheduling History</CardTitle>
                <CardDescription>View past and upcoming scheduled posts for this content</CardDescription>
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
          <Card>
            <CardHeader>
              <CardTitle>Schedule Post</CardTitle>
              <CardDescription>Schedule this content to be posted automatically</CardDescription>
            </CardHeader>
            <CardContent>
              <SchedulePostDialog
                contentId={content.id}
                brandId={content.brands ? (content as any).brand_id : ""}
                contentType={content.content_requests?.content_type as "static" | "carousel" | "video" || "static"}
              />
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button onClick={() => navigate("/create")} className="flex-1">
              Create Another
            </Button>
            <Button onClick={() => navigate("/content")} variant="outline" className="flex-1">
              View All Content
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={className}>{children}</p>;
}