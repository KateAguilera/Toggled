import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TemplatePreview } from "@/components/TemplatePreview";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Sparkles } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface VisualTemplate {
  id: string;
  name: string;
  category: string;
  layout: any;
  preview_image_url: string | null;
  created_at: string;
}

export default function VisualTemplateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<VisualTemplate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchTemplate();
    }
  }, [id]);

  const fetchTemplate = async () => {
    try {
      const { data, error } = await supabase
        .from("visual_templates")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error("Template not found");
        navigate("/visual-templates");
        return;
      }
      setTemplate(data);
    } catch (error: any) {
      toast.error("Error loading template");
      navigate("/visual-templates");
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = () => {
    if (!template) return;
    navigate("/create", { 
      state: { 
        visualTemplate: template
      } 
    });
  };

  const getLayoutSlots = () => {
    if (!template) return [];
    const layout = template.layout;
    const slots = [];

    if (layout.logo) slots.push({ name: "Logo", ...layout.logo });
    if (layout.mainImage) slots.push({ name: "Main Image", ...layout.mainImage });
    if (layout.secondaryImage) slots.push({ name: "Secondary Image", ...layout.secondaryImage });
    if (layout.tertiaryImage) slots.push({ name: "Tertiary Image", ...layout.tertiaryImage });
    if (layout.headline) slots.push({ name: "Headline", ...layout.headline });
    if (layout.body) slots.push({ name: "Body Text", ...layout.body });
    if (layout.cta) slots.push({ name: "Call to Action", ...layout.cta });
    if (layout.textOverlay) slots.push({ name: "Text Overlay", ...layout.textOverlay });

    return slots;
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

  if (!template) return null;

  const slots = getLayoutSlots();

  return (
    <AppLayout>
      <PageShell className="animate-fade-in">
        <Button 
          variant="ghost" 
          onClick={() => navigate("/visual-templates")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Templates
        </Button>

        <div className="space-y-8">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl font-heading font-bold text-foreground">
                {template.name}
              </h1>
              <p className="text-lg text-muted-foreground mb-4">
                {template.layout.canvasWidth} × {template.layout.canvasHeight}px canvas
              </p>
              <Badge variant="outline" className="text-sm px-3 py-1">
                {template.category}
              </Badge>
            </div>
          </div>

          {/* Template Preview */}
          <Card className="overflow-hidden card-interactive">
            <CardContent className="p-8 bg-muted/30">
              <TemplatePreview layout={template.layout} className="mx-auto rounded-lg shadow-xl" />
            </CardContent>
          </Card>

          {/* Layout Slots */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading">Layout Slots</CardTitle>
              <CardDescription>This template contains the following editable areas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {slots.map((slot, index) => (
                  <div 
                    key={index}
                    className="p-4 bg-muted/50 rounded-lg border border-border/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-foreground">{slot.name}</h4>
                      <Badge variant="secondary" className="text-xs">
                        {slot.width}×{slot.height}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Position: ({slot.x}, {slot.y})</p>
                      {slot.fontSize && <p>Font Size: {slot.fontSize}px</p>}
                      {slot.placeholder && <p className="text-xs italic">"{slot.placeholder}"</p>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Design Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Canvas Size</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground font-semibold">
                  {template.layout.canvasWidth} × {template.layout.canvasHeight}px
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  1:1 Square Format
                </p>
              </CardContent>
            </Card>

            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Background</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div 
                    className="w-8 h-8 rounded border border-border"
                    style={{ 
                      background: template.layout.backgroundStyle === "gradient" && template.layout.gradientColors
                        ? `linear-gradient(${template.layout.gradientColors.join(", ")})`
                        : template.layout.backgroundColor
                    }}
                  />
                  <p className="text-foreground font-semibold capitalize">
                    {template.layout.backgroundStyle}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Elements</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground font-semibold">
                  {slots.length} Slots
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Editable areas
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button 
              size="lg" 
              className="flex-1 shadow-glow"
              onClick={handleUseTemplate}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Use This Layout
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate("/visual-templates")}
            >
              Browse More Layouts
            </Button>
          </div>
        </div>
      </PageShell>
    </AppLayout>
  );
}
