import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Copy, Download, Video } from "lucide-react";
import { toast } from "sonner";
import { SchedulePostDialog } from "./SchedulePostDialog";

interface ContentDetailModalProps {
  open: boolean;
  onClose: () => void;
  content: any;
  type: "static" | "video";
}

export function ContentDetailModal({ open, onClose, content, type }: ContentDetailModalProps) {
  if (!content) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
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
    toast.success("Download started!");
  };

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
              <video controls className="w-full rounded-lg border" src={content.file_url}>
                Your browser does not support video.
              </video>
              {content.cover_image_url && (
                <div>
                  <p className="text-sm font-semibold mb-2">Cover Image</p>
                  <img src={content.cover_image_url} alt="Cover" className="rounded-lg border w-full" />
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
            {type === "static" && content.headline && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">Headline</p>
                  <Button size="sm" variant="ghost" onClick={() => copyToClipboard(content.headline, "Headline")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-lg font-bold">{content.headline}</p>
              </div>
            )}

            {type === "video" && content.ai_hook && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">Hook</p>
                  <Button size="sm" variant="ghost" onClick={() => copyToClipboard(content.ai_hook, "Hook")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p>{content.ai_hook}</p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold">Caption</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(type === "video" ? content.ai_caption : content.caption, "Caption")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="leading-relaxed whitespace-pre-wrap">
                {type === "video" ? content.ai_caption : content.caption}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold">Hashtags</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(type === "video" ? content.ai_hashtags : content.hashtags, "Hashtags")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-primary">{type === "video" ? content.ai_hashtags : content.hashtags}</p>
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
          <div className="space-y-3">
            <p className="text-sm font-semibold">Schedule Post</p>
            <SchedulePostDialog
              contentId={content.id}
              brandId={content.brand_id}
              contentType={type}
              isVideo={type === "video"}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
