/**
 * LeftSidebarPanel Component
 * 
 * Canva-style left sidebar combining:
 * 1. Creative templates/thumbnails (top)
 * 2. Brand settings (bottom)
 */

import { useState } from "react";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, Save, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface LeftSidebarPanelProps {
  creatives: Creative[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  campaign: Campaign;
  brandSettings: BrandSettings | null;
  onBrandUpdate: () => void;
}

export function LeftSidebarPanel({ 
  creatives, 
  selectedId, 
  onSelect,
  campaign,
  brandSettings,
  onBrandUpdate
}: LeftSidebarPanelProps) {
  const { toast } = useToast();
  const [brandExpanded, setBrandExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Brand color states
  const [primaryColor, setPrimaryColor] = useState(brandSettings?.primary_colour || "#000000");
  const [secondaryColor, setSecondaryColor] = useState(brandSettings?.secondary_colour || "#FFFFFF");

  const handleSaveBrandSettings = async () => {
    if (!brandSettings) return;

    try {
      setSaving(true);

      const { error } = await supabase
        .from('brand_settings')
        .update({
          primary_colour: primaryColor,
          secondary_colour: secondaryColor,
        })
        .eq('id', brandSettings.id)
        .eq('workspace_id', (brandSettings as any).workspace_id);

      if (error) throw error;

      toast({
        title: "Brand colors updated",
        description: "Your brand settings have been saved",
      });

      onBrandUpdate();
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

  return (
    <div className="h-full flex flex-col bg-background border-r">
      {/* Creatives Section */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide px-1">
            Templates
          </h3>
          <p className="text-xs text-muted-foreground px-1 mt-1">
            Select a creative to edit
          </p>
        </div>
        
        <div className="space-y-2">
          {creatives.map((creative, index) => {
            const isSelected = creative.id === selectedId;
            
            return (
              <Card
                key={creative.id}
                className={`
                  cursor-pointer transition-all relative
                  ${isSelected 
                    ? 'ring-2 ring-primary shadow-md' 
                    : 'hover:shadow-sm hover:ring-1 hover:ring-border'
                  }
                `}
                onClick={() => onSelect(creative.id)}
              >
                {/* Selected indicator */}
                {isSelected && (
                  <div className="absolute top-2 right-2 z-10 bg-primary text-primary-foreground rounded-full p-1">
                    <Check className="h-3 w-3" />
                  </div>
                )}
                
                {/* Thumbnail */}
                <div className="relative w-full" style={{ paddingTop: '125%' }}>
                  <div className="absolute inset-0 p-2">
                    <div 
                      className="w-full h-full overflow-hidden rounded-sm bg-muted"
                      style={{ transform: 'scale(0.95)' }}
                    >
                      <div style={{ 
                        transform: 'scale(0.24)',
                        transformOrigin: 'top left',
                        width: '1080px',
                        height: '1350px'
                      }}>
                        <UnifiedCreativeRenderer
                          creative={creative}
                          brandLogoUrl={brandSettings?.logo_url}
                          campaign={campaign}
                          brandSettings={brandSettings}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Creative number */}
                <div className="px-2 py-1.5 border-t bg-muted/30">
                  <p className="text-xs font-medium text-center">
                    Creative {index + 1}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Brand Section - Collapsible */}
      <div className="border-t bg-muted/30">
        <button
          onClick={() => setBrandExpanded(!brandExpanded)}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
        >
          <span className="text-sm font-semibold uppercase tracking-wide">Brand</span>
          {brandExpanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </button>
        
        {brandExpanded && (
          <div className="px-4 pb-4 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="primary" className="text-xs">Primary Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  id="primary"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-12 h-8 p-1 cursor-pointer"
                />
                <Input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="flex-1 h-8 text-xs"
                  placeholder="#000000"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="secondary" className="text-xs">Secondary Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  id="secondary"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="w-12 h-8 p-1 cursor-pointer"
                />
                <Input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="flex-1 h-8 text-xs"
                  placeholder="#FFFFFF"
                />
              </div>
            </div>

            <Button
              onClick={handleSaveBrandSettings}
              disabled={saving}
              size="sm"
              className="w-full gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3 w-3" />
                  Save Brand Colors
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}


