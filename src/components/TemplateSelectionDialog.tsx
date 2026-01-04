import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TemplatePreview } from "@/components/TemplatePreview";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface VisualTemplate {
  id: string;
  name: string;
  category: string;
  layout: any;
  preview_image_url: string | null;
}

interface TemplateSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTemplate: (template: VisualTemplate) => void;
}

export const TemplateSelectionDialog = ({
  open,
  onOpenChange,
  onSelectTemplate,
}: TemplateSelectionDialogProps) => {
  const { toast } = useToast();
  const [templates, setTemplates] = useState<VisualTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("visual_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error: any) {
      toast({ title: "Error", description: "Error loading templates", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (template: VisualTemplate) => {
    onSelectTemplate(template);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Select a Template</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
            {templates.map((template) => (
              <Card
                key={template.id}
                className="card-interactive cursor-pointer overflow-hidden"
                onClick={() => handleSelect(template)}
              >
                <div className="aspect-square bg-muted/30 flex items-center justify-center p-4">
                  {template.preview_image_url ? (
                    <img
                      src={template.preview_image_url}
                      alt={template.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <TemplatePreview layout={template.layout} className="w-full" />
                  )}
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading font-semibold">{template.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {template.layout.canvasWidth} × {template.layout.canvasHeight}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {template.category}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
