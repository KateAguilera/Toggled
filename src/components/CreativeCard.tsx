import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Edit, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Creative {
  id: string;
  campaign_id: string;
  layout_type: string;
  aspect_ratio: string;
  background_image_url: string | null;
  header_text: string | null;
  description_text: string | null;
  cta_text: string | null;
  show_header: boolean;
  show_description: boolean;
  show_cta: boolean;
  show_logo: boolean;
  brand_logo_url: string | null;
  header_color: string | null;
  description_color: string | null;
  cta_bg_color: string | null;
}

interface CreativeCardProps {
  creative: Creative;
  workspaceId: string;
  onDownload?: (creative: Creative) => void;
}

export function CreativeCard({ creative, workspaceId, onDownload }: CreativeCardProps) {
  const navigate = useNavigate();

  const handleEdit = () => {
    navigate(`/workspaces/${workspaceId}/creatives/${creative.id}`);
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload(creative);
    }
  };

  // Determine aspect ratio class
  const aspectRatioClass = 
    creative.aspect_ratio === '1:1' ? 'aspect-square' :
    creative.aspect_ratio === '4:5' ? 'aspect-[4/5]' :
    creative.aspect_ratio === '16:9' ? 'aspect-video' :
    'aspect-square';

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
      <div className={`relative ${aspectRatioClass} bg-muted`}>
        {/* Background Image */}
        {creative.background_image_url && (
          <img
            src={creative.background_image_url}
            alt={creative.header_text || "Creative"}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Text Overlays */}
        <div className="absolute inset-0 p-6 flex flex-col justify-between">
          {/* Header */}
          {creative.show_header && creative.header_text && (
            <div
              className="text-2xl font-bold drop-shadow-lg"
              style={{ color: creative.header_color || '#FFFFFF' }}
            >
              {creative.header_text}
            </div>
          )}

          {/* Description & CTA */}
          <div className="space-y-4">
            {creative.show_description && creative.description_text && (
              <div
                className="text-base drop-shadow-lg"
                style={{ color: creative.description_color || '#FFFFFF' }}
              >
                {creative.description_text}
              </div>
            )}

            {creative.show_cta && creative.cta_text && (
              <button
                className="px-6 py-2 rounded-full font-semibold text-sm shadow-lg inline-block"
                style={{
                  backgroundColor: creative.cta_bg_color || '#000000',
                  color: '#FFFFFF',
                }}
              >
                {creative.cta_text}
              </button>
            )}
          </div>
        </div>

        {/* Logo Overlay */}
        {creative.show_logo && creative.brand_logo_url && (
          <img
            src={creative.brand_logo_url}
            alt="Brand logo"
            className="absolute bottom-4 right-4 h-8 max-w-[120px] object-contain drop-shadow-lg"
          />
        )}

        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleEdit}
            className="gap-2"
          >
            <Edit className="h-4 w-4" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleDownload}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Download
          </Button>
        </div>
      </div>

      {/* Card Footer */}
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {creative.aspect_ratio}
            </Badge>
            <Badge variant="outline" className="text-xs capitalize">
              {creative.layout_type}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            {creative.show_logo ? (
              <Eye className="h-3 w-3" />
            ) : (
              <EyeOff className="h-3 w-3" />
            )}
            <span>Logo</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}



