/**
 * CreativesList Component
 * 
 * Left panel in v2 campaign workspace showing thumbnails of all creatives.
 * Click to select a creative for editing.
 */

import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface CreativesListProps {
  creatives: Creative[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  campaign: Campaign;
  brandSettings: BrandSettings | null;
}

export function CreativesList({ 
  creatives, 
  selectedId, 
  onSelect,
  campaign,
  brandSettings 
}: CreativesListProps) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-3">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Creatives ({creatives.length})
        </h3>
      </div>
      
      {creatives.map((creative, index) => {
        const isSelected = creative.id === selectedId;
        
        return (
          <Card
            key={creative.id}
            className={`
              cursor-pointer transition-all relative
              ${isSelected 
                ? 'ring-2 ring-primary shadow-md' 
                : 'hover:shadow-md hover:ring-1 hover:ring-border'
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
                    transform: 'scale(0.28)',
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
            <div className="p-2 border-t bg-muted/30">
              <p className="text-xs font-medium text-center">
                Creative {index + 1}
              </p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}


