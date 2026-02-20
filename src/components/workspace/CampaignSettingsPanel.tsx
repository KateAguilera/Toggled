/**
 * CampaignSettingsPanel Component
 * 
 * Right panel in v2 campaign workspace for campaign-level settings.
 * Includes brand settings, industry selector, and AI action buttons.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2, Sparkles, Wand2, MessageSquare } from "lucide-react";
import { getAllIndustries, getIndustryName } from "@/config/industryConfigs";
import { SocialCopyEditor } from "@/components/SocialCopyEditor";
import { getSocialCopyFromCampaign, hasSocialCopy } from "@/utils/socialCopyHelpers";
import type { Database } from "@/integrations/supabase/types";

type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface CampaignSettingsPanelProps {
  campaign: Campaign;
  brandSettings: BrandSettings | null;
  onUpdate: () => void;
}

export function CampaignSettingsPanel({ 
  campaign, 
  brandSettings,
  onUpdate 
}: CampaignSettingsPanelProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [showSocialCopyDialog, setShowSocialCopyDialog] = useState(false);
  
  // Brand settings state
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [neutralColor, setNeutralColor] = useState("");
  
  // Campaign state
  const [industry, setIndustry] = useState("");

  // Sync with props
  useEffect(() => {
    if (brandSettings) {
      setPrimaryColor(brandSettings.primary_colour || "#000000");
      setSecondaryColor(brandSettings.secondary_colour || "#FFFFFF");
      // For accent and neutral, use colors array if available
      const colorsArray = brandSettings.colors || [];
      setAccentColor(colorsArray[2] || "#FF0000");
      setNeutralColor(colorsArray[3] || "#F5F5F5");
    }
  }, [brandSettings]);

  useEffect(() => {
    setIndustry(campaign.industry || "general");
  }, [campaign.industry]);

  const handleSaveBrandSettings = async () => {
    if (!brandSettings) return;

    try {
      setSaving(true);

      // Update brand settings
      const updatedColors = [
        primaryColor,
        secondaryColor,
        accentColor,
        neutralColor,
      ];

      const { error } = await supabase
        .from('brand_settings')
        .update({
          primary_colour: primaryColor,
          secondary_colour: secondaryColor,
          colors: updatedColors,
        })
        .eq('id', brandSettings.id)
        .eq('workspace_id', (brandSettings as any).workspace_id);

      if (error) throw error;

      toast({
        title: "Brand settings saved",
        description: "Your brand colors have been updated",
      });

      onUpdate();
    } catch (error: any) {
      console.error('Error saving brand settings:', error);
      toast({
        title: "Error saving",
        description: error.message || "Failed to save brand settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIndustry = async () => {
    try {
      setSaving(true);

      const { error } = await supabase
        .from('campaigns')
        .update({ industry })
        .eq('id', campaign.id)
        .eq('workspace_id', (campaign as any).workspace_id);

      if (error) throw error;

      toast({
        title: "Industry updated",
        description: "Campaign industry has been updated",
      });

      onUpdate();
    } catch (error: any) {
      console.error('Error updating industry:', error);
      toast({
        title: "Error saving",
        description: error.message || "Failed to update industry",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRewriteAll = () => {
    toast({
      title: "Coming soon",
      description: "Bulk AI rewrite feature will be available soon",
    });
    if (import.meta.env.DEV) {
      console.log('[AI] Rewrite all creatives with brand voice');
    }
  };

  const handleRewriteCurrent = () => {
    toast({
      title: "Coming soon",
      description: "AI rewrite feature will be available soon",
    });
    if (import.meta.env.DEV) {
      console.log('[AI] Rewrite current creative');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      {/* Brand Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Brand Colors</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="primary">Primary Color</Label>
            <div className="flex gap-2">
              <Input
                type="color"
                id="primary"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-16 h-10 p-1 cursor-pointer"
              />
              <Input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1"
                placeholder="#000000"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="secondary">Secondary Color</Label>
            <div className="flex gap-2">
              <Input
                type="color"
                id="secondary"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-16 h-10 p-1 cursor-pointer"
              />
              <Input
                type="text"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="flex-1"
                placeholder="#FFFFFF"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="accent">Accent Color</Label>
            <div className="flex gap-2">
              <Input
                type="color"
                id="accent"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-16 h-10 p-1 cursor-pointer"
              />
              <Input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="flex-1"
                placeholder="#FF0000"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="neutral">Neutral Color</Label>
            <div className="flex gap-2">
              <Input
                type="color"
                id="neutral"
                value={neutralColor}
                onChange={(e) => setNeutralColor(e.target.value)}
                className="w-16 h-10 p-1 cursor-pointer"
              />
              <Input
                type="text"
                value={neutralColor}
                onChange={(e) => setNeutralColor(e.target.value)}
                className="flex-1"
                placeholder="#F5F5F5"
              />
            </div>
          </div>

          <Button
            onClick={handleSaveBrandSettings}
            disabled={saving}
            className="w-full gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Brand Colors
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Industry */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Industry</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Business Type</Label>
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                {getAllIndustries().map((ind) => (
                  <SelectItem key={ind.id} value={ind.id}>
                    {ind.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleSaveIndustry}
            disabled={saving}
            variant="outline"
            className="w-full gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Industry
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Social Copy */}
      {hasSocialCopy(campaign) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Social Media Copy</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => setShowSocialCopyDialog(true)}
              variant="outline"
              className="w-full gap-2"
            >
              <MessageSquare className="h-4 w-4" />
              Edit Social Copy
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              Edit captions for Instagram, Facebook, and LinkedIn
            </p>
          </CardContent>
        </Card>
      )}

      {/* AI Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">AI Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button
            onClick={handleRewriteAll}
            variant="outline"
            className="w-full gap-2"
          >
            <Sparkles className="h-4 w-4" />
            Rewrite All with Brand Voice
          </Button>
          
          <Button
            onClick={handleRewriteCurrent}
            variant="outline"
            className="w-full gap-2"
          >
            <Wand2 className="h-4 w-4" />
            Rewrite Current Creative
          </Button>

          <p className="text-xs text-muted-foreground mt-4">
            AI features will intelligently rewrite copy to match your brand voice and industry.
          </p>
        </CardContent>
      </Card>

      {/* Social Copy Dialog */}
      <Dialog open={showSocialCopyDialog} onOpenChange={setShowSocialCopyDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Social Media Copy</DialogTitle>
            <DialogDescription>
              Edit captions for each social platform. These are separate from the text on your creatives.
            </DialogDescription>
          </DialogHeader>
          <SocialCopyEditor
            campaignId={campaign.id}
            workspaceId={(campaign as any).workspace_id}
            socialCopy={getSocialCopyFromCampaign(campaign)}
            onUpdate={() => {
              onUpdate();
              setShowSocialCopyDialog(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

