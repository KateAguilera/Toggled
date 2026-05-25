/**
 * Unified Creative Renderer
 * 
 * Routes to the appropriate renderer based on template type:
 * - SVG templates → SVGTemplateRenderer (new system)
 * - Layer templates → CreativeRenderer (legacy system)
 * 
 * V2 Branding Support:
 * - Automatically applies brand colors to v2 templates
 * - V1 templates render unchanged (backwards compatible)
 */

import DOMPurify from 'dompurify';
import { CreativeRenderer } from './CreativeRenderer/CreativeRenderer';
import { SVGTemplateRenderer } from './SVGTemplateRenderer';
import { getTemplateById, CreativeTemplate } from '@/config/creativeTemplates';
import { getSVGTemplate, SVGTemplate } from '@/config/svgTemplates';
import { resolveToggledMarkers } from '@/lib/toggledFields';
import { applyBrandToTemplate } from '@/utils/branding';
import { AI_HTML_SRCDOC_PURIFY_CONFIG } from '@/lib/ai-html-purify-config';
import type { BrandSettings as BrandSettingsV2 } from '@/types/campaign';
import type { Database } from '@/integrations/supabase/types';

interface Creative {
  id: string;
  layout_type: string;
  background_image_url: string | null;
  header_text: string | null;
  description_text: string | null;
  cta_text: string | null;
  content_text?: string | null;
  airdrop_ignore_color?: string | null;
  airdrop_accept_color?: string | null;
  show_header: boolean;
  show_description: boolean;
  show_cta: boolean;
  show_logo: boolean;
  brand_logo_url: string | null;
  header_color: string | null;
  description_color: string | null;
  cta_text_color: string | null;
  cta_bg_color: string | null;
  header_font_size: number | null;
  description_font_size: number | null;
  cta_font_size: number | null;
  font_family: string | null;
  /** Full HTML from generate-creative-ai; when set, layout_type is a prose brief only — render HTML, not SVG/json template. */
  ai_html?: string | null;
}

type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

interface UnifiedCreativeRendererProps {
  creative: Creative;
  brandLogoUrl?: string | null;
  className?: string;
  onRendered?: (svgString: string) => void;
  editable?: boolean;
  layerOverrides?: any;
  onTextEdit?: (textId: string, newValue: string) => void;
  onTextColorChange?: (textId: string, color: string) => void;
  onTextAIRewrite?: (textId: string, currentValue: string) => Promise<string>;
  brandColors?: string[];
  logoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  logoSize?: number;
  
  // V2 Branding props (optional - only needed for v2 campaigns)
  campaign?: Campaign | null;
  brandSettings?: BrandSettings | null;
}

/**
 * Unified renderer that automatically selects SVG or Layer renderer
 * 
 * V2 Branding:
 * - If campaign and brandSettings are provided, applies brand colors to v2 templates
 * - V1 templates are not affected
 */
export function UnifiedCreativeRenderer({
  creative,
  brandLogoUrl,
  className = '',
  onRendered,
  editable = false,
  layerOverrides = {},
  onTextEdit,
  onTextColorChange,
  onTextAIRewrite,
  brandColors = [],
  logoPosition = 'bottom-right',
  logoSize = 1.0,
  campaign,
  brandSettings,
}: UnifiedCreativeRendererProps) {
  
  // Helper to convert database BrandSettings to v2 BrandSettings type
  const getBrandSettingsV2 = (): BrandSettingsV2 | null => {
    if (!brandSettings) return null;
    
    // Extract colors array if available
    let colorsArray: string[] = [];
    if (brandSettings.colors && Array.isArray(brandSettings.colors)) {
      colorsArray = brandSettings.colors;
    } else if (brandSettings.colours) {
      try {
        const parsed = typeof brandSettings.colours === 'string' 
          ? JSON.parse(brandSettings.colours) 
          : brandSettings.colours;
        if (Array.isArray(parsed)) {
          colorsArray = parsed;
        }
      } catch {
        // Failed to parse colours, using empty array
      }
    }
    
    // Map database fields to v2 BrandSettings
    // The database uses primary_colour, secondary_colour
    // For accent and neutral, we'll use colors array or defaults
    return {
      primary: brandSettings.primary_colour || colorsArray[0] || '#000000',
      secondary: brandSettings.secondary_colour || colorsArray[1] || '#FFFFFF',
      accent: colorsArray[2] || brandSettings.primary_colour || '#FF0000',
      neutral: colorsArray[3] || '#F5F5F5',
      brand_name: brandSettings.brand_name || '',
      fontFamily: brandSettings.font_family || undefined,
      toneOfVoice: brandSettings.tone_of_voice || undefined,
    };
  };
  
  // Check if this is a v2 campaign
  const isV2Campaign = campaign?.templates_version === 'v2';
  const brandV2 = getBrandSettingsV2();

  const aiHtml =
    typeof creative.ai_html === 'string' ? creative.ai_html.trim() : '';
  if (aiHtml) {
    return (
      <div
        className={`relative overflow-hidden ${className}`}
        style={{ width: '1080px', height: '1350px' }}
      >
        <iframe
          title="AI-generated creative"
          srcDoc={DOMPurify.sanitize(aiHtml, AI_HTML_SRCDOC_PURIFY_CONFIG)}
          sandbox="allow-same-origin"
          className="block"
          style={{ width: '1080px', height: '1350px', border: 'none' }}
        />
      </div>
    );
  }

  // Toggled feed layouts are HTML/SSR — never SVG or JSON templates.
  if (resolveToggledMarkers(creative)) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/40 p-4 text-center ${className}`}
      >
        <p className="text-sm font-medium text-muted-foreground">toggled. layout</p>
        <p className="max-w-[280px] text-xs text-muted-foreground">
          Preview HTML is not on this row yet. Open the creative in the editor or regenerate — it will load
          from stored <span className="font-mono">ai_html</span> or live SSR.
        </p>
        <p className="font-mono text-[10px] text-muted-foreground/80">{creative.layout_type}</p>
      </div>
    );
  }

  // Try SVG template first (new system) — layout_type must be a registered template id
  const svgTemplate = getSVGTemplate(creative.layout_type);
  
  if (svgTemplate) {
    return (
      <SVGTemplateRenderer
        template={svgTemplate}
        creative={creative}
        brandLogoUrl={brandLogoUrl}
        className={className}
        onRendered={onRendered}
        editable={editable}
        onTextEdit={onTextEdit}
        onTextColorChange={onTextColorChange}
        onTextAIRewrite={onTextAIRewrite}
        brandColors={brandColors}
        showLogo={creative.show_logo}
        logoPosition={logoPosition}
        logoSize={logoSize}
      />
    );
  }

  // Fall back to layer template (legacy system)
  let layerTemplate = getTemplateById(creative.layout_type);
  
  if (layerTemplate) {
    // Apply branding for v2 templates
    if (isV2Campaign && layerTemplate.templateVersion === 'v2' && brandV2) {
      layerTemplate = applyBrandToTemplate(layerTemplate, brandV2);
    }
    
    return (
      <CreativeRenderer
        creative={creative}
        template={layerTemplate}
        brandLogoUrl={brandLogoUrl}
        className={className}
        editable={editable}
        layerOverrides={layerOverrides}
      />
    );
  }

  // Template not found
  return (
    <div className={`w-full h-full bg-red-100 flex items-center justify-center p-4 text-center ${className}`}>
      <div>
        <p className="text-red-600 font-bold mb-2">Template Not Found</p>
        <p className="text-sm text-red-500">layout_type: {creative.layout_type}</p>
        <p className="text-xs text-muted-foreground mt-2">Check svgTemplates.ts or creativeTemplates.ts</p>
      </div>
    </div>
  );
}

