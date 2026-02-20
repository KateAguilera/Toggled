import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles, Check } from "lucide-react";

interface AIRewriteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentText: string;
  textType: 'header' | 'description' | 'cta';
  workspaceId: string;
  onSelect: (newText: string) => void;
}

interface Variation {
  text: string;
  reasoning?: string;
}

export function AIRewriteDialog({
  open,
  onOpenChange,
  currentText,
  textType,
  workspaceId,
  onSelect,
}: AIRewriteDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Generate variations when dialog opens
  const handleGenerate = async () => {
    if (!workspaceId || !currentText) return;

    try {
      setLoading(true);
      setVariations([]);
      setSelectedIndex(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rewrite-creative-text`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            workspaceId,
            currentText,
            textType,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate variations');
      }

      const result = await response.json();
      setVariations(result.variations || []);

    } catch (error: any) {
      console.error('Error generating variations:', error);
      toast({
        title: "Error generating variations",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-generate when dialog opens
  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (newOpen && currentText) {
      handleGenerate();
    }
  };

  const handleSelect = () => {
    if (selectedIndex !== null && variations[selectedIndex]) {
      onSelect(variations[selectedIndex].text);
      onOpenChange(false);
    }
  };

  const textTypeLabel = 
    textType === 'header' ? 'Header' :
    textType === 'description' ? 'Description' :
    'CTA';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Rewrite - {textTypeLabel}
          </DialogTitle>
          <DialogDescription>
            Choose from AI-generated alternatives that match your brand voice
          </DialogDescription>
        </DialogHeader>

        {/* Current Text */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Current Text</label>
          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <p className="text-sm">{currentText}</p>
            </CardContent>
          </Card>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Generating brand-aligned alternatives...
            </p>
          </div>
        )}

        {/* Variations */}
        {!loading && variations.length > 0 && (
          <div className="space-y-3">
            <label className="text-sm font-medium">Choose Alternative</label>
            {variations.map((variation, index) => (
              <Card
                key={index}
                className={`cursor-pointer transition-all hover:border-primary ${
                  selectedIndex === index
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                }`}
                onClick={() => setSelectedIndex(index)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          Option {index + 1}
                        </Badge>
                        {selectedIndex === index && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <p className="text-sm font-medium">{variation.text}</p>
                      {variation.reasoning && (
                        <p className="text-xs text-muted-foreground">
                          {variation.reasoning}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && variations.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>No variations generated. Try again.</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center pt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <div className="flex gap-2">
            {variations.length > 0 && (
              <Button
                variant="outline"
                onClick={handleGenerate}
                disabled={loading}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Generate New
              </Button>
            )}
            <Button
              onClick={handleSelect}
              disabled={selectedIndex === null || loading}
              className="gap-2"
            >
              <Check className="h-4 w-4" />
              Use Selected
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}



