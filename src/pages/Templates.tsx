import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Sparkles, LayoutTemplate, Image, Video, Layers } from "lucide-react";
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

export default function Templates() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("templates")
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

  const getContentTypeIcon = (contentType: string) => {
    switch (contentType) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'carousel':
        return <Layers className="h-4 w-4" />;
      default:
        return <Image className="h-4 w-4" />;
    }
  };

  const handleUseTemplate = (template: Template) => {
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

  return (
    <AppLayout>
      <PageShell>
        <div className="mb-8">
          <h1 className="text-2xl font-heading font-bold text-foreground flex items-center gap-2">
            <LayoutTemplate className="h-8 w-8 text-primary" />
            Content Templates
          </h1>
          <p className="text-muted-foreground">Browse and explore available templates for your content</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card 
              key={template.id}
              className="card-interactive overflow-hidden group"
            >
              <div className="aspect-square bg-gradient-to-br from-primary/5 to-accent/20 flex items-center justify-center relative overflow-hidden">
                {template.preview_image_url ? (
                  <img 
                    src={template.preview_image_url} 
                    alt={template.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Sparkles className="h-16 w-16 text-primary/50" />
                    <p className="text-sm font-medium">Template Preview</p>
                  </div>
                )}
                <div className="absolute top-3 right-3 flex gap-2">
                  <Badge 
                    variant="secondary" 
                    className="bg-background/90 backdrop-blur-sm shadow-md flex items-center gap-1"
                  >
                    {getContentTypeIcon(template.content_type)}
                    {template.content_type}
                  </Badge>
                </div>
                <div className="absolute bottom-3 left-3">
                  <Badge 
                    variant="outline" 
                    className="bg-background/90 backdrop-blur-sm shadow-md"
                  >
                    {template.category}
                  </Badge>
                </div>
              </div>
              <CardHeader className="space-y-3">
                <div>
                  <CardTitle className="text-lg font-heading">{template.name}</CardTitle>
                  <CardDescription className="text-sm mt-1.5 line-clamp-2">
                    {template.description}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleUseTemplate(template)}
                    className="flex-1"
                    size="sm"
                  >
                    Use Template
                  </Button>
                  <Button 
                    onClick={() => navigate(`/templates/${template.id}`)}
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
              <p className="text-muted-foreground mb-4">No templates available yet.</p>
            </CardContent>
          </Card>
        )}
      </PageShell>
    </AppLayout>
  );
}
