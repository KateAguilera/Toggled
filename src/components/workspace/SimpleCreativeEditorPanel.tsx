/**
 * SimpleCreativeEditorPanel Component
 * 
 * Simplified creative editor for v2 campaign workspace.
 * Focuses on core editing: text fields and preview.
 * 
 * For advanced features (colors, logo positioning, AI), users can still
 * navigate to the full CreativeEditor page.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2, ExternalLink } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface SimpleCreativeEditorPanelProps {
  creative: Creative | null;
  campaign: Campaign;
  brandSettings: BrandSettings | null;
  onSave?: () => void;
}

export function SimpleCreativeEditorPanel({ 
  creative, 
  campaign,
  brandSettings,
  onSave 
}: SimpleCreativeEditorPanelProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { workspaceId, campaignId } = useParams();
  
  const [saving, setSaving] = useState(false);
  const [headerText, setHeaderText] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [ctaText, setCtaText] = useState("");

  // Sync local state with creative prop
  useEffect(() => {
    if (creative) {
      setHeaderText(creative.header_text || "");
      setDescriptionText(creative.description_text || "");
      setCtaText(creative.cta_text || "");
    }
  }, [creative?.id]); // Only update when creative ID changes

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

  const handleOpenFullEditor = () => {
    if (creative) {
      navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${creative.id}`);
    }
  };

  if (!creative) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center text-muted-foreground">
          <p>Select a creative to edit</p>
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
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Edit Creative</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenFullEditor}
            className="gap-2"
          >
            <ExternalLink className="h-4 w-4" />
            Full Editor
          </Button>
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
                Save
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center bg-muted/30 rounded-lg p-4">
            <div style={{ width: '378px', height: '472px', overflow: 'hidden', position: 'relative' }}>
              <div style={{ 
                transform: 'scale(0.35)', 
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
          </div>
        </CardContent>
      </Card>

      {/* Text Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Text Content</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Header */}
          <div className="space-y-2">
            <Label htmlFor="header">Header Text</Label>
            <Input
              id="header"
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              placeholder="Enter header text..."
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              placeholder="Enter description..."
              rows={3}
            />
          </div>

          {/* CTA */}
          <div className="space-y-2">
            <Label htmlFor="cta">Call to Action</Label>
            <Input
              id="cta"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="Enter CTA..."
            />
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              💡 For advanced options (colors, logo positioning, smart enhancement), use the Full Editor.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


