import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Copy, Download, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SchedulePostDialog } from "./SchedulePostDialog";
import { useInstagramConnection } from "@/hooks/useInstagramConnection";

interface ContentDetailModalProps {
  open: boolean;
  onClose: () => void;
  content: any;
  type: "static" | "video";
}

export function ContentDetailModal({ open, onClose, content, type }: ContentDetailModalProps) {
  const { toast } = useToast();
  const { isInstagramConnected } = useInstagramConnection();

  if (!content) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: `${label} copied!` });
  };

  const downloadImage = () => {
    if (!content.generated_image_url && !content.cover_image_url) return;
    const url = content.generated_image_url || content.cover_image_url;
    const link = document.createElement('a');
    link.href = url;
    link.download = `content-${content.id.slice(0, 8)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Success", description: "Download started!" });
  };

  // Determine content properties based on type and available fields
  const headline = content.headline || content.ai_hook;
  const caption = content.caption || content.ai_caption;
  const hashtags = content.hashtags || content.ai_hashtags;
  const fileUrl = content.file_url || content.generated_image_url; // For video
  const coverUrl = content.cover_image_url || (type === "video" ? content.generated_image_url : null);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {type === "video" && <Video className="h-5 w-5" />}
            {type === "static" ? "Content Preview" : "Video Content"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Visual Preview */}
          {type === "video" ? (
            <div className="space-y-4">
              <video controls className="w-full rounded-lg border" src={fileUrl}>
                Your browser does not support video.
              </video>
              {coverUrl && (
                <div>
                  <p className="text-sm font-semibold mb-2">Cover Image</p>
                  <img src={coverUrl} alt="Cover" className="rounded-lg border w-full" />
                </div>
              )}
            </div>
          ) : (
            content.generated_image_url && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold">Generated Image</p>
                  <Button size="sm" variant="outline" onClick={downloadImage}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
                <img src={content.generated_image_url} alt="Generated" className="rounded-lg border w-full" />
              </div>
            )
          )}

          <Separator />

          {/* Content Details */}
          <div className="space-y-4">
            {headline && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">{type === "video" ? "Hook" : "Headline"}</p>
                  <Button size="sm" variant="ghost" onClick={() => copyToClipboard(headline, "Headline")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-lg font-bold">{headline}</p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold">Caption</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(caption, "Caption")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="leading-relaxed whitespace-pre-wrap">
                {caption}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold">Hashtags</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(hashtags, "Hashtags")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-primary">{hashtags}</p>
            </div>

            {type === "static" && content.cta && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">Call to Action</p>
                  <Button size="sm" variant="ghost" onClick={() => copyToClipboard(content.cta, "CTA")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="font-medium">{content.cta}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Actions */}
          {isInstagramConnected && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">Schedule Post</p>
              <SchedulePostDialog
                contentId={content.id}
                contentType={type}
                isVideo={type === "video"}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
