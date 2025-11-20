import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Sparkles, Code } from "lucide-react";

interface Template {
  id: string;
  template_name: string;
  template_json: string;
  template_image_preview_url: string | null;
  created_at: string;
}

export default function TemplateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchTemplate();
    }
  }, [id]);

  const fetchTemplate = async () => {
    try {
      const { data, error } = await supabase
        .from("static_templates")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setTemplate(data);
    } catch (error: any) {
      toast.error("Error loading template");
      navigate("/templates");
    } finally {
      setLoading(false);
    }
  };

  const getTemplateConfig = () => {
    if (!template) return null;
    try {
      return JSON.parse(template.template_json);
    } catch {
      return null;
    }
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

  const config = getTemplateConfig();

  return (
    <AppLayout>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/templates")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-primary" />
                {template.template_name}
              </h1>
              <p className="text-muted-foreground">
                Created: {new Date(template.created_at).toLocaleDateString()}
              </p>
            </div>
            <Badge variant="secondary" className="text-sm">
              {config?.style || 'static'}
            </Badge>
          </div>
        </div>

        <div className="space-y-6">
          {/* Template Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Template Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-square bg-gradient-to-br from-primary/5 to-primary/20 rounded-lg flex items-center justify-center">
                {template.template_image_preview_url ? (
                  <img 
                    src={template.template_image_preview_url} 
                    alt={template.template_name}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Sparkles className="h-16 w-16" />
                    <p>Template Preview Coming Soon</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Template Configuration */}
          {config && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  Template Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-1">Style</p>
                    <Badge variant="outline">{config.style || 'N/A'}</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-1">Layout</p>
                    <Badge variant="outline">{config.layout || 'N/A'}</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-1">Background</p>
                    <Badge variant="outline">{config.background || 'N/A'}</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-1">Logo Position</p>
                    <Badge variant="outline">{config.logoPosition || 'N/A'}</Badge>
                  </div>
                </div>

                {config.fonts && (
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-2">Typography</p>
                    <div className="flex gap-2">
                      <Badge variant="secondary">Headline: {config.fonts.headline}</Badge>
                      <Badge variant="secondary">Body: {config.fonts.body}</Badge>
                    </div>
                  </div>
                )}

                {config.colorScheme && (
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-2">Color Scheme</p>
                    <Badge variant="secondary">{config.colorScheme}</Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button onClick={() => navigate("/create")} className="flex-1">
              Use This Template
            </Button>
            <Button onClick={() => navigate("/templates")} variant="outline" className="flex-1">
              Browse More Templates
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
