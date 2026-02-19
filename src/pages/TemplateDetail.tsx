import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Sparkles, Image as ImageIcon, Video, Layers } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  preview_image_url: string | null;
  content_type: string;
  ai_prompt: string;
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
        .from("templates")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error("Template not found");
        navigate("/templates");
        return;
      }
      setTemplate(data);
    } catch (error: any) {
      toast.error("Error loading template");
      navigate("/templates");
    } finally {
      setLoading(false);
    }
  };

  const getContentTypeIcon = (contentType: string) => {
    switch (contentType) {
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'carousel':
        return <Layers className="h-5 w-5" />;
      default:
        return <ImageIcon className="h-5 w-5" />;
    }
  };

  const handleUseTemplate = () => {
    if (!template) return;
    navigate("/create", { 
      state: { 
        templatePrompt: template.ai_prompt,
        contentType: template.content_type,
        templateName: template.name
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

  if (!template) return null;

  return (
    <AppLayout>
      <PageShell className="animate-fade-in">
        <Button 
          variant="ghost" 
          onClick={() => navigate("/templates")}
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
                {template.description}
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-sm px-3 py-1 flex items-center gap-1.5">
                  {getContentTypeIcon(template.content_type)}
                  {template.content_type}
                </Badge>
                <Badge variant="outline" className="text-sm px-3 py-1">
                  {template.category}
                </Badge>
              </div>
            </div>
          </div>

          {/* Preview Image */}
          <Card className="overflow-hidden card-interactive">
            <div className="aspect-video bg-gradient-to-br from-primary/10 to-accent/20 flex items-center justify-center relative">
              {template.preview_image_url ? (
                <img 
                  src={template.preview_image_url} 
                  alt={template.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                  <Sparkles className="h-24 w-24 text-primary/50" />
                  <p className="text-lg font-medium">Template Preview</p>
                </div>
              )}
            </div>
          </Card>

          {/* AI Prompt Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading">AI Generation Prompt</CardTitle>
              <CardDescription>This template will use the following prompt as a starting point</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 p-4 rounded-lg border border-border/50">
                <p className="text-foreground font-mono text-sm leading-relaxed">
                  {template.ai_prompt}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Template Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Content Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-foreground">
                  {getContentTypeIcon(template.content_type)}
                  <span className="font-semibold capitalize">{template.content_type}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Category</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground font-semibold">{template.category}</p>
              </CardContent>
            </Card>

            <Card className="card-modern">
              <CardHeader>
                <CardTitle className="text-lg font-heading">Created</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground font-semibold">
                  {new Date(template.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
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
              Use This Template
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate("/templates")}
            >
              Browse More Templates
            </Button>
          </div>
        </div>
      </PageShell>
    </AppLayout>
  );
}
