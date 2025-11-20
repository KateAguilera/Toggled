import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Sparkles, LayoutTemplate } from "lucide-react";

interface Template {
  id: string;
  template_name: string;
  template_json: string;
  template_image_preview_url: string | null;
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
        .from("static_templates")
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

  const getTemplateType = (templateJson: string) => {
    try {
      const parsed = JSON.parse(templateJson);
      return parsed.style || 'static';
    } catch {
      return 'static';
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

  return (
    <AppLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <LayoutTemplate className="h-8 w-8 text-primary" />
            Content Templates
          </h1>
          <p className="text-muted-foreground">Browse and explore available templates for your content</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card 
              key={template.id}
              className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
              onClick={() => navigate(`/templates/${template.id}`)}
            >
              <div className="aspect-square bg-gradient-to-br from-primary/5 to-primary/20 flex items-center justify-center relative">
                {template.template_image_preview_url ? (
                  <img 
                    src={template.template_image_preview_url} 
                    alt={template.template_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Sparkles className="h-12 w-12" />
                    <p className="text-sm">Template Preview</p>
                  </div>
                )}
                <Badge 
                  variant="secondary" 
                  className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm"
                >
                  {getTemplateType(template.template_json)}
                </Badge>
              </div>
              <CardHeader>
                <CardTitle className="text-lg">{template.template_name}</CardTitle>
                <CardDescription className="text-xs">
                  {new Date(template.created_at).toLocaleDateString()}
                </CardDescription>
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
      </div>
    </AppLayout>
  );
}
