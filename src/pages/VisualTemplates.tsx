import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TemplatePreview } from "@/components/TemplatePreview";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Sparkles, LayoutTemplate } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface VisualTemplate {
  id: string;
  name: string;
  category: string;
  layout: any;
  preview_image_url: string | null;
  created_at: string;
}

export default function VisualTemplates() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<VisualTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("visual_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error: any) {
      toast.error("Error loading templates");
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = (template: VisualTemplate) => {
    navigate("/create", { 
      state: { 
        visualTemplate: template
      } 
    });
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

  return (
    <AppLayout>
      <PageShell className="animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl font-heading font-bold text-foreground flex items-center gap-2">
            <LayoutTemplate className="h-8 w-8 text-primary" />
            Visual Templates
          </h1>
          <p className="text-muted-foreground">Choose a layout design for your content</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card 
              key={template.id}
              className="card-interactive overflow-hidden group"
            >
              <div className="aspect-square bg-muted/30 flex items-center justify-center p-4">
                {template.preview_image_url ? (
                  <img 
                    src={template.preview_image_url} 
                    alt={template.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <TemplatePreview layout={template.layout} className="w-full rounded-lg shadow-sm" />
                )}
              </div>
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-heading">{template.name}</CardTitle>
                    <CardDescription className="text-sm mt-1">
                      {template.layout.canvasWidth} × {template.layout.canvasHeight}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {template.category}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleUseTemplate(template)}
                    className="flex-1"
                    size="sm"
                  >
                    Use Layout
                  </Button>
                  <Button 
                    onClick={() => navigate(`/visual-templates/${template.id}`)}
                    variant="outline"
                    size="sm"
                  >
                    Preview
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>

        {templates.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No visual templates available yet.</p>
            </CardContent>
          </Card>
        )}
      </PageShell>
    </AppLayout>
  );
}
