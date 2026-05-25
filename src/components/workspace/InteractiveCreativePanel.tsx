/**
 * InteractiveCreativePanel Component
 * 
 * Canva-style center panel showing the creative at a larger size
 * with click-to-edit functionality for text elements.
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2, MessageSquare } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface InteractiveCreativePanelProps {
  creative: Creative | null;
  campaign: Campaign;
  brandSettings: BrandSettings | null;
  onSave?: () => void;
}

export function InteractiveCreativePanel({ 
  creative, 
  campaign,
  brandSettings,
  onSave 
}: InteractiveCreativePanelProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [selectedField, setSelectedField] = useState<'header' | 'description' | 'cta' | null>(null);
  
  // Text state
  const [headerText, setHeaderText] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [ctaText, setCtaText] = useState("");

  // Sync local state with creative prop
  useEffect(() => {
    if (creative) {
      setHeaderText(creative.header_text || "");
      setDescriptionText(creative.description_text || "");
      setCtaText(creative.cta_text || "");
      setSelectedField(null); // Reset selection when creative changes
    }
  }, [creative?.id]);

  const handleSave = async () => {
    if (!creative) return;

    try {
      setSaving(true);

      const { error } = await supabase
        .from('creatives')
        .update({
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
        })
        .eq('id', creative.id)
        .eq('campaign_id', campaign.id);

      if (error) throw error;

      toast({
        title: "Saved",
        description: "Creative updated successfully",
      });

      onSave?.();
      setSelectedField(null);
    } catch (error: any) {
      console.error('Error saving creative:', error);
      toast({
        title: "Error saving",
        description: error.message || "Failed to save changes",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!creative) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="text-center text-muted-foreground">
          <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Select a creative from the left to start editing</p>
        </div>
      </div>
    );
  }

  // Create preview creative with current edits
  const previewCreative = {
    ...creative,
    header_text: headerText,
    description_text: descriptionText,
    cta_text: ctaText,
  };

  return (
    <div className="h-full flex flex-col">
      {/* Top Bar with Save Button */}
      <div className="flex-shrink-0 border-b px-6 py-3 bg-background flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Editing Creative</h3>
          <p className="text-xs text-muted-foreground">
            {selectedField ? `Editing ${selectedField}` : 'Click on text to edit'}
          </p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Main Content - Split View */}
      <div className="flex-1 overflow-hidden flex">
        {/* Left: Preview */}
        <div className="flex-1 flex items-center justify-center bg-muted/20 p-8">
          <div className="relative">
            {/* Creative Preview */}
            <div 
              className="bg-white shadow-2xl rounded-lg overflow-hidden"
              style={{ width: '540px', height: '675px' }}
            >
              <div style={{ 
                transform: 'scale(0.5)', 
                transformOrigin: 'top left',
                width: '1080px', 
                height: '1350px',
              }}>
                <UnifiedCreativeRenderer
                  creative={previewCreative}
                  brandLogoUrl={brandSettings?.logo_url}
                  campaign={campaign}
                  brandSettings={brandSettings}
                />
              </div>
            </div>

            {/* Click hints */}
            <div className="absolute -bottom-8 left-0 right-0 text-center">
              <p className="text-xs text-muted-foreground">
                💡 Click the fields on the right to edit text
              </p>
            </div>
          </div>
        </div>

        {/* Right: Edit Panel */}
        <div className="w-96 border-l bg-background overflow-y-auto p-6 space-y-6">
          <div>
            <h4 className="font-semibold mb-4">Text Content</h4>
            
            {/* Header */}
            <Card 
              className={`p-4 mb-4 cursor-pointer transition-all ${
                selectedField === 'header' ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-border'
              }`}
              onClick={() => setSelectedField('header')}
            >
              <Label className="text-xs text-muted-foreground mb-2 block">Header Text</Label>
              <Input
                value={headerText}
                onChange={(e) => {
                  setHeaderText(e.target.value);
                  setSelectedField('header');
                }}
                placeholder="Enter header text..."
                className="font-semibold"
              />
            </Card>

            {/* Description */}
            <Card 
              className={`p-4 mb-4 cursor-pointer transition-all ${
                selectedField === 'description' ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-border'
              }`}
              onClick={() => setSelectedField('description')}
            >
              <Label className="text-xs text-muted-foreground mb-2 block">Description</Label>
              <Textarea
                value={descriptionText}
                onChange={(e) => {
                  setDescriptionText(e.target.value);
                  setSelectedField('description');
                }}
                placeholder="Enter description..."
                rows={3}
              />
            </Card>

            {/* CTA */}
            <Card 
              className={`p-4 cursor-pointer transition-all ${
                selectedField === 'cta' ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-border'
              }`}
              onClick={() => setSelectedField('cta')}
            >
              <Label className="text-xs text-muted-foreground mb-2 block">Call to Action</Label>
              <Input
                value={ctaText}
                onChange={(e) => {
                  setCtaText(e.target.value);
                  setSelectedField('cta');
                }}
                placeholder="Enter CTA..."
              />
            </Card>
          </div>

          <div className="pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              Changes appear in real-time. Click "Save Changes" when done.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


