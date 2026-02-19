import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreativeRenderer, LayerOverrides } from "@/components/CreativeRenderer/CreativeRenderer";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { PublicCampaignRenderer } from "@/components/PublicCampaignRenderer";
import { downloadSVGAsPNG } from "@/components/SVGTemplateRenderer";
import { PublicCampaignJsonRenderer } from "@/components/PublicCampaignJsonRenderer";
import { downloadNodeAsPng } from "@/utils/exportDom";
import { EditorFooter } from "@/components/CreativeEditor/EditorFooter";
import { CanvasViewport } from "@/components/CreativeEditor/CanvasViewport";
import type { CropOffset } from "@/utils/svgImageSlots";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Sparkles, Check, RotateCcw, ChevronUp, ChevronDown, Wand2, Palette, Download, Upload, Image as ImageIcon, Type, Repeat, Settings } from "lucide-react";
import { getTemplateById } from "@/config/creativeTemplates";
import { getSVGTemplate } from "@/config/svgTemplates";
import { SwapLayoutPicker } from "@/components/SwapLayoutPicker";
import type { Database } from "@/integrations/supabase/types";
import { enhanceText } from "@/actions/aiGeneration";
import { loadPublicCampaignDefinition, prefetchPublicTemplateSvgs } from "@/campaigns/publicCampaigns";
import type { PublicCampaignDefinition, PublicCampaignFieldConstraint, PublicCampaignTemplate } from "@/types/publicCampaign";
import { hardClampToConstraints, normalizeNewlines } from "@/campaigns/constraints/validate";
import type { PublicDraftCreative } from "@/campaigns/drafts/storage";
import { deleteDraft, updateDraft } from "@/campaigns/drafts/storage";
import { generateNewClientStarter } from "@/campaigns/generation/generateNewClientStarter";
import type { SocialCopy, Campaign as CampaignV2 } from "@/types/campaign";
import { getSocialCopyFromCampaign } from "@/utils/socialCopyHelpers";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];
type DesignSystemCampaign = {
  id: string;
  title: string;
  description: string;
  postTypeSequence: string[];
};
type DesignSystemPostType = {
  id: string;
  title: string;
  requiredFields: string[];
  allowedLayoutIds: string[];
  copyTemplates: { slots: Record<string, string[]>; captions: string[] };
};
type DesignSystemLayout = {
  id: string;
  title: string;
  vibe_tags: Array<'clean' | 'luxury' | 'girly'>;
  renderer: { type: 'svgTemplate' | 'layerTemplate' | 'publicTemplate'; templateId: string };
};

type EditorSnapshot = {
  timestamp: number;
  // Text fields
  headerText: string;
  descriptionText: string;
  ctaText: string;
  contentText: string;
  // Images
  publicImage: string | null;
  publicImage1: string | null;
  publicImage2: string | null;
  publicImage3: string | null;
  backgroundImageUrl: string | null;
  imageCropOffsets: Record<string, { offsetX: number; offsetY: number }>;
  // Colors
  publicPrimary: string;
  headerColor: string;
  descriptionColor: string;
  contentColor: string;
  ctaTextColor: string;
  ctaBgColor: string | null;
  // Visibility toggles
  showHeader: boolean;
  showDescription: boolean;
  showCta: boolean;
  showBody: boolean;
  showLogo: boolean;
};


// ---------------------------------------------------------------------------
// Template sampleFields lookup (mirrors the edge function's TEMPLATE_SAMPLE_FIELDS)
// Used to populate empty text fields when swapping layouts.
// ---------------------------------------------------------------------------
const TEMPLATE_SAMPLE_FIELDS: Record<string, Record<string, string>> = {
  feed_photo_spotlight_minimal:    { text_1: '@{{handle}}' },
  feed_01_spotlight_polaroid:      { subheading: 'soft pink BIAB', text_1: '@{{handle}}' },
  feed_01_spotlight_noframe_label: { headline: 'new set', text_1: '@{{handle}}' },
  feed_02_grid2_sidebyside:        { headline: 'new set', text_1: '@{{handle}}' },
  feed_02_grid2_stacked:           { headline: 'new set', text_1: '@{{handle}}' },
  feed_grid2_collage:              { text_1: '@{{handle}}' },
  feed_03_grid3_hero_left:         { headline: "Which one's your fave?", text_1: '@{{handle}}' },
  feed_03_grid3_equal:             { headline: "Which one's your fave?", text_1: '@{{handle}}' },
  feed_grid3_collage_editorial:    { text_1: '@{{handle}}' },
  feed_04_beforeafter_side_labels: { headline: 'Before', subheading: 'After', cta: 'Infill refresh', text_1: '@{{handle}}' },
  feed_04_beforeafter_stack_labels:{ headline: 'Before', subheading: 'After', cta: 'Infill refresh', text_1: '@{{handle}}' },
  feed_booking_nudge_sticker_corner: { headline: 'DM to book', text_1: '@{{handle}}' },
  feed_05_booking_cta_bar:         { headline: 'DM to book', text_1: '@{{handle}}' },
  feed_05_booking_slots_panel:     { headline: 'AVAILABLE APPOINTMENTS', subheading: 'AUGUST', text_1: '@{{handle}}' },
  story_01_bts_label_top:          { headline: "Today's set", text_1: '@{{handle}}' },
  story_01_bts_label_timestamp:    { headline: '11:00 AM', subheading: 'pilates done & pictures', text_1: '@{{handle}}' },
  story_bts_phone_frame:           { headline: 'BTS', text_1: '@{{handle}}' },
  story_02_slots_week:             { headline: 'AVAILABLE APPOINTMENTS', subheading: 'AUGUST', text_1: '@{{handle}}' },
  story_02_slots_day:              { headline: 'AVAILABLE', subheading: 'Appointments', text_1: 'FRIDAY, OCT 14' },
  feed_photo_stack_3:              { headline: 'new set', cta: 'Book now', text_1: '@{{handle}}' },
  layout_offer:                    { headline: 'SPECIAL OFFER', subheading: '20% off your first visit', cta: 'DM to book' },
  layout_feature:                  { headline: 'NEW CLIENT ENERGY', subheading: '20% off your first visit', cta: 'BOOK NOW' },
  layout_before_after:             { headline: 'Before & After', cta: 'Book now', text_1: '@{{handle}}' },
  layout_photo_showcase:           { headline: 'new set', cta: 'Book now', text_1: '@{{handle}}' },
  layout_phone_camera:             { headline: 'BTS', text_1: '@{{handle}}' },
};

/** Resolve {{handle}} and similar tokens using the current content_text as handle source */
function resolveClientTokens(text: string, currentContentText: string): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
    if (key === 'handle') {
      // Derive handle from existing content_text (which is typically @handle)
      const match = currentContentText.match(/^@(.+)/);
      return match ? match[1] : '';
    }
    return '';
  });
}

// Color swatch picker component
interface ColorSwatchPickerProps {
  value: string;
  onChange: (color: string) => void;
  brandColors?: string[];
}

function ColorSwatchPicker({ value, onChange, brandColors = [] }: ColorSwatchPickerProps) {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  
  // Build color options from brand colors + defaults
  const defaultColors = ['#101828', '#FFFFFF'];
  const allColors = [
    ...brandColors.filter(Boolean), // Remove any null/undefined values
    ...defaultColors
  ];
  
  // Remove duplicates
  const uniqueColors = Array.from(new Set(allColors));
  
  // Check if current value is in the predefined colors
  const isCustomColor = value && !uniqueColors.includes(value);

  return (
    <div className="space-y-2 mt-2">
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Color:</span>
        <div className="flex gap-1.5 flex-wrap">
          {uniqueColors.map((color, idx) => (
            <button
              key={`${color}-${idx}`}
              type="button"
              onClick={() => {
                onChange(color);
                setShowCustomPicker(false);
              }}
              className={`relative w-6 h-6 rounded-full border-2 transition-all ${
                value === color 
                  ? 'border-primary ring-2 ring-primary/30' 
                  : 'border-border hover:border-primary/50'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            >
              {value === color && (
                <Check 
                  className={`absolute inset-0 m-auto h-3 w-3 ${
                    color === '#FFFFFF' || color.toLowerCase() === '#f8f4f9'
                      ? 'text-muted-foreground' 
                      : 'text-white'
                  }`} 
                />
              )}
            </button>
          ))}
          
          {/* Custom color picker button */}
          <button
            type="button"
            onClick={() => setShowCustomPicker(!showCustomPicker)}
            className={`relative w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center ${
              isCustomColor || showCustomPicker
                ? 'border-primary ring-2 ring-primary/30' 
                : 'border-border hover:border-primary/50'
            }`}
            style={{ 
              background: isCustomColor 
                ? value 
                : 'conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)'
            }}
            title="Custom color"
          >
            {!isCustomColor && (
              <Palette className="h-3 w-3 text-white drop-shadow" />
            )}
          </button>
        </div>
      </div>
      
      {showCustomPicker && (
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md border">
          <Input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-12 h-8 p-1 cursor-pointer"
          />
          <Input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#000000"
            className="flex-1 h-8 text-xs font-mono"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowCustomPicker(false)}
            className="h-8 px-2"
          >
            Done
          </Button>
        </div>
      )}
    </div>
  );
}

interface TextColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  brandColors?: string[];
}

function TextColorPicker({ value, onChange, brandColors = [] }: TextColorPickerProps) {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const defaultColors = ['#101828', '#FFFFFF'];
  const allColors = [
    ...brandColors.filter(Boolean),
    ...defaultColors,
  ];
  const uniqueColors = Array.from(new Set(allColors));
  const normalizedValue = value?.startsWith('#') ? value : `#${value}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="h-5 w-5 rounded-full border border-border shadow-sm"
          style={{ backgroundColor: value }}
          aria-label={`Text color ${value}`}
        />
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2">
        <div className="flex flex-wrap gap-1.5">
          {uniqueColors.map((color, idx) => (
            <button
              key={`${color}-${idx}`}
              type="button"
              onClick={() => onChange(color)}
              className={`relative h-6 w-6 rounded-full border-2 transition-all ${
                value === color
                  ? 'border-primary ring-2 ring-primary/30'
                  : 'border-border hover:border-primary/50'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            >
              {value === color && (
                <Check
                  className={`absolute inset-0 m-auto h-3 w-3 ${
                    color === '#FFFFFF' || color.toLowerCase() === '#f8f4f9'
                      ? 'text-muted-foreground'
                      : 'text-white'
                  }`}
                />
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowCustomPicker((prev) => !prev)}
            className={`relative h-6 w-6 rounded-full border-2 transition-all ${
              showCustomPicker
                ? 'border-primary ring-2 ring-primary/30'
                : 'border-border hover:border-primary/50'
            }`}
            style={{ background: 'conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)' }}
            title="Custom color"
            aria-label="Custom color"
          />
        </div>
        {showCustomPicker && (
          <div className="mt-2 flex items-center gap-2">
            <Input
              type="color"
              value={normalizedValue}
              onChange={(e) => onChange(e.target.value)}
              className="h-8 w-12 cursor-pointer p-1"
              aria-label="Pick custom color"
            />
            <Input
              type="text"
              value={normalizedValue}
              onChange={(e) => {
                const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
                onChange(next);
              }}
              placeholder="#000000"
              className="h-8 flex-1 text-xs font-mono"
              aria-label="Custom color hex"
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

const normalizePresetText = (value: string) =>
  value.replace(/\\n/g, '\n').replace(/\/n/g, '\n');

const wrapTextToConstraints = (
  value: string,
  constraint: PublicCampaignFieldConstraint,
  newlineToken: string,
) => {
  let normalized = normalizeNewlines(value || "", newlineToken);

  if (constraint.requiresNewlines && !normalized.includes("\n") && constraint.maxCharsPerLine) {
    const words = normalized.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";

    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (next.length > constraint.maxCharsPerLine) {
        if (line) lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);

    const maxLines = constraint.maxLines ?? lines.length;
    normalized = lines.slice(0, maxLines).join("\n");
  }

  return hardClampToConstraints(normalized, constraint, newlineToken);
};

const clampPublicFields = (
  fields: Record<string, string>,
  campaign?: PublicCampaignDefinition | null,
  templateId?: string | null,
) => {
  if (!campaign || !templateId) return fields;
  const constraints = campaign.constraints?.byTemplate?.[templateId];
  if (!constraints) return fields;

  const newlineToken = campaign.generationRules?.default?.newlineToken ?? "\n";
  const next: Record<string, string> = {};

  Object.entries(fields).forEach(([key, value]) => {
    const rule = constraints[key];
    next[key] = rule ? wrapTextToConstraints(value, rule, newlineToken) : value;
  });

  return next;
};

export default function CreativeEditor({ draft }: { draft?: PublicDraftCreative } = {}) {
  const { workspaceId, campaignId, creativeId } = useParams<{ 
    workspaceId: string; 
    campaignId?: string;
    creativeId?: string;
  }>();
  const sidebarCollapsible = "offcanvas";
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isDraft = !!draft;
  const [publicCampaign, setPublicCampaign] = useState<PublicCampaignDefinition | null>(null);
  const [publicTemplateId, setPublicTemplateId] = useState<string | null>(null);
  const [publicTemplateFile, setPublicTemplateFile] = useState<string | null>(null);
  const [publicTemplateLayoutFile, setPublicTemplateLayoutFile] = useState<string | null>(null);
  const [publicIndustry, setPublicIndustry] = useState<string | null>(null);
  const [publicImage, setPublicImage] = useState<string | null>(null);
  const [publicImage1, setPublicImage1] = useState<string | null>(null);
  const [publicImage2, setPublicImage2] = useState<string | null>(null);
  const [publicImage3, setPublicImage3] = useState<string | null>(null);
  const [publicRenderedSvg, setPublicRenderedSvg] = useState<string>('');
  const publicJsonExportRef = useRef<HTMLDivElement | null>(null);
  const [publicPrimary, setPublicPrimary] = useState<string>('#111111');
  const [contentText, setContentText] = useState<string>('');
  const [activePublicField, setActivePublicField] = useState<'headline' | 'subheading' | 'text_1' | 'cta' | null>(null);
  const [activeImageSlot, setActiveImageSlot] = useState<'image' | 'image_1' | 'image_2' | 'image_3' | null>(null);
  const [positioningSlot, setPositioningSlot] = useState<'image' | 'image_1' | 'image_2' | 'image_3' | null>(null);
  const [imageCropOffsets, setImageCropOffsets] = useState<Record<string, { offsetX: number; offsetY: number }>>({});
  const [canvasTextOverrides, setCanvasTextOverrides] = useState<Record<string, string>>({});
  const [backgroundImageUrl, setBackgroundImageUrl] = useState<string | null>(null);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'brand' | 'uploads' | 'elements' | 'text' | 'settings'>('brand');
  const [userUploads, setUserUploads] = useState<string[]>([]);
  const [uploadsLoading, setUploadsLoading] = useState(false);
  const [uploadsError, setUploadsError] = useState<string | null>(null);
  
  // Lock page scrolling while the editor is mounted
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const parsePublicLayoutType = (layoutType: string): { publicCampaignId: string; templateId: string } | null => {
    // format: public:<campaignId>:<templateId>
    const parts = layoutType.split(':');
    if (parts.length < 3) return null;
    return { publicCampaignId: parts[1], templateId: parts.slice(2).join(':') };
  };

  /**
   * Determine how many distinct images a template requires.
   *   1 = single background_image_url
   *   2 = background_variants.image_1 + image_2
   *   3 = background_variants.image_1 + image_2 + image_3
   * We inspect the template's `fields` array from the loaded campaign definition.
   * Falls back to a static list for well-known IDs when the definition isn't loaded yet.
   */
  const getTemplateImageCount = (tplId?: string | null, def?: PublicCampaignDefinition | null): number => {
    // Try the campaign definition first (most reliable)
    if (tplId && def) {
      const tpl = def.templates.find((t) => t.id === tplId);
      const fields: string[] = (tpl as any)?.fields ?? [];
      if (fields.includes('image_3')) return 3;
      if (fields.includes('image_1') || fields.includes('image_2')) return 2;
    }
    // Static fallback for known template IDs (before campaign def is loaded)
    if (tplId) {
      if (/grid3|photo_stack_3|collage_editorial/i.test(tplId)) return 3;
      if (/grid2|before_?after|proof|collage(?!_editorial)/i.test(tplId)) return 2;
    }
    return 1;
  };

  // Keep a slim backward-compat helper used in a few places
  const isBeforeAfterTemplate = (templateId?: string | null) =>
    getTemplateImageCount(templateId, publicCampaign) >= 2;

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAutoCreating, setIsAutoCreating] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [creative, setCreative] = useState<Creative | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [brandSettings, setBrandSettings] = useState<BrandSettings | null>(null);
  const [campaignCreatives, setCampaignCreatives] = useState<Creative[]>([]);

  const [designManifest, setDesignManifest] = useState<{
    campaigns: DesignSystemCampaign[];
    postTypes: DesignSystemPostType[];
    layouts: DesignSystemLayout[];
  } | null>(null);
  const [designManifestLoading, setDesignManifestLoading] = useState(false);
  const [designManifestError, setDesignManifestError] = useState<string | null>(null);
  const [dsSlotValues, setDsSlotValues] = useState<Record<string, string>>({});
  const [dsCaption, setDsCaption] = useState<string>("");
  const [dsLayoutId, setDsLayoutId] = useState<string | null>(null);
  const [dsPostTypeId, setDsPostTypeId] = useState<string | null>(null);
  const [dsRegenerating, setDsRegenerating] = useState(false);
  
  // Cache of public campaign definitions for thumbnail rendering
  const [publicCampaignsCache, setPublicCampaignsCache] = useState<Record<string, PublicCampaignDefinition>>({});
  const [designSystemPublicCampaign, setDesignSystemPublicCampaign] = useState<PublicCampaignDefinition | null>(null);

  const isPublicCreative = useMemo(() => {
    const lt = (creative as any)?.layout_type as string | undefined;
    return !isDraft && typeof lt === 'string' && lt.startsWith('public:');
  }, [isDraft, (creative as any)?.layout_type]);

  const isDesignSystemCreative = useMemo(() => {
    return Boolean((creative as any)?.layout_id && (creative as any)?.post_type_id);
  }, [creative]);

  // Weekly-pack swap layout state
  const [swapPickerOpen, setSwapPickerOpen] = useState(false);

  const weeklyPackMeta = useMemo(() => {
    const sv = (creative as any)?.slot_values;
    if (!sv || typeof sv !== 'object') return null;
    const packId = sv._pack_id as string | undefined;
    const slotId = sv._slot_id as string | undefined;
    if (!packId || !slotId) return null;
    return { packId, slotId };
  }, [creative]);

  const isWeeklyPackCreative = Boolean(weeklyPackMeta);

  const handleSwapLayout = async (newTemplateId: string) => {
    if (!creative || !weeklyPackMeta) return;
    const layoutType = `public:design-system:${newTemplateId}`;
    try {
      setSaving(true);

      // Reconcile text: for any currently-empty field, fill from new template's sampleFields
      const samples = TEMPLATE_SAMPLE_FIELDS[newTemplateId] ?? {};
      const currentContent = contentText || '';
      const resolve = (val: string) => resolveClientTokens(val, currentContent);

      const newHeader = headerText || (samples.headline ? resolve(samples.headline) : '');
      const newDescription = descriptionText || (samples.subheading ? resolve(samples.subheading) : '');
      const newCta = ctaText || (samples.cta ? resolve(samples.cta) : '');
      const newContent = contentText || (samples.text_1 ? resolve(samples.text_1) : '');

      const { error } = await supabase
        .from('creatives')
        .update({
          layout_type: layoutType,
          layout_id: newTemplateId,
          header_text: newHeader,
          description_text: newDescription,
          cta_text: newCta,
          content_text: newContent,
          show_header: Boolean(newHeader),
          show_description: Boolean(newDescription),
          show_cta: Boolean(newCta),
        })
        .eq('id', creative.id);
      if (error) throw error;

      // Update local state
      setHeaderText(newHeader);
      setDescriptionText(newDescription);
      setCtaText(newCta);
      setContentText(newContent);
      setShowHeader(Boolean(newHeader));
      setShowDescription(Boolean(newDescription));
      setShowCta(Boolean(newCta));

      setCreative((prev) =>
        prev ? {
          ...prev,
          layout_type: layoutType,
          layout_id: newTemplateId,
          header_text: newHeader,
          description_text: newDescription,
          cta_text: newCta,
          content_text: newContent,
          show_header: Boolean(newHeader),
          show_description: Boolean(newDescription),
          show_cta: Boolean(newCta),
        } as any : prev,
      );
      toast({ title: "Layout swapped", description: `Now using ${newTemplateId}` });
    } catch (err: any) {
      toast({
        title: "Swap failed",
        description: err.message || "Could not update layout",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const designSystemJsonTemplate = useMemo(() => {
    if (!designSystemPublicCampaign) return null;
    const layoutId = (creative as any)?.layout_id as string | undefined;
    if (!layoutId) return null;
    return designSystemPublicCampaign.templates.find((tpl) => tpl.id === layoutId) ?? null;
  }, [designSystemPublicCampaign, (creative as any)?.layout_id]);

  const useDesignSystemJson = useMemo(() => {
    if (isDraft || !isDesignSystemCreative) return false;
    return Boolean(designSystemJsonTemplate?.layoutFile);
  }, [isDraft, isDesignSystemCreative, designSystemJsonTemplate]);

  const designLayoutsById = useMemo(() => {
    const entries = (designManifest?.layouts || []).map((layout) => [layout.id, layout]);
    return Object.fromEntries(entries) as Record<string, DesignSystemLayout>;
  }, [designManifest]);

  const designPostTypesById = useMemo(() => {
    const entries = (designManifest?.postTypes || []).map((postType) => [postType.id, postType]);
    return Object.fromEntries(entries) as Record<string, DesignSystemPostType>;
  }, [designManifest]);

  const designCampaignDefinition = useMemo(() => {
    if (!campaign?.preset_id || !designManifest?.campaigns) return null;
    return designManifest.campaigns.find((item) => item.id === campaign.preset_id) || null;
  }, [campaign?.preset_id, designManifest]);

  const designPostTypeDefinition = useMemo(() => {
    if (!dsPostTypeId) return null;
    return designPostTypesById[dsPostTypeId] || null;
  }, [dsPostTypeId, designPostTypesById]);

  const designSlotKeys = useMemo(() => {
    return Object.keys(designPostTypeDefinition?.copyTemplates?.slots || {});
  }, [designPostTypeDefinition]);
  
  // Local state for editing
  const [headerText, setHeaderText] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [showHeader, setShowHeader] = useState(true);
  const [showDescription, setShowDescription] = useState(true);
  const [showCta, setShowCta] = useState(true);
  const [showBody, setShowBody] = useState(true);
  const [showLogo, setShowLogo] = useState(true);
  
  // Social copy state (separate from on-image text)
  const [socialCopyText, setSocialCopyText] = useState("");
  const [socialCopyId, setSocialCopyId] = useState<string | null>(null);
  
  // Color state
  const [headerColor, setHeaderColor] = useState("#101828");
  const [descriptionColor, setDescriptionColor] = useState("#101828");
  const [contentColor, setContentColor] = useState("#101828");
  const [ctaTextColor, setCtaTextColor] = useState("#FFFFFF");
  const [ctaBgColor, setCtaBgColor] = useState<string | null>(null);
  const handleHeaderColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setHeaderColor(color);
  };
  const handleDescriptionColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setDescriptionColor(color);
  };
  const handleContentColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setContentColor(color);
  };
  const handleCtaTextColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setCtaTextColor(color);
  };
  
  // Theme toggle state
  const [useBrandColors, setUseBrandColors] = useState(false);

  // Logo positioning state
  const [logoPosition, setLogoPosition] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('bottom-right');
  const [logoSize, setLogoSize] = useState<number>(1.0); // Scale factor: 0.5 to 2.0
  const [logoLayerId, setLogoLayerId] = useState<string | null>(null);
  const [layerOverrides, setLayerOverrides] = useState<LayerOverrides>({});

  // AI enhancement state
  const [showHeaderAI, setShowHeaderAI] = useState(false);
  const [showSocialCopyAI, setShowSocialCopyAI] = useState(false);
  const [headerAIPrompt, setHeaderAIPrompt] = useState('');
  const [socialCopyAIPrompt, setSocialCopyAIPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState<'header' | 'social_copy' | null>(null);
  
  // Template-aware AI generation state
  const [generatingText, setGeneratingText] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);

  // History for undo/redo (using refs to avoid React timing issues)
  const historyRef = useRef<EditorSnapshot[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const [historyVersion, setHistoryVersion] = useState(0); // Just for re-render
  const skipSnapshotRef = useRef(false);
  const [autoSaveTimer, setAutoSaveTimer] = useState<NodeJS.Timeout | null>(null);
  const isAutoCreatingRef = useRef(false);
  const hasAutoCreatedRef = useRef(false);
  const creativeCacheRef = useRef<
    Map<string, { creative: Creative; campaign: Campaign | null; campaignCreatives: Creative[]; brandSettings: BrandSettings | null }>
  >(new Map());

  // Preserve initial values to support reset
  const initialValuesRef = useRef<{
    creative: Creative;
    headerText: string;
    descriptionText: string;
    ctaText: string;
    showCta: boolean;
    showLogo: boolean;
    showHeader: boolean;
    showDescription: boolean;
    showBody: boolean;
    headerColor: string;
    descriptionColor: string;
    contentColor: string;
    ctaTextColor: string;
    airdropIgnoreColor: string | null;
    airdropAcceptColor: string | null;
    ctaBgColor: string | null;
    useBrandColors: boolean;
    logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    logoSize: number;
    layerOverrides: LayerOverrides;
    backgroundImageUrl: string | null;
    backgroundVariants: Record<string, any> | null;
    strip_1: string | null;
    strip_2: string | null;
    strip_3: string | null;
    strip_4: string | null;
    strip_5: string | null;
    strip_6: string | null;
    strip_7: string | null;
    strip_8: string | null;
  } | null>(null);
  
  const template = creative ? getTemplateById(creative.layout_type) : null;

  // Build array of all brand colors for color pickers
  // Note: Check both 'colors' and 'colours' (British spelling) fields
  const colorsArray = Array.isArray(brandSettings?.colors)
    ? (brandSettings?.colors as any[]).filter((v) => typeof v === 'string') as string[]
    : [];
  
  // Handle 'colours' which can be Json (array, object, etc.)
  let coloursArray: string[] = [];
  if (brandSettings?.colours) {
    if (Array.isArray(brandSettings.colours)) {
      coloursArray = (brandSettings.colours as any[]).filter((v) => typeof v === 'string') as string[];
    } else if (typeof brandSettings.colours === 'object' && brandSettings.colours !== null) {
      // If it's an object, try to extract array values
      const coloursObj = brandSettings.colours as any;
      coloursArray = Object.values(coloursObj).filter(v => typeof v === 'string') as string[];
    } else if (typeof brandSettings.colours === 'string') {
      coloursArray = [brandSettings.colours];
    }
  }
  
  const allBrandColors = [
    brandSettings?.primary_colour,
    brandSettings?.secondary_colour,
    ...colorsArray,
    ...coloursArray,
  ].filter(Boolean) as string[];
  
  // Remove duplicates
  const uniqueBrandColors = Array.from(new Set(allBrandColors));
  
  // Debug: log brand colors
  console.log('[CreativeEditor] Brand Colors:', {
    primary: brandSettings?.primary_colour,
    secondary: brandSettings?.secondary_colour,
    colors: brandSettings?.colors,
    colours: brandSettings?.colours,
    coloursArray,
    allBrandColors: uniqueBrandColors
  });

  const uploadsPathPrefix = useMemo(() => {
    if (!user?.id) return null;
    return `user-uploads/${user.id}`;
  }, [user?.id]);

  const loadUserUploads = async () => {
    if (!uploadsPathPrefix) return;
    setUploadsLoading(true);
    setUploadsError(null);
    try {
      const { data, error } = await supabase.storage
        .from('generated-content')
        .list(uploadsPathPrefix, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' },
        });

      if (error) throw error;

      const urls =
        data?.map((item) => {
          const { data: publicUrlData } = supabase.storage
            .from('generated-content')
            .getPublicUrl(`${uploadsPathPrefix}/${item.name}`);
          return publicUrlData.publicUrl;
        }) ?? [];

      setUserUploads(urls.filter(Boolean));
    } catch (err: any) {
      console.error('[CreativeEditor] Failed to load user uploads', err);
      setUploadsError(err?.message || 'Failed to load uploads');
    } finally {
      setUploadsLoading(false);
    }
  };

  const getLogoLayer = (tpl = template) =>
    tpl?.layers.find(
      (l) =>
        l.type === 'logo' ||
        l.role === 'logo' ||
        (l.id && l.id.toLowerCase().includes('logo')),
    );

  const getLogoLayerId = (tpl = template) => getLogoLayer(tpl)?.id ?? null;

  const deriveLogoCorner = (x: number, y: number, width: number, height: number, canvasWidth: number, canvasHeight: number) => {
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const vertical = centerY < canvasHeight / 2 ? 'top' : 'bottom';
    const horizontal = centerX < canvasWidth / 2 ? 'left' : 'right';
    return `${vertical}-${horizontal}` as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  };

  const buildLogoOverride = (
    position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
    size: number = 1.0,
    tpl = template,
    id = logoLayerId,
  ) => {
    const targetId = id ?? getLogoLayerId(tpl);
    const logoLayer = tpl?.layers.find((l) => l.id === targetId);
    if (!tpl || !logoLayer) return undefined;

    const margin = 40;
    const baseWidth = logoLayer.width ?? 160;
    const baseHeight = logoLayer.height ?? 80;
    const width = baseWidth * size;
    const height = baseHeight * size;
    const canvasWidth = tpl.canvasWidth;
    const canvasHeight = tpl.canvasHeight;

    const positions = {
      'top-left': { x: margin, y: margin },
      'top-right': { x: canvasWidth - width - margin, y: margin },
      'bottom-left': { x: margin, y: canvasHeight - height - margin },
      'bottom-right': { x: canvasWidth - width - margin, y: canvasHeight - height - margin },
    };

    return { ...positions[position], width, height };
  };

  const deriveInitialLogoPosition = (overrides: LayerOverrides, tpl = template, id = logoLayerId) => {
    const targetId = id ?? getLogoLayerId(tpl);
    const logoLayer = tpl?.layers.find((l) => l.id === targetId);
    if (!tpl || !logoLayer) return 'bottom-right' as const;

    const applied = (overrides['logo'] as any) || {};
    const x = applied.x ?? logoLayer.x ?? 0;
    const y = applied.y ?? logoLayer.y ?? 0;
    const width = applied.width ?? logoLayer.width ?? 160;
    const height = applied.height ?? logoLayer.height ?? 80;
    return deriveLogoCorner(x, y, width, height, tpl.canvasWidth, tpl.canvasHeight);
  };

  const deriveInitialLogoSize = (overrides: LayerOverrides, tpl = template, id = logoLayerId) => {
    const targetId = id ?? getLogoLayerId(tpl);
    const logoLayer = tpl?.layers.find((l) => l.id === targetId);
    if (!tpl || !logoLayer) return 1.0;

    const applied = (overrides['logo'] as any) || {};
    const currentWidth = applied.width ?? logoLayer.width ?? 160;
    const baseWidth = logoLayer.width ?? 160;
    return currentWidth / baseWidth;
  };
  
  useEffect(() => {
    if (!isDraft && creativeId && currentWorkspace) {
      loadCreative();
    }
  }, [isDraft, creativeId, currentWorkspace]);

  useEffect(() => {
    if (uploadsPathPrefix) {
      loadUserUploads();
    }
  }, [uploadsPathPrefix]);

  // Draft mode: load public campaign definition and optionally prefill fields with AI.
  useEffect(() => {
    if (!isDraft || !draft) return;
    if (!currentWorkspace?.id) return;

    let cancelled = false;
    setLoading(true);

    (async () => {
      const def = await loadPublicCampaignDefinition(draft.publicCampaignId);
      if (cancelled) return;
      setPublicCampaign(def);
      setPublicIndustry(draft.industry);
      setPublicTemplateId(draft.templateId);
      const tpl = def.templates.find((t) => t.id === draft.templateId);
      setPublicTemplateFile(tpl?.file ?? null);
      setPublicTemplateLayoutFile(tpl?.layoutFile ?? null);
      setPublicPrimary(draft.primary || def.uiOptions.shared.primary?.[0] || '#111111');

      setPublicImage(draft.image ?? null);
      setPublicImage1(draft.image_1 ?? null);
      setPublicImage2(draft.image_2 ?? null);

      // Seed text fields from draft (presets) immediately.
      const seeded = draft.fields || {};
      setHeaderText(seeded.headline || '');
      setDescriptionText(seeded.subheading || '');
      setCtaText(seeded.cta || '');
      setContentText(seeded.text_1 || '');

      // Optional AI prefill within constraints.
      if (draft.prefillWithAI) {
        try {
          const payload = await generateNewClientStarter({
            workspaceId: currentWorkspace.id,
            campaign: def,
            industry: draft.industry,
            format: draft.format,
            templateId: draft.templateId,
            primary: draft.primary || def.uiOptions.shared.primary?.[0] || '#111111',
            image: draft.templateId === 'post_3_proof' ? undefined : draft.image,
            image_1: draft.templateId === 'post_3_proof' ? draft.image_1 : undefined,
            image_2: draft.templateId === 'post_3_proof' ? draft.image_2 : undefined,
            selections: { headline: null, subheading: null, text_1: null, cta: null },
          });
          if (cancelled) return;
          setHeaderText(payload.fields.headline || '');
          setDescriptionText(payload.fields.subheading || '');
          setCtaText(payload.fields.cta || '');
          setContentText(payload.fields.text_1 || '');
          updateDraft(draft.id, { fields: payload.fields, prefillWithAI: false });
        } catch (e) {
          console.warn('[CreativeEditor] Draft AI prefill failed, using presets.', e);
          updateDraft(draft.id, { prefillWithAI: false });
        }
      }

      setLoading(false);
    })().catch((e) => {
      console.error('[CreativeEditor] Failed to load public draft campaign:', e);
      if (!cancelled) {
        setLoading(false);
        toast({
          title: 'Failed to load template',
          description: e?.message || 'Could not load campaign.json',
          variant: 'destructive',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isDraft, draft?.id, currentWorkspace?.id]);

  // DB mode: if this is a saved public creative, load the public campaign definition for rendering.
  useEffect(() => {
    if (!isPublicCreative || !creative) return;
    const parsed = parsePublicLayoutType((creative as any).layout_type);
    if (!parsed) return;

    let cancelled = false;
    (async () => {
      const def = await loadPublicCampaignDefinition(parsed.publicCampaignId);
      if (cancelled) return;
      setPublicCampaign(def);
      setPublicTemplateId(parsed.templateId);
      const tpl = def.templates.find((t) => t.id === parsed.templateId);
      setPublicTemplateFile(tpl?.file ?? null);
      setPublicTemplateLayoutFile(tpl?.layoutFile ?? null);
      setPublicIndustry((campaign as any)?.industry ?? null);
      setPublicPrimary((creative as any).cta_bg_color || def.uiOptions.shared.primary?.[0] || '#111111');
      setHeaderText((creative as any).header_text || '');
      setDescriptionText((creative as any).description_text || '');
      setCtaText((creative as any).cta_text || '');
      setContentText((creative as any).content_text || '');
      setShowHeader((creative as any).show_header ?? true);
      setShowDescription((creative as any).show_description ?? true);
      setShowCta((creative as any).show_cta ?? true);

      const variants = (creative as any).background_variants as any;
      const assignments = (creative as any).image_assignments as any;
      setShowBody(variants?.show_text_1 ?? true);
      setContentColor(variants?.text_1_color || "#101828");
      const imageCount = getTemplateImageCount(parsed.templateId, def);
      if (imageCount >= 2) {
        const image1 = variants?.image_1 ?? assignments?.image_1 ?? null;
        const image2 = variants?.image_2 ?? assignments?.image_2 ?? null;
        setPublicImage1(image1);
        setPublicImage2(image2);
        if (imageCount >= 3) {
          setPublicImage3(variants?.image_3 ?? null);
        } else {
          setPublicImage3(null);
        }
        // Also set publicImage from background_image_url as fallback
        setPublicImage((creative as any).background_image_url ?? null);
      } else {
        const image = (creative as any).background_image_url ?? assignments?.image ?? null;
        setPublicImage(image);
        setPublicImage1(null);
        setPublicImage2(null);
        setPublicImage3(null);
      }
      
      // Load saved image crop offsets (focal point positions)
      if (variants?.image_offsets) {
        setImageCropOffsets(variants.image_offsets);
      }
      // Load saved per-layer text overrides (for staticText-only layers)
      if (variants?.text_overrides && typeof variants.text_overrides === 'object') {
        setCanvasTextOverrides(variants.text_overrides as Record<string, string>);
      }
    })().catch((e) => console.error('[CreativeEditor] Failed to load public campaign for saved creative:', e));

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when creative identity changes, NOT on text edits
  }, [isPublicCreative, (creative as any)?.id, (creative as any)?.layout_type]);

  // Local fallback: use design-system JSON pack even when layout_type is still legacy
  useEffect(() => {
    if (isPublicCreative || !useDesignSystemJson || !creative || !designSystemPublicCampaign || !designSystemJsonTemplate) {
      return;
    }

    const templateId = designSystemJsonTemplate.id;
    const variants = (creative as any).background_variants as any;
    const assignments = (creative as any).image_assignments as any;
    const imageCount = getTemplateImageCount(templateId, designSystemPublicCampaign);

    setPublicCampaign(designSystemPublicCampaign);
    setPublicTemplateId(templateId);
    setPublicTemplateFile(designSystemJsonTemplate.file ?? null);
    setPublicTemplateLayoutFile(designSystemJsonTemplate.layoutFile ?? null);
    setPublicIndustry((campaign as any)?.industry ?? null);
    setPublicPrimary((creative as any).cta_bg_color || designSystemPublicCampaign.uiOptions.shared.primary?.[0] || '#111111');
    setHeaderText((creative as any).header_text || '');
    setDescriptionText((creative as any).description_text || '');
    setCtaText((creative as any).cta_text || '');
    setContentText((creative as any).content_text || '');
    setShowHeader((creative as any).show_header ?? true);
    setShowDescription((creative as any).show_description ?? true);
    setShowCta((creative as any).show_cta ?? true);
    setShowBody(variants?.show_text_1 ?? true);

    if (imageCount >= 2) {
      const image1 = variants?.image_1 ?? assignments?.image_1 ?? null;
      const image2 = variants?.image_2 ?? assignments?.image_2 ?? null;
      setPublicImage1(image1);
      setPublicImage2(image2);
      if (imageCount >= 3) {
        setPublicImage3(variants?.image_3 ?? null);
      } else {
        setPublicImage3(null);
      }
      setPublicImage((creative as any).background_image_url ?? null);
    } else {
      const image = (creative as any).background_image_url ?? assignments?.image ?? null;
      setPublicImage(image);
      setPublicImage1(null);
      setPublicImage2(null);
      setPublicImage3(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when creative identity or definition changes, NOT on text edits
  }, [
    isPublicCreative,
    useDesignSystemJson,
    designSystemPublicCampaign,
    designSystemJsonTemplate,
    (creative as any)?.id,
    (creative as any)?.layout_type,
  ]);

  // Load public campaign definitions for all public creatives in the campaign (for thumbnails)
  useEffect(() => {
    if (campaignCreatives.length === 0) return;

    const publicCampaignIds = new Set<string>();
    campaignCreatives.forEach((c) => {
      const lt = (c as any).layout_type as string | undefined;
      if (typeof lt === 'string' && lt.startsWith('public:')) {
        const parsed = parsePublicLayoutType(lt);
        if (parsed && !publicCampaignsCache[parsed.publicCampaignId]) {
          publicCampaignIds.add(parsed.publicCampaignId);
        }
      }
    });

    if (publicCampaignIds.size === 0) return;

    let cancelled = false;
    (async () => {
      const newDefs: Record<string, PublicCampaignDefinition> = {};
      await Promise.all(
        Array.from(publicCampaignIds).map(async (cid) => {
          try {
            const def = await loadPublicCampaignDefinition(cid);
            if (!cancelled) newDefs[cid] = def;
          } catch (e) {
            console.warn(`[CreativeEditor] Could not load public campaign def for thumbnails: ${cid}`, e);
          }
        })
      );
      if (!cancelled && Object.keys(newDefs).length > 0) {
        setPublicCampaignsCache((prev) => ({ ...prev, ...newDefs }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [campaignCreatives]);

  // Helper function to create a snapshot of current editor state
  const createSnapshot = (): EditorSnapshot => ({
    timestamp: Date.now(),
    headerText,
    descriptionText,
    ctaText,
    contentText,
    publicImage,
    publicImage1,
    publicImage2,
    publicImage3,
    backgroundImageUrl,
    imageCropOffsets,
    publicPrimary,
    headerColor,
    descriptionColor,
    contentColor,
    ctaTextColor,
    ctaBgColor,
    showHeader,
    showDescription,
    showCta,
    showBody,
    showLogo,
  });

  // Helper function to restore a snapshot
  const restoreSnapshot = (snapshot: EditorSnapshot) => {
    setHeaderText(snapshot.headerText);
    setDescriptionText(snapshot.descriptionText);
    setCtaText(snapshot.ctaText);
    setContentText(snapshot.contentText);
    setPublicImage(snapshot.publicImage);
    setPublicImage1(snapshot.publicImage1);
    setPublicImage2(snapshot.publicImage2);
    setPublicImage3(snapshot.publicImage3);
    setBackgroundImageUrl(snapshot.backgroundImageUrl);
    setImageCropOffsets(snapshot.imageCropOffsets);
    setPublicPrimary(snapshot.publicPrimary);
    setHeaderColor(snapshot.headerColor);
    setDescriptionColor(snapshot.descriptionColor);
    setContentColor(snapshot.contentColor);
    setCtaTextColor(snapshot.ctaTextColor);
    setCtaBgColor(snapshot.ctaBgColor);
    setShowHeader(snapshot.showHeader);
    setShowDescription(snapshot.showDescription);
    setShowCta(snapshot.showCta);
    setShowBody(snapshot.showBody);
    setShowLogo(snapshot.showLogo);
  };

  // Simple function to add current state to history
  const addToHistory = () => {
    if (skipSnapshotRef.current) {
      console.log('[CreativeEditor] addToHistory skipped - skipSnapshotRef is true');
      return;
    }
    
    const snapshot = createSnapshot();
    const history = historyRef.current;
    const idx = historyIndexRef.current;
    
    console.log('[CreativeEditor] addToHistory called', { 
      currentIdx: idx, 
      historyLength: history.length,
      snapshotImage: snapshot.publicImage || snapshot.publicImage1 || snapshot.backgroundImageUrl,
    });
    
    // Check if actually changed from last snapshot
    if (idx >= 0 && idx < history.length) {
      const last = history[idx];
      const { timestamp: _a, ...restLast } = last;
      const { timestamp: _b, ...restNew } = snapshot;
      const lastStr = JSON.stringify(restLast);
      const newStr = JSON.stringify(restNew);
      if (lastStr === newStr) {
        console.log('[CreativeEditor] addToHistory skipped - no change detected');
        return;
      }
      console.log('[CreativeEditor] Change detected, adding snapshot');
    }
    
    // Trim any redo history and add new snapshot
    historyRef.current = [...history.slice(0, idx + 1), snapshot];
    historyIndexRef.current = historyRef.current.length - 1;
    setHistoryVersion(v => v + 1);
    console.log('[CreativeEditor] ✅ Added to history', { newIndex: historyIndexRef.current, totalSnapshots: historyRef.current.length });
  };

  const imageCropOffsetsStr = useMemo(() => JSON.stringify(imageCropOffsets), [imageCropOffsets]);

  const applyCreativeData = (
    data: Creative,
    campaignData: Campaign | null,
    allCreatives: Creative[],
    brandData: BrandSettings | null,
  ) => {
    if (campaignData) {
      setCampaign(campaignData);
      setCampaignCreatives(allCreatives || []);

      // Load social copy for this campaign (default to Instagram short variant)
      const socialCopyArray = getSocialCopyFromCampaign(campaignData);
      const instagramCopy = socialCopyArray.find(
        (copy) => copy.platform === 'instagram' && copy.variant === 'short'
      );

      if (instagramCopy) {
        setSocialCopyText(instagramCopy.text);
        setSocialCopyId(instagramCopy.id);
      } else if (socialCopyArray.length > 0) {
        // Fallback to first entry if instagram not found
        setSocialCopyText(socialCopyArray[0].text);
        setSocialCopyId(socialCopyArray[0].id);
      }
    }

    console.log('[CreativeEditor] Loaded creative', data.id, 'layout_type:', data.layout_type);
    const templateForLoaded = getTemplateById(data.layout_type);
    const svgTemplate = getSVGTemplate(data.layout_type);
    const detectedLogoLayerId = getLogoLayerId(templateForLoaded);
    setLogoLayerId(detectedLogoLayerId);
    setCreative(data);
    setBackgroundImageUrl(data.background_image_url || null);
    
    // Set local edit state
    setHeaderText(data.header_text || "");
    setDescriptionText(data.description_text || "");
    setCtaText(data.cta_text || "");
    setShowHeader(data.show_header ?? true);
    setShowDescription(data.show_description ?? true);
    setShowCta(data.show_cta ?? true);
    setShowBody((data as any).background_variants?.show_text_1 ?? true);
    setShowLogo(data.show_logo ?? false);
    
    // Set color state
    setHeaderColor(data.header_color || "#101828");
    setDescriptionColor(data.description_color || "#101828");
    setContentColor((data as any).background_variants?.text_1_color || "#101828");
    setCtaTextColor(data.cta_text_color || "#FFFFFF");
    setCtaBgColor(data.cta_bg_color || null);
    
    // Set theme toggle based on whether brand colors are applied
    const usingBrand = !!data.cta_bg_color;
    setUseBrandColors(usingBrand);

    // Load layer overrides (empty for SVG templates)
    const loadedOverrides: LayerOverrides = {};
    setLayerOverrides(loadedOverrides);
    setLogoPosition('bottom-right');
    setLogoSize(1.0);

    // Get default values from SVG template (if it exists)
    const getStripDefault = (stripId: string) => {
      if (!svgTemplate) return null;
      const textConfig = svgTemplate.editableText.find(t => t.id === stripId);
      return textConfig?.defaultValue || null;
    };

    // Capture initial values for reset (including all strip fields with template defaults)
    initialValuesRef.current = {
      creative: data,
      headerText: data.header_text || "",
      descriptionText: data.description_text || "",
      ctaText: data.cta_text || "",
      showHeader: data.show_header ?? true,
      showDescription: data.show_description ?? true,
      showBody: (data as any).background_variants?.show_text_1 ?? true,
      showCta: data.show_cta,
      showLogo: data.show_logo,
      headerColor: data.header_color || "#101828",
      descriptionColor: data.description_color || "#101828",
      contentColor: (data as any).background_variants?.text_1_color || "#101828",
      ctaTextColor: data.cta_text_color || "#FFFFFF",
      airdropIgnoreColor: (data as any).airdrop_ignore_color || null,
      airdropAcceptColor: (data as any).airdrop_accept_color || null,
      ctaBgColor: data.cta_bg_color || null,
      backgroundImageUrl: data.background_image_url || null,
      backgroundVariants: (data as any).background_variants || null,
      useBrandColors: usingBrand,
      logoPosition: 'bottom-right',
      logoSize: 1.0,
      layerOverrides: {},
      strip_1: (data as any).strip_1 || getStripDefault('t1-strip-1'),
      strip_2: (data as any).strip_2 || getStripDefault('t1-strip-2'),
      strip_3: (data as any).strip_3 || getStripDefault('t1-strip-3'),
      strip_4: (data as any).strip_4 || getStripDefault('t1-strip-4'),
      strip_5: (data as any).strip_5 || getStripDefault('t1-strip-5'),
      strip_6: (data as any).strip_6 || getStripDefault('t1-strip-6'),
      strip_7: (data as any).strip_7 || getStripDefault('t1-strip-7'),
      strip_8: (data as any).strip_8 || getStripDefault('t1-strip-8'),
    };

    console.log('[CreativeEditor] Captured initial values for reset:', {
      headerText: initialValuesRef.current.headerText,
      descriptionText: initialValuesRef.current.descriptionText,
      strip_1: initialValuesRef.current.strip_1,
      strip_2: initialValuesRef.current.strip_2,
      strip_3: initialValuesRef.current.strip_3,
      strip_4: initialValuesRef.current.strip_4,
      strip_5: initialValuesRef.current.strip_5,
      strip_6: initialValuesRef.current.strip_6,
      strip_7: initialValuesRef.current.strip_7,
      strip_8: initialValuesRef.current.strip_8,
    });

    setBrandSettings(brandData);
  };

  const loadCreative = async () => {
    if (!creativeId || !currentWorkspace) return;

    const cached = creativeCacheRef.current.get(creativeId);
    const shouldShowFullLoading = !cached && !creative && !isDraft;

    try {
      if (shouldShowFullLoading) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }

      if (cached) {
        applyCreativeData(
          cached.creative,
          cached.campaign,
          cached.campaignCreatives,
          cached.brandSettings,
        );
      }

      // Fetch creative (select specific columns to avoid missing column errors).
      // NOTE: Some environments may not have newer columns yet (e.g. airdrop_*_color).
      // In that case, retry with a legacy select list so the UI doesn't break.
      const baseSelect = `
          id,
          campaign_id,
          layout_type,
          layout_id,
          post_type_id,
          slot_values,
          caption,
          overlay_pack,
          status,
          aspect_ratio,
          background_image_url,
          background_source,
          background_variants,
          image_assignments,
          header_text,
          description_text,
          cta_text,
          content_text,
          show_header,
          show_description,
          show_cta,
          show_logo,
          brand_logo_url,
          font_family,
          header_color,
          header_font_size,
          description_color,
          description_font_size,
          cta_text_color,
          cta_bg_color,
          cta_font_size,
          strip_1,
          strip_2,
          strip_3,
          strip_4,
          strip_5,
          strip_6,
          strip_7,
          strip_8,
          created_at,
          updated_at
        `;

      const extendedSelect = `
        ${baseSelect},
        airdrop_ignore_color,
        airdrop_accept_color
      `;

      let data: any = null;
      let error: any = null;

      ({ data, error } = await supabase
        .from('creatives')
        .select(extendedSelect)
        .eq('id', creativeId)
        .single());

      if (error && typeof error.message === 'string' &&
        (error.message.includes('airdrop_ignore_color') || error.message.includes('airdrop_accept_color'))) {
        console.warn('[CreativeEditor] Missing airdrop color columns, retrying legacy select:', error.message);
        ({ data, error } = await supabase
          .from('creatives')
          .select(baseSelect)
          .eq('id', creativeId)
          .single());
      }

      if (error) throw error;

      // Fetch campaign to get social copy
      const { data: campaignData, error: campaignError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', data.campaign_id)
        .single();

      let finalCampaign: Campaign | null = null;
      let finalCreatives: Creative[] = [];
      if (campaignError) {
        console.error('Error loading campaign:', campaignError);
      } else {
        finalCampaign = campaignData;

        // Load all creatives from this campaign for template switcher
        const { data: allCreatives, error: creativesError } = await supabase
          .from('creatives')
          .select('*')
          .eq('campaign_id', data.campaign_id)
          .order('created_at', { ascending: true });
        
        if (!creativesError && allCreatives) {
          finalCreatives = allCreatives;
        }
      }

      // Fetch brand settings
      const { data: brandData, error: brandError } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (brandError) {
        console.error('Error loading brand settings:', brandError);
      }
      applyCreativeData(data, finalCampaign, finalCreatives, brandData || null);
      creativeCacheRef.current.set(creativeId, {
        creative: data,
        campaign: finalCampaign,
        campaignCreatives: finalCreatives,
        brandSettings: brandData || null,
      });

    } catch (error: any) {
      console.error('Error loading creative:', error);
      toast({
        title: "Error loading creative",
        description: error.message || "Failed to load creative",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const loadDesignManifest = async () => {
    if (!isDesignSystemCreative) return;

    try {
      setDesignManifestLoading(true);
      setDesignManifestError(null);

      const { data, error } = await supabase.functions.invoke("design-system-manifest", {
        body: {},
      });

      if (error) {
        throw new Error(error.message || "Failed to load design system manifest");
      }

      setDesignManifest(data || null);
    } catch (error: any) {
      console.error("[CreativeEditor] Failed to load design system manifest:", error);
      setDesignManifestError(error.message || "Failed to load design system manifest");
    } finally {
      setDesignManifestLoading(false);
    }
  };

  const applySlotValuesToLegacyFields = (slotValues: Record<string, string>) => {
    const header = slotValues.headline1 || slotValues.headline2 || "";
    const description = slotValues.primary1 || slotValues.primary2 || "";
    const cta = slotValues.cta1 || slotValues.cta2 || "";
    const content = slotValues.primary2 || slotValues.badge1 || slotValues.badge2 || "";

    setHeaderText(header);
    setDescriptionText(description);
    setCtaText(cta);
    setContentText(content);
    setShowHeader(Boolean(header));
    setShowDescription(Boolean(description));
    setShowCta(Boolean(cta));
    setShowBody(Boolean(content));
  };

  useEffect(() => {
    if (!isDesignSystemCreative || !creative) return;
    const slotValues = ((creative as any).slot_values || {}) as Record<string, string>;
    setDsSlotValues(slotValues);
    setDsCaption((creative as any).caption || "");
    setDsLayoutId((creative as any).layout_id || null);
    setDsPostTypeId((creative as any).post_type_id || null);
    // Only apply slot values to legacy text fields for non-public design system creatives.
    // Public-renderer creatives (weekly pack etc.) get their text from header_text/description_text
    // columns directly via applyCreativeData, not from dsSlotValues.
    const lt = (creative as any).layout_type as string | undefined;
    const isPublicLayout = typeof lt === 'string' && lt.startsWith('public:');
    if (!isPublicLayout) {
      applySlotValuesToLegacyFields(slotValues);
    }
  }, [creative?.id, isDesignSystemCreative]);

  useEffect(() => {
    if (!isDesignSystemCreative) return;
    loadDesignManifest();
  }, [isDesignSystemCreative]);

  useEffect(() => {
    if (!isDesignSystemCreative) return;
    let cancelled = false;
    loadPublicCampaignDefinition('design-system')
      .then((def) => {
        if (!cancelled) setDesignSystemPublicCampaign(def);
      })
      .catch((e) => {
        console.warn('[CreativeEditor] Failed to load design-system campaign.json:', e);
        if (!cancelled) setDesignSystemPublicCampaign(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isDesignSystemCreative]);

  const resolvePublicAssetUrl = (publicCampaignId: string, relOrAbs: string | null | undefined) => {
    if (!relOrAbs) return null;
    if (relOrAbs.startsWith('/')) return relOrAbs;
    return `/Campaigns/${publicCampaignId}/${relOrAbs}`;
  };

  const ensureDraftCreated = async () => {
    if (!isDraft || hasAutoCreatedRef.current || isAutoCreatingRef.current) return;
    if (!draft || !currentWorkspace?.id || !publicCampaign || !publicTemplateId) return;

    try {
      isAutoCreatingRef.current = true;
      setIsAutoCreating(true);
      await handleSaveDraft();
      hasAutoCreatedRef.current = true;
    } finally {
      isAutoCreatingRef.current = false;
      setIsAutoCreating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!draft || !currentWorkspace?.id || !publicCampaign || !publicTemplateId) return;

    try {
      setSaving(true);

      const wsId = currentWorkspace.id;
      const title = `${publicCampaign.name} (${draft.industry})`;

      const { data: createdCampaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
          workspace_id: wsId,
          title,
          description: publicCampaign.brief.goal,
          prompt: `${publicCampaign.id}:${publicTemplateId}`,
          industry: draft.industry,
          campaign_type: 'public',
          preset_id: publicCampaign.id,
          templates_version: 'v1',
        } as any)
        .select('*')
        .single();

      if (campaignError) throw campaignError;

      const isProof = publicTemplateId === 'post_3_proof';
      const bg1 = resolvePublicAssetUrl(publicCampaign.id, isProof ? publicImage1 : publicImage);
      const bg2 = resolvePublicAssetUrl(publicCampaign.id, publicImage2);

      const { data: createdCreative, error: creativeError } = await supabase
        .from('creatives')
        .insert({
          campaign_id: createdCampaign.id,
          layout_type: `public:${publicCampaign.id}:${publicTemplateId}`,
          aspect_ratio: draft.format === 'story' ? '9:16' : '4:5',
          background_image_url: bg1,
          background_source: 'public_campaign',
          background_variants: isProof ? { image_1: bg1, image_2: bg2 } : null,
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          content_text: contentText || null,
          cta_bg_color: publicPrimary,
          show_header: true,
          show_description: true,
          show_cta: true,
          show_logo: false,
          updated_at: new Date().toISOString(),
        } as any)
        .select('*')
        .single();

      if (creativeError) throw creativeError;

      deleteDraft(draft.id);
      toast({ title: 'Created', description: 'Campaign created. You can now edit and save changes.' });
      navigate(`/workspaces/${wsId}/campaigns/${createdCampaign.id}/creatives/${createdCreative.id}`);
    } catch (error: any) {
      console.error('Error saving draft campaign:', error);
      toast({
        title: 'Error creating campaign',
        description: error.message || 'Failed to create campaign',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDsSlotChange = (slotKey: string, value: string) => {
    setDsSlotValues((prev) => {
      const next = { ...prev, [slotKey]: value };
      applySlotValuesToLegacyFields(next);
      return next;
    });
  };

  const handleSaveDesignSystem = async (options?: { skipReload?: boolean }) => {
    if (!creative || !creativeId) return;

    try {
      setSaving(true);

      const layoutId = dsLayoutId || (creative as any).layout_id;
      const postTypeId = dsPostTypeId || (creative as any).post_type_id;
      const layout = layoutId ? designLayoutsById[layoutId] : null;

      const slotValues = dsSlotValues || {};

      // When using the public JSON renderer (weekly-pack creatives etc.), read text
      // from the component's live state (headerText, descriptionText, …) instead of
      // deriving it from dsSlotValues, because the Text tab edits the former.
      const isPublicPath = useDesignSystemJson || isPublicCreative;
      const saveHeaderText = isPublicPath ? headerText : (slotValues.headline1 || slotValues.headline2 || "");
      const saveDescriptionText = isPublicPath ? descriptionText : (slotValues.primary1 || slotValues.primary2 || "");
      const saveCtaText = isPublicPath ? ctaText : (slotValues.cta1 || slotValues.cta2 || "");
      const saveContentText = isPublicPath ? contentText : (slotValues.primary2 || slotValues.badge1 || slotValues.badge2 || "");

      // Preserve any existing variants (e.g. before/after images, crop offsets) while saving text color + visibility.
      const existingVariants = ((creative as any).background_variants || {}) as Record<string, any>;
      const nextVariants = {
        ...existingVariants,
        text_1_color: contentColor,
        show_text_1: showBody,
        // Persist multi-image URLs and crop offsets for public-renderer creatives
        ...(isPublicPath && publicImage1 ? { image_1: publicImage1 } : {}),
        ...(isPublicPath && publicImage2 ? { image_2: publicImage2 } : {}),
        ...(isPublicPath && publicImage3 ? { image_3: publicImage3 } : {}),
        ...(isPublicPath && publicImage && !publicImage1 ? { image: publicImage } : {}),
        ...(Object.keys(imageCropOffsets).length > 0 ? { image_offsets: imageCropOffsets } : {}),
        // Persist per-layer text overrides (for staticText-only layers edited inline)
        ...(Object.keys(canvasTextOverrides).length > 0 ? { text_overrides: canvasTextOverrides } : {}),
      };

      const { error: creativeError } = await supabase
        .from("creatives")
        .update({
          layout_id: layoutId,
          post_type_id: postTypeId,
          slot_values: slotValues,
          caption: dsCaption,
          layout_type: layout?.renderer?.templateId || (creative as any).layout_type,
          header_text: saveHeaderText,
          description_text: saveDescriptionText,
          cta_text: saveCtaText,
          content_text: saveContentText,
          show_header: isPublicPath ? showHeader : Boolean(saveHeaderText),
          show_description: isPublicPath ? showDescription : Boolean(saveDescriptionText),
          show_cta: isPublicPath ? showCta : Boolean(saveCtaText),
          show_logo: showLogo,
          header_color: headerColor,
          description_color: descriptionColor,
          cta_text_color: ctaTextColor,
          cta_bg_color: isPublicPath ? publicPrimary : undefined,
          background_image_url: isPublicPath
            ? ((publicImage1 ? (creative as any).background_image_url : (publicImage || (creative as any).background_image_url)))
            : undefined,
          background_variants: nextVariants,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", creativeId);

      if (creativeError) throw creativeError;

      toast({
        title: "Saved",
        description: "Design system fields updated successfully",
      });

      if (!options?.skipReload) {
        await loadCreative();
      }
    } catch (error: any) {
      console.error("Error saving design system creative:", error);
      toast({
        title: "Error saving",
        description: error.message || "Failed to save",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRegeneratePost = async (params: { newLayoutId?: string; newPostTypeId?: string }) => {
    if (!creativeId) return;

    try {
      setDsRegenerating(true);
      const { data, error } = await supabase.functions.invoke("regenerate-post", {
        body: {
          creative_id: creativeId,
          new_layout_id: params.newLayoutId,
          new_post_type_id: params.newPostTypeId,
          preserve_user_edits: true,
        },
      });

      if (error) {
        throw new Error(error.message || "Failed to regenerate post");
      }

      if (!data?.creative) {
        throw new Error("No creative returned from regenerate-post");
      }

      await loadCreative();
      toast({ title: "Updated", description: "Post updated successfully" });
    } catch (error: any) {
      console.error("Error regenerating post:", error);
      toast({
        title: "Error regenerating",
        description: error.message || "Failed to regenerate post",
        variant: "destructive",
      });
    } finally {
      setDsRegenerating(false);
    }
  };

  const handleSave = async (options?: { skipReload?: boolean }) => {
    if (isDraft) return handleSaveDraft();
    if (isDesignSystemCreative) return handleSaveDesignSystem(options);
    if (!creative || !creativeId) return;

    try {
      setSaving(true);

      // Build background_variants with image URLs and offsets
      const existingVariants = (creative as any).background_variants || {};
      const updatedVariants = {
        ...existingVariants,
        // Save image URLs for multi-image templates (grid2, grid3, before-after)
        ...(needsMultiImage ? {
          image_1: publicImage1 || existingVariants.image_1,
          image_2: publicImage2 || existingVariants.image_2,
          ...(multiImageCount >= 3 ? { image_3: publicImage3 || existingVariants.image_3 } : {}),
        } : {}),
        // Also save single image if applicable for public templates
        ...(usePublicRenderer && !needsMultiImage && publicImage ? {
          image: publicImage,
        } : {}),
        // Save body text color for public templates
        ...(usePublicRenderer ? { text_1_color: contentColor } : {}),
        // Save text visibility for body
        show_text_1: showBody,
        // Save crop offsets
        image_offsets: Object.keys(imageCropOffsets).length > 0 ? imageCropOffsets : existingVariants.image_offsets,
        // Save per-layer text overrides
        ...(Object.keys(canvasTextOverrides).length > 0 ? { text_overrides: canvasTextOverrides } : {}),
      };

      // Save creative (on-image text only)
      const { error: creativeError } = await supabase
        .from('creatives')
        .update({
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          content_text: contentText,
          cta_bg_color: isPublicCreative ? publicPrimary : ctaBgColor,
          background_image_url: usePublicRenderer 
            ? (needsMultiImage ? (creative as any).background_image_url : (publicImage || (creative as any).background_image_url))
            : (backgroundImageUrl ?? (creative as any).background_image_url ?? null),
          background_variants: updatedVariants,
          show_header: showHeader,
          show_description: showDescription,
          show_cta: showCta,
          show_logo: showLogo,
          header_color: headerColor,
          description_color: descriptionColor,
          cta_text_color: ctaTextColor,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId);

      if (creativeError) throw creativeError;

      // Save social copy separately to Campaign.socialCopy
      if (campaign && socialCopyId) {
        const socialCopyArray = getSocialCopyFromCampaign(campaign);
        const updatedSocialCopy = socialCopyArray.map((copy) =>
          copy.id === socialCopyId ? { ...copy, text: socialCopyText } : copy
        );

        const { error: socialCopyError } = await supabase
          .from('campaigns')
          .update({ social_copy: updatedSocialCopy })
          .eq('id', campaign.id);

        if (socialCopyError) {
          console.error('Error saving social copy:', socialCopyError);
          // Don't throw - creative is already saved
          toast({
            title: "Partial save",
            description: "Creative saved, but social copy update failed",
            variant: "destructive",
          });
          return;
        }
      }

      toast({
        title: "Saved",
        description: "Creative and social copy updated successfully",
      });

      // Reload to get fresh data (skip during undo/redo to preserve restored state)
      if (!options?.skipReload) {
        await loadCreative();
      }

    } catch (error: any) {
      console.error('Error saving:', error);
      toast({
        title: "Error saving",
        description: error.message || "Failed to save",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleBackgroundImageSelect = (url: string, slot?: 'main' | 'before' | 'after') => {
    console.log('[CreativeEditor] handleBackgroundImageSelect called', { url, slot, activeImageSlot, usePublicRenderer, needsMultiImage, multiImageCount });
    if (isDraft) void ensureDraftCreated();
    
    // Use activeImageSlot if set, otherwise fall back to slot parameter
    let targetSlot: 'image' | 'image_1' | 'image_2' | 'image_3' = 'image';
    
    if (activeImageSlot) {
      targetSlot = activeImageSlot;
    } else if (usePublicRenderer && needsMultiImage) {
      targetSlot = slot === 'after' ? 'image_2' : 'image_1';
    }
    
    console.log('[CreativeEditor] Setting positioningSlot to:', targetSlot);

    // Apply image immediately (useEffect will capture snapshot automatically)
    if (usePublicRenderer && needsMultiImage) {
      if (targetSlot === 'image_3') {
        setPublicImage3(url);
      } else if (targetSlot === 'image_2') {
        setPublicImage2(url);
      } else {
        setPublicImage1(url);
      }
    } else if (usePublicRenderer) {
      setPublicImage(url);
    } else {
      setBackgroundImageUrl(url);
    }
    
    // Enter positioning mode for this slot
    setPositioningSlot(targetSlot);
    setActiveImageSlot(null);
    
  };

  // Handle position change from dragging on canvas
  const handleImagePositionChange = (slot: 'image' | 'image_1' | 'image_2', offset: CropOffset) => {
    console.log('[CreativeEditor] handleImagePositionChange called', { slot, offset });
    setImageCropOffsets(prev => ({
      ...prev,
      [slot]: offset,
    }));
  };

  // Exit positioning mode
  const finishPositioning = () => {
    setPositioningSlot(null);
    // Snapshot will be captured automatically by useEffect
    setTimeout(() => {
      handleSave();
    }, 100);
  };

  // Handle image click from PublicCampaignRenderer - opens uploads panel
  const handleImageSlotClick = (slot: 'image' | 'image_1' | 'image_2') => {
    setActiveImageSlot(slot);
    setActiveSidebarTab('uploads');
  };

  // Handle inline text editing from the canvas preview (click-to-edit)
  const handleCanvasTextEdit = useCallback((layerId: string, bind: string | null, newText: string) => {
    // If the layer is bound to a known field, update the sidebar state directly
    switch (bind) {
      case 'creative.header_text':
        setHeaderText(newText);
        return;
      case 'creative.description_text':
        setDescriptionText(newText);
        return;
      case 'creative.content_text':
        setContentText(newText);
        return;
      case 'creative.cta_text':
        setCtaText(newText);
        return;
      default:
        // For staticText-only layers (no bind or unknown bind), store as override
        setCanvasTextOverrides((prev) => ({ ...prev, [layerId]: newText }));
        return;
    }
  }, []);

  const handleUserImageUpload = async (file: File) => {
    if (!uploadsPathPrefix || !user?.id) {
      toast({
        title: "Not available",
        description: "You need to be logged in to upload images.",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploadsLoading(true);
      const fileExt = file.name.split('.').pop() || 'jpg';
      const filename = `${uploadsPathPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('generated-content')
        .upload(filename, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('generated-content')
        .getPublicUrl(filename);

      const imageUrl = publicUrlData.publicUrl;
      setUserUploads((prev) => [imageUrl, ...prev]);
      handleBackgroundImageSelect(imageUrl, needsMultiImage ? 'before' : 'main');

      toast({
        title: "Image uploaded",
        description: "Image saved to your uploads and selected.",
      });
    } catch (error: any) {
      console.error('[CreativeEditor] Upload failed', error);
      toast({
        title: "Upload failed",
        description: error?.message || "Could not upload image",
        variant: "destructive",
      });
    } finally {
      setUploadsLoading(false);
    }
  };

  // Handle theme toggle - switch between original and brand colors
  const handleThemeToggle = (useBrand: boolean) => {
    setUseBrandColors(useBrand);
    if (useBrand && brandSettings?.primary_colour) {
      // Apply brand colors
      setCtaBgColor(brandSettings.primary_colour);
    } else {
      // Reset to null (use template defaults)
      setCtaBgColor(null);
    }
  };

  const handleRewriteWithBrandVoice = async () => {
    if (!creativeId || !currentWorkspace) return;

    try {
      setRewriting(true);
      
      toast({
        title: "Rewriting with brand voice",
        description: "AI is personalizing your text...",
      });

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
            workspaceId: currentWorkspace.id,
            creativeId: creativeId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to rewrite text");
      }

      const result = await response.json();
      const updatedCreative = result.creative;

      // Update local state with rewritten text
      setHeaderText(updatedCreative.header_text || "");
      setDescriptionText(updatedCreative.description_text || "");
      setCtaText(updatedCreative.cta_text || "");
      
      toast({
        title: "Text rewritten",
        description: "Creative text has been personalized with your brand voice",
      });

      // Reload creative to ensure sync
      await loadCreative();

    } catch (error: any) {
      console.error('Error rewriting text:', error);
      toast({
        title: "Error rewriting text",
        description: error.message || "Failed to rewrite text",
        variant: "destructive",
      });
    } finally {
      setRewriting(false);
    }
  };

  // NEW: Template-aware AI text generation
  const handleAIRewriteText = async () => {
    if (!creative || !creativeId) return;
    
    setGeneratingText(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/enhance-text`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            creativeId: creative.id,
            industry: campaign?.industry || 'general',
          }),
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate text');
      }
      
      const { creative: updated } = await response.json();
      
      // Update local state
      setCreative(updated);
      setHeaderText(updated.header_text || '');
      setDescriptionText(updated.description_text || '');
      setCtaText(updated.cta_text || '');
      
      toast({ 
        title: "Success", 
        description: "Text regenerated with AI" 
      });
    } catch (error: any) {
      console.error('Error generating text:', error);
      toast({ 
        title: "Error", 
        description: error.message || 'Failed to generate text', 
        variant: "destructive" 
      });
    } finally {
      setGeneratingText(false);
    }
  };

  // NEW: Template-aware AI image generation
  const handleAIGenerateImage = async () => {
    if (!creative || !creativeId) return;
    
    setGeneratingImage(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      toast({
        title: "Generating image",
        description: "This may take 30-60 seconds...",
      });

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/regenerate-creative-background`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            creativeId: creative.id,
            industry: campaign?.industry || 'general',
          }),
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate image');
      }
      
      const { creative: updated } = await response.json();
      
      // Update local state
      setCreative(updated);
      
      toast({ 
        title: "Success", 
        description: "Image generated with AI" 
      });
      
      // Reload to ensure image is displayed
      await loadCreative();
    } catch (error: any) {
      console.error('Error generating image:', error);
      toast({ 
        title: "Error", 
        description: error.message || 'Failed to generate image', 
        variant: "destructive" 
      });
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleResetToOriginal = async () => {
    const initial = initialValuesRef.current;
    if (!initial || !creativeId) return;

    try {
      setSaving(true);

      // Reset in database (including all strip fields)
      const resetPayload: Record<string, any> = {
          header_text: initial.headerText,
          description_text: initial.descriptionText,
          cta_text: initial.ctaText,
          show_header: initial.showHeader,
          show_description: initial.showDescription,
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
          background_image_url: initial.backgroundImageUrl,
          background_variants: initial.backgroundVariants,
          airdrop_ignore_color: initial.airdropIgnoreColor,
          airdrop_accept_color: initial.airdropAcceptColor,
          cta_bg_color: initial.ctaBgColor,
          strip_1: initial.strip_1,
          strip_2: initial.strip_2,
          strip_3: initial.strip_3,
          strip_4: initial.strip_4,
          strip_5: initial.strip_5,
          strip_6: initial.strip_6,
          strip_7: initial.strip_7,
          strip_8: initial.strip_8,
          updated_at: new Date().toISOString(),
      };

      let { error } = await supabase
        .from('creatives')
        .update(resetPayload as any)
        .eq('id', creativeId);

      if (error && typeof error.message === 'string' &&
        (error.message.includes('airdrop_ignore_color') || error.message.includes('airdrop_accept_color'))) {
        console.warn('[CreativeEditor] Missing airdrop color columns during reset, retrying without them:', error.message);
        delete resetPayload.airdrop_ignore_color;
        delete resetPayload.airdrop_accept_color;
        ({ error } = await supabase
          .from('creatives')
          .update(resetPayload as any)
          .eq('id', creativeId));
      }

      if (error) throw error;

      console.log('[CreativeEditor] Reset: Database updated successfully');
      console.log('[CreativeEditor] Reset: Current creative before update:', {
        strip_1: (creative as any)?.strip_1,
        strip_2: (creative as any)?.strip_2,
        strip_3: (creative as any)?.strip_3,
        strip_4: (creative as any)?.strip_4,
        strip_5: (creative as any)?.strip_5,
        strip_6: (creative as any)?.strip_6,
        strip_7: (creative as any)?.strip_7,
        strip_8: (creative as any)?.strip_8,
      });
      console.log('[CreativeEditor] Reset: Setting to initial values:', {
        strip_1: initial.strip_1,
        strip_2: initial.strip_2,
        strip_3: initial.strip_3,
        strip_4: initial.strip_4,
        strip_5: initial.strip_5,
        strip_6: initial.strip_6,
        strip_7: initial.strip_7,
        strip_8: initial.strip_8,
      });

      // Immediately update creative state with reset values
      // This ensures the preview re-renders immediately with correct strip values
      if (creative) {
        const updatedCreative = {
          ...creative,
          header_text: initial.headerText,
          description_text: initial.descriptionText,
          cta_text: initial.ctaText,
          show_header: initial.showHeader,
          show_description: initial.showDescription,
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
          background_image_url: initial.backgroundImageUrl,
          background_variants: initial.backgroundVariants,
          airdrop_ignore_color: initial.airdropIgnoreColor,
          airdrop_accept_color: initial.airdropAcceptColor,
          cta_bg_color: initial.ctaBgColor,
          strip_1: initial.strip_1,
          strip_2: initial.strip_2,
          strip_3: initial.strip_3,
          strip_4: initial.strip_4,
          strip_5: initial.strip_5,
          strip_6: initial.strip_6,
          strip_7: initial.strip_7,
          strip_8: initial.strip_8,
        } as Creative;
        
        setCreative(updatedCreative);
        console.log('[CreativeEditor] Reset: Creative state updated. New values:', {
          strip_1: (updatedCreative as any).strip_1,
          strip_2: (updatedCreative as any).strip_2,
          strip_3: (updatedCreative as any).strip_3,
          strip_4: (updatedCreative as any).strip_4,
          strip_5: (updatedCreative as any).strip_5,
          strip_6: (updatedCreative as any).strip_6,
          strip_7: (updatedCreative as any).strip_7,
          strip_8: (updatedCreative as any).strip_8,
        });
      }

      // Reset local state
      setHeaderText(initial.headerText);
      setDescriptionText(initial.descriptionText);
      setCtaText(initial.ctaText);
      setShowHeader(initial.showHeader);
      setShowDescription(initial.showDescription);
      setShowBody(initial.showBody);
      setShowCta(initial.showCta);
      setShowLogo(initial.showLogo);
      setHeaderColor(initial.headerColor);
      setDescriptionColor(initial.descriptionColor);
      setContentColor(initial.contentColor);
      setCtaTextColor(initial.ctaTextColor);
      setCtaBgColor(initial.ctaBgColor);
      setBackgroundImageUrl(initial.backgroundImageUrl);
      if (usePublicRenderer && needsMultiImage) {
        const variants = initial.backgroundVariants as any;
        setPublicImage1(variants?.image_1 || null);
        setPublicImage2(variants?.image_2 || null);
        setPublicImage3(multiImageCount >= 3 ? (variants?.image_3 || null) : null);
        setPublicImage(null);
      } else if (usePublicRenderer) {
        setPublicImage(initial.backgroundImageUrl);
        setPublicImage1(null);
        setPublicImage2(null);
        setPublicImage3(null);
      } else {
        setPublicImage(null);
        setPublicImage1(null);
        setPublicImage2(null);
        setPublicImage3(null);
      }
      setImageCropOffsets({});
      setCanvasTextOverrides({});
      setUseBrandColors(initial.useBrandColors);
      setLogoPosition('bottom-right');
      setLogoSize(1.0);
      setLayerOverrides({});
      
      // Clear history stack
      historyRef.current = [];
      historyIndexRef.current = -1;
      setHistoryVersion(v => v + 1);
      
      // Reload from database to ensure sync
      console.log('[CreativeEditor] Reset: Reloading creative from database...');
      await loadCreative();
      
      toast({
        title: "Reset to original",
        description: "Creative has been reset to the original state",
      });
    } catch (error: any) {
      console.error('Error resetting creative:', error);
      toast({
        title: "Error resetting",
        description: error.message || "Failed to reset creative",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportPublic = async () => {
    try {
      if (useJsonPublicTemplate) {
        if (!publicJsonExportRef.current) {
          throw new Error("Export node not ready");
        }
        await downloadNodeAsPng(publicJsonExportRef.current, {
          filename: `${publicTemplateId || 'creative'}.png`,
          pixelRatio: 3,
        });
        toast({
          title: "Export started",
          description: "Rendering JSON template to PNG...",
        });
        return;
      }

      if (!publicRenderedSvg) return;
      await downloadSVGAsPNG(publicRenderedSvg, `${publicTemplateId || 'creative'}.png`);
      toast({
        title: "Export started",
        description: "Rendering SVG to PNG...",
      });
    } catch (error: any) {
      toast({
        title: "Export failed",
        description:
          error?.message ||
          "Could not export creative. If your images are external, ensure they support CORS.",
        variant: "destructive",
      });
    }
  };

  const handleCopyDesignSystemCaption = async () => {
    try {
      await navigator.clipboard.writeText(dsCaption || "");
      toast({
        title: "Caption copied",
        description: "Your caption is ready to paste.",
      });
    } catch (error: any) {
      toast({
        title: "Copy failed",
        description: error?.message || "Could not copy caption",
        variant: "destructive",
      });
    }
  };

  const handleLogoPositionChange = (position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right') => {
    // Always update local state so overlay logo (public templates) moves as well
    setLogoPosition(position);

    // For SVG templates that have a dedicated logo layer, also update layer overrides
    if (!logoLayerId) return;
    const override = buildLogoOverride(position, logoSize, template, logoLayerId);
    if (!override) return;

    setLayerOverrides((prev) => ({
      ...prev,
      [logoLayerId]: override,
    }));
  };

  const handleLogoSizeChange = (newSize: number) => {
    // Clamp size between 0.5 and 2.0 and update state for overlay logo
    const clampedSize = Math.max(0.5, Math.min(2.0, newSize));
    setLogoSize(clampedSize);

    // For SVG templates with a logo layer, also update layer overrides
    if (!logoLayerId) return;
    const override = buildLogoOverride(logoPosition, clampedSize, template, logoLayerId);
    if (!override) return;

    setLayerOverrides((prev) => ({
      ...prev,
      [logoLayerId]: override,
    }));
  };

  const handleInlineTextEdit = async (textId: string, newValue: string) => {
    if (!creative || !creativeId) return;

    // Get the SVG template to find the field binding
    const svgTemplate = getSVGTemplate(creative.layout_type);
    if (!svgTemplate) return;

    // Find the text configuration for this ID
    const textConfig = svgTemplate.editableText.find(t => t.id === textId);
    if (!textConfig) return;

    const fieldName = textConfig.bind;
    
    // Get previous value
    const previousValue = (creative as any)[fieldName] || '';
    
    // Special handling for header_text and description_text (update local state)
    if (fieldName === 'header_text') {
      setHeaderText(newValue);
    } else if (fieldName === 'description_text') {
      setDescriptionText(newValue);
    }
    
    try {
      // Update database
      const { error } = await supabase
        .from('creatives')
        .update({
          [fieldName]: newValue,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId);

      if (error) throw error;

      // Immediately update creative state so preview updates right away
      setCreative({
        ...creative,
        [fieldName]: newValue,
      } as Creative);
      
      console.log(`[CreativeEditor] Updated ${fieldName} (${textId}) to:`, newValue);
      
      // Note: Snapshot will be captured automatically by the useEffect
    } catch (error: any) {
      console.error('Error saving text:', error);
      toast({
        title: "Error saving text",
        description: error.message || "Failed to save text",
        variant: "destructive",
      });
    }
  };

  const handleInlineTextColorChange = async (textId: string, color: string) => {
    if (!creative || !creativeId) return;

    const svgTemplate = getSVGTemplate(creative.layout_type);
    if (!svgTemplate) return;

    // Special-case AirDrop action labels so they can be independently colored.
    const dbField =
      textId === 'airdrop-ignore'
        ? 'airdrop_ignore_color'
        : textId === 'airdrop-accept'
          ? 'airdrop_accept_color'
          : (() => {
              const textConfig = svgTemplate.editableText.find(t => t.id === textId);
              if (!textConfig) return null;
              const bindField = textConfig.bind;
              return bindField === 'header_text'
                ? 'header_color'
                : bindField === 'description_text'
                  ? 'description_color'
                  : bindField === 'cta_text'
                    ? 'cta_text_color'
                    : null;
            })();

    if (!dbField) return;

    // Update local state immediately for snappy preview updates
    if (dbField === 'header_color') setHeaderColor(color);
    if (dbField === 'description_color') setDescriptionColor(color);
    if (dbField === 'cta_text_color') setCtaTextColor(color);
    // For airdrop_ignore_color / airdrop_accept_color we rely on creative state update below.

    try {
      const { error } = await supabase
        .from('creatives')
        .update({
          [dbField]: color,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId);

      if (error) throw error;

      setCreative({
        ...creative,
        [dbField]: color,
      } as Creative);

      console.log(`[CreativeEditor] Updated ${dbField} via inline editor (${textId}) to:`, color);
    } catch (error: any) {
      console.error('Error saving text color:', error);
      toast({
        title: "Error saving color",
        description: error.message || "Failed to save text color",
        variant: "destructive",
      });
    }
  };

  const handleInlineTextAIRewrite = async (textId: string, currentValue: string): Promise<string> => {
    if (!currentWorkspace?.id) {
      toast({
        title: "Error",
        description: "No workspace found",
        variant: "destructive",
      });
      return currentValue;
    }

    try {
      const svgTemplate = creative ? getSVGTemplate(creative.layout_type) : null;
      const textConfig = svgTemplate?.editableText.find(t => t.id === textId);
      const bindField = textConfig?.bind;

      const normalized = (currentValue || '').trim();
      const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
      const constraints = normalized
        ? { exactWords: countWords(normalized), maxChars: normalized.length }
        : undefined;

      // Treat the main header field as 'header' for more headline-specific behavior.
      const fieldType = bindField === 'header_text' ? 'header' : 'text';

      const result = await enhanceText({
        workspaceId: currentWorkspace.id,
        currentText: normalized,
        fieldType,
        constraints,
      });

      return result.text || normalized;
    } catch (error: any) {
      console.error('Inline AI rewrite error:', error);
      toast({
        title: "AI rewrite failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
      return currentValue;
    }
  };

  const handleUndo = () => {
    const idx = historyIndexRef.current;
    const history = historyRef.current;
    
    console.log('[CreativeEditor] 🔄 handleUndo called', { 
      currentIndex: idx, 
      historyLength: history.length,
      canUndo: idx > 0,
    });
    
    if (idx <= 0) {
      console.log('[CreativeEditor] ❌ Cannot undo - at beginning of history');
      toast({
        title: "Nothing to undo",
        description: "No recent changes to undo",
      });
      return;
    }
    
    const previousSnapshot = history[idx - 1];
    console.log('[CreativeEditor] Restoring to snapshot', {
      targetIndex: idx - 1,
      image: previousSnapshot.publicImage || previousSnapshot.publicImage1 || previousSnapshot.backgroundImageUrl,
      headerText: previousSnapshot.headerText?.substring(0, 20),
    });
    
    skipSnapshotRef.current = true;
    historyIndexRef.current = idx - 1;
    restoreSnapshot(previousSnapshot);
    setHistoryVersion(v => v + 1);
    
    console.log('[CreativeEditor] ✅ Undone to index:', idx - 1);
    
    toast({
      title: "Undone",
      description: "Last change has been undone",
    });
    
    // Auto-save after undo (skip reload to preserve restored state)
    setTimeout(() => {
      skipSnapshotRef.current = false;
      handleSave({ skipReload: true });
    }, 100);
  };

  const handleRedo = () => {
    const idx = historyIndexRef.current;
    const history = historyRef.current;
    
    console.log('[CreativeEditor] handleRedo called', { idx, historyLength: history.length });
    
    if (idx >= history.length - 1) {
      toast({
        title: "Nothing to redo",
        description: "No changes to redo",
      });
      return;
    }
    
    skipSnapshotRef.current = true;
    historyIndexRef.current = idx + 1;
    restoreSnapshot(history[idx + 1]);
    setHistoryVersion(v => v + 1);
    
    console.log('[CreativeEditor] Redone to index:', idx + 1);
    
    toast({
      title: "Redone",
      description: "Change has been redone",
    });
    
    // Auto-save after redo (skip reload to preserve restored state)
    setTimeout(() => {
      skipSnapshotRef.current = false;
      handleSave({ skipReload: true });
    }, 100);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+Z (Mac) or Ctrl+Z (Windows/Linux) for Undo
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Cmd+Shift+Z (Mac) or Ctrl+Shift+Z (Windows/Linux) for Redo
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Capture initial snapshot when creative first loads
  useEffect(() => {
    console.log('[CreativeEditor] Initial snapshot effect check', { loading, hasCreative: !!creative, creativeId, historyLength: historyRef.current.length });
    if (!loading && creative && creativeId && historyRef.current.length === 0) {
      const initialSnapshot = createSnapshot();
      historyRef.current = [initialSnapshot];
      historyIndexRef.current = 0;
      setHistoryVersion(v => v + 1);
      console.log('[CreativeEditor] ✅ Captured INITIAL snapshot', {
        image: initialSnapshot.publicImage || initialSnapshot.publicImage1 || initialSnapshot.backgroundImageUrl,
        headerText: initialSnapshot.headerText?.substring(0, 20),
      });
    }
  }, [loading, creative, creativeId]);

  // Capture snapshots and auto-save when state changes
  useEffect(() => {
    // Skip if we're still loading or don't have a creative yet
    if (loading || !creative || !creativeId) return;
    
    // Debounce snapshot capture (300ms after last change)
    const snapshotTimer = setTimeout(() => {
      addToHistory();
    }, 300);

    // Debounce auto-save (2 seconds after last change)
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
    }
    
    const newAutoSaveTimer = setTimeout(() => {
      if (!skipSnapshotRef.current) {
        console.log('[CreativeEditor] Auto-saving...');
        handleSave({ skipReload: true }).then(() => {
          console.log('[CreativeEditor] Auto-save complete');
        }).catch((err) => {
          console.error('[CreativeEditor] Auto-save failed:', err);
        });
      }
    }, 2000);
    
    setAutoSaveTimer(newAutoSaveTimer);

    return () => {
      clearTimeout(snapshotTimer);
      if (newAutoSaveTimer) clearTimeout(newAutoSaveTimer);
    };
  }, [
    headerText,
    descriptionText,
    ctaText,
    contentText,
    publicImage,
    publicImage1,
    publicImage2,
    publicImage3,
    backgroundImageUrl,
    imageCropOffsetsStr,
    publicPrimary,
    headerColor,
    descriptionColor,
    contentColor,
    ctaTextColor,
    ctaBgColor,
    showHeader,
    showDescription,
    showCta,
    showBody,
    showLogo,
  ]);

  const handleEnhanceText = async (fieldType: 'header' | 'social_copy') => {
    if (!currentWorkspace?.id) {
      toast({
        title: "Error",
        description: "No workspace found",
        variant: "destructive",
      });
      return;
    }

    setAiLoading(fieldType);

    try {
      const currentText = fieldType === 'header' ? headerText : socialCopyText;
      const customPrompt = fieldType === 'header' ? headerAIPrompt : socialCopyAIPrompt;
      const templateOccasion = template?.occasion;
      const normalizedCurrentText = (currentText || '').trim();
      const countWords = (text: string) =>
        text
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;

      const result = await enhanceText({
        workspaceId: currentWorkspace.id,
        currentText: normalizedCurrentText,
        fieldType,
        customPrompt: customPrompt || undefined,
        templateContext: templateOccasion,
        constraints:
          fieldType === 'header' && normalizedCurrentText
            ? {
                exactWords: countWords(normalizedCurrentText),
                maxChars: normalizedCurrentText.length,
              }
            : undefined,
      });

      if (result.text) {
        if (fieldType === 'header') {
          setHeaderText(result.text);
          setShowHeaderAI(false);
          setHeaderAIPrompt('');
        } else {
          setSocialCopyText(result.text);
          setShowSocialCopyAI(false);
          setSocialCopyAIPrompt('');
        }

        toast({
          title: "✨ Text enhanced!",
          description: "Your text has been rewritten in your brand voice.",
        });
      }
    } catch (error: any) {
      console.error('AI enhancement error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to enhance text",
        variant: "destructive",
      });
    } finally {
      setAiLoading(null);
    }
  };

  const resolvedBrandLogoUrl =
    brandSettings?.logo_url || (creative as any)?.brand_logo_url || (currentWorkspace as any)?.logo_url || undefined;
  const usePublicRenderer = isDraft || isPublicCreative || useDesignSystemJson;
  const useJsonPublicTemplate = usePublicRenderer && !!publicTemplateLayoutFile;
  const publicTemplate = useMemo(() => {
    if (!publicCampaign || !publicTemplateId) return null;
    return publicCampaign.templates.find((t) => t.id === publicTemplateId) ?? null;
  }, [publicCampaign, publicTemplateId]);
  const publicTemplateUrls = useMemo(() => {
    if (!publicCampaign?.id || !publicCampaign.templates) return [];
    return publicCampaign.templates
      .map((tpl) => tpl.file)
      .filter((file): file is string => !!file)
      .map((file) => `/Campaigns/${publicCampaign.id}/${file}`);
  }, [publicCampaign]);
  const campaignTemplateUrls = useMemo(() => {
    if (campaignCreatives.length === 0) return [];
    const urls: string[] = [];
    campaignCreatives.forEach((c) => {
      const lt = (c as any).layout_type as string | undefined;
      if (typeof lt !== 'string' || !lt.startsWith('public:')) return;
      const parsed = parsePublicLayoutType(lt);
      if (!parsed) return;
      const def = publicCampaignsCache[parsed.publicCampaignId];
      const tpl = def?.templates.find((t) => t.id === parsed.templateId);
      if (tpl?.file) {
        urls.push(`/Campaigns/${parsed.publicCampaignId}/${tpl.file}`);
      }
    });
    return urls;
  }, [campaignCreatives, publicCampaignsCache]);
  const publicImages = useMemo(() => {
    if (!publicCampaign || !publicIndustry) return [];
    return (publicCampaign.assets?.[publicIndustry]?.images ?? []) as string[];
  }, [publicCampaign, publicIndustry]);
  const multiImageCount = useMemo(
    () => getTemplateImageCount(publicTemplateId, publicCampaign),
    [publicTemplateId, publicCampaign],
  );
  const needsMultiImage = multiImageCount >= 2;
  // Keep backward-compat alias used in many places
  const needsBeforeAfter = needsMultiImage;

  useEffect(() => {
    if (publicTemplateUrls.length > 0) {
      prefetchPublicTemplateSvgs(publicTemplateUrls);
    }
  }, [publicTemplateUrls]);

  useEffect(() => {
    if (campaignTemplateUrls.length > 0) {
      prefetchPublicTemplateSvgs(campaignTemplateUrls);
    }
  }, [campaignTemplateUrls]);

  const showFullPageLoading = loading && (!isDraft ? !creative : !publicCampaign);
  if (showFullPageLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!creative && !isDraft) {
    return (
      <AppLayout>
        <div className="p-8 text-center">
          <p className="text-muted-foreground mb-4">Creative not found</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </AppLayout>
    );
  }

  const previewCreative: Creative | null = creative
    ? ({
        ...creative,
        header_text: showHeader ? headerText : '',
        description_text: showDescription ? descriptionText : '',
        cta_text: showCta ? ctaText : '',
        content_text: showBody ? (contentText || (creative as any).content_text) : '',
        show_header: showHeader,
        show_description: showDescription,
        show_cta: showCta,
        show_logo: showLogo,
        header_color: headerColor,
        description_color: descriptionColor,
        cta_text_color: ctaTextColor,
        cta_bg_color: ctaBgColor,
        background_image_url: backgroundImageUrl ?? (creative as any).background_image_url,
        background_variants: (creative as any).background_variants,
      } as Creative)
    : null;

  const sidebarItems = [
    { id: 'brand', label: 'Brand', icon: Palette },
    { id: 'uploads', label: 'Uploads', icon: Upload },
    { id: 'elements', label: 'Elements', icon: ImageIcon },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeIndex = campaignCreatives.findIndex((c) => c.id === creative?.id);
  const totalCreatives = campaignCreatives.length || (creative ? 1 : 0);

  // Helper to render public creative thumbnails
  const renderPublicThumbnail = (c: Creative) => {
    const lt = (c as any).layout_type as string | undefined;
    let def: PublicCampaignDefinition | null = null;
    let tpl: PublicCampaignTemplate | null = null;
    let campaignId: string | null = null;
    let templateId: string | null = null;

    if (typeof lt === 'string' && lt.startsWith('public:')) {
      const parsed = parsePublicLayoutType(lt);
      if (!parsed) return null;
      def = publicCampaignsCache[parsed.publicCampaignId] ?? null;
      if (!def) return null;
      tpl = def.templates.find((t) => t.id === parsed.templateId) ?? null;
      if (!tpl) return null;
      campaignId = parsed.publicCampaignId;
      templateId = parsed.templateId;
    } else if (designSystemPublicCampaign) {
      const layoutId = (c as any).layout_id as string | undefined;
      if (!layoutId) return null;
      def = designSystemPublicCampaign;
      tpl = def.templates.find((t) => t.id === layoutId) ?? null;
      if (!tpl) return null;
      campaignId = def.id;
      templateId = layoutId;
    } else {
      return null;
    }

    const variants = (c as any).background_variants as any;
    const assignments = (c as any).image_assignments as any;
    const filmstripImageCount = getTemplateImageCount(templateId, def);
    const isMulti = filmstripImageCount >= 2;
    const isStory = tpl.format === 'story';
    const hasJsonLayout = !!tpl.layoutFile;

    const clampedFields = clampPublicFields(
      {
        headline: (c as any).header_text || '',
        subheading: (c as any).description_text || '',
        text_1: (c as any).content_text || '',
        cta: (c as any).cta_text || '',
      },
      def,
      templateId,
    );

    return (
      <div style={{ width: 1080, height: isStory ? 1920 : 1350 }}>
        {hasJsonLayout ? (
          <PublicCampaignJsonRenderer
            campaignId={campaignId}
            templateId={templateId as any}
            layoutFile={tpl.layoutFile as string}
            primary={(c as any).cta_bg_color || def.uiOptions.shared.primary?.[0] || '#111111'}
            overlayPack={(c as any).overlay_pack ?? null}
            fields={clampedFields}
            image={isMulti ? undefined : ((c as any).background_image_url ?? assignments?.image ?? undefined)}
            image_1={isMulti ? (variants?.image_1 ?? assignments?.image_1 ?? undefined) : undefined}
            image_2={isMulti ? (variants?.image_2 ?? assignments?.image_2 ?? undefined) : undefined}
            image_3={filmstripImageCount >= 3 ? (variants?.image_3 ?? undefined) : undefined}
            showLogo={(c as any).show_logo ?? false}
            showHeader={(c as any).show_header ?? true}
            showDescription={(c as any).show_description ?? true}
            showCta={(c as any).show_cta ?? true}
            showBody={variants?.show_text_1 ?? true}
          />
        ) : (
          <PublicCampaignRenderer
            campaignId={campaignId}
            templateId={templateId as any}
            templateFile={tpl.file}
            primary={(c as any).cta_bg_color || def.uiOptions.shared.primary?.[0] || '#111111'}
            overlayPack={(c as any).overlay_pack ?? null}
            fields={clampedFields}
            image={isMulti ? undefined : ((c as any).background_image_url ?? assignments?.image ?? undefined)}
            image_1={isMulti ? (variants?.image_1 ?? assignments?.image_1 ?? undefined) : undefined}
            image_2={isMulti ? (variants?.image_2 ?? assignments?.image_2 ?? undefined) : undefined}
          />
        )}
      </div>
    );
  };

  const footerItems =
    campaignCreatives.length > 0
      ? campaignCreatives.map((c, idx) => {
          const publicThumb = renderPublicThumbnail(c);
          return {
            id: c.id,
            isActive: c.id === creative?.id,
            label: `Creative ${idx + 1}`,
            onSelect: () => {
              if (c.id !== creative?.id && workspaceId && campaignId) {
                navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${c.id}`);
              }
            },
            thumbnail: publicThumb || (
              <UnifiedCreativeRenderer
                creative={c}
                brandLogoUrl={brandSettings?.logo_url}
                campaign={campaign}
                brandSettings={brandSettings}
              />
            ),
          };
        })
      : previewCreative
      ? [
          {
            id: creative?.id ?? "current",
            isActive: true,
            label: "Current creative",
            onSelect: () => {},
            thumbnail: (
              <UnifiedCreativeRenderer
                creative={previewCreative}
                brandLogoUrl={resolvedBrandLogoUrl}
                campaign={campaign}
                brandSettings={brandSettings}
              />
            ),
          },
        ]
      : [];

  return (
    <AppLayout
      sidebarCollapsible={sidebarCollapsible}
      sidebarDefaultOpen={false}
      sidebarUseCookie={false}
      header={
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between px-4 text-white shadow-sm"
          style={{ background: "linear-gradient(90deg, #4F6BFF 0%, #7C3AED 100%)" }}
        >
          <div className="flex items-center gap-3">
            <SidebarTrigger className="rounded-[12px] bg-white/15 hover:bg-white/20 text-white" />
            <Separator orientation="vertical" className="h-5 bg-white/20" />
            <Button
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
              onClick={() => {
                const wsId = currentWorkspace?.id ?? workspaceId;
                if (isDraft) {
                  navigate(`/workspaces/${wsId}/public-campaigns`);
                  return;
                }
                if (campaignId) {
                  navigate(`/workspaces/${wsId}/campaigns/${campaignId}`);
                } else {
                  navigate(-1);
                }
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              {isDraft ? "Back to Templates" : "Back to Campaign"}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleRewriteWithBrandVoice}
              disabled={rewriting || saving}
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
            >
              {rewriting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rewriting...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Rewrite with Brand Voice
                </>
              )}
            </Button>

            <Button
              onClick={handleUndo}
              disabled={saving || rewriting || historyIndexRef.current <= 0}
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
              title={`Undo ${historyIndexRef.current} change${historyIndexRef.current !== 1 ? "s" : ""}`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              Undo {historyIndexRef.current > 0 && `(${historyIndexRef.current})`}
            </Button>

            <Button
              onClick={handleRedo}
              disabled={saving || rewriting || historyIndexRef.current >= historyRef.current.length - 1}
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
              title={`Redo ${historyRef.current.length - 1 - historyIndexRef.current} change${historyRef.current.length - 1 - historyIndexRef.current !== 1 ? "s" : ""}`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
              </svg>
              Redo {historyRef.current.length - 1 - historyIndexRef.current > 0 && `(${historyRef.current.length - 1 - historyIndexRef.current})`}
            </Button>

            <Button
              onClick={handleResetToOriginal}
              disabled={saving || rewriting}
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Resetting...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </>
              )}
            </Button>

            <span className="text-xs text-white/80">
              {isAutoCreating ? "Creating..." : saving ? "Saving..." : "Auto-saved"}
            </span>

            {usePublicRenderer && (
              <Button
                onClick={handleExportPublic}
                disabled={(!useJsonPublicTemplate && !publicRenderedSvg) || saving || rewriting}
                variant="ghost"
                className="gap-2 text-white hover:bg-white/15 hover:text-white"
              >
                <Download className="h-4 w-4" />
                Export PNG
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div
        className="creative-editor"
        style={{
          display: 'grid',
          gridTemplateColumns: '340px 1fr',
          gridTemplateRows: '1fr auto',
          height: 'calc(100vh - 56px)',
          overflow: 'hidden',
        }}
      >
        {/* ── Left panel (spans both rows) ── */}
        <aside
          className="overflow-y-auto border-r border-border bg-card p-4 space-y-4"
          style={{ gridRow: '1 / -1' }}
        >
          {/* Tab buttons */}
          <div className="flex gap-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSidebarTab(item.id as any)}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-lg border p-2 transition-all text-xs font-semibold ${
                    isActive
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-muted/40 border-transparent text-muted-foreground hover:border-border hover:bg-muted/60'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Swap Layout button – only for weekly pack creatives */}
          {isWeeklyPackCreative && weeklyPackMeta && (
            <>
              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => setSwapPickerOpen(true)}
              >
                <Repeat className="h-4 w-4" />
                Swap layout
              </Button>
              <SwapLayoutPicker
                open={swapPickerOpen}
                onOpenChange={setSwapPickerOpen}
                packId={weeklyPackMeta.packId}
                slotId={weeklyPackMeta.slotId}
                currentTemplateId={(creative as any)?.layout_id ?? ''}
                onSelect={handleSwapLayout}
              />
            </>
          )}

              {activeSidebarTab === 'brand' && (
                <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    Brand
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    {brandSettings?.logo_url && (
                      <img src={brandSettings.logo_url} alt="Brand logo" className="h-10 w-10 rounded object-contain bg-muted p-1" />
                    )}
                    <div>
                      <p className="text-sm font-semibold">
                        {brandSettings?.brand_name || currentWorkspace?.name || 'Brand'}
                      </p>
                      <p className="text-xs text-muted-foreground">Workspace brand colors</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Accent / CTA background</Label>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setUseBrandColors(false);
                          setCtaBgColor(null);
                          if (usePublicRenderer) {
                            const fallback = publicCampaign?.uiOptions?.shared?.primary?.[0] ?? '#111111';
                            setPublicPrimary(fallback);
                          }
                        }}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                          !useBrandColors ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-full border-2 border-dashed border-muted-foreground/50"
                          style={{ background: 'linear-gradient(135deg, #EC4899 50%, #F9A8D4 50%)' }}
                        />
                        <span className="text-xs font-medium">Original</span>
                      </button>

                      {brandSettings?.primary_colour && (
                        <button
                          type="button"
                          onClick={() => {
                            setUseBrandColors(true);
                            setCtaBgColor(brandSettings.primary_colour);
                            if (usePublicRenderer) setPublicPrimary(brandSettings.primary_colour);
                          }}
                          className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                            useBrandColors && ctaBgColor === brandSettings.primary_colour
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full border" style={{ backgroundColor: brandSettings.primary_colour }} />
                          <span className="text-xs font-medium">Primary</span>
                        </button>
                      )}

                      {brandSettings?.secondary_colour && (
                        <button
                          type="button"
                          onClick={() => {
                            setUseBrandColors(true);
                            setCtaBgColor(brandSettings.secondary_colour);
                            if (usePublicRenderer) setPublicPrimary(brandSettings.secondary_colour);
                          }}
                          className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                            useBrandColors && ctaBgColor === brandSettings.secondary_colour
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full border" style={{ backgroundColor: brandSettings.secondary_colour }} />
                          <span className="text-xs font-medium">Secondary</span>
                        </button>
                      )}

                      {uniqueBrandColors
                        .filter((color) => color !== brandSettings?.primary_colour && color !== brandSettings?.secondary_colour)
                        .map((color, index) => (
                          <button
                            key={`${color}-${index}`}
                            type="button"
                            onClick={() => {
                              setUseBrandColors(true);
                              setCtaBgColor(color);
                              if (usePublicRenderer) setPublicPrimary(color);
                            }}
                            className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                              useBrandColors && ctaBgColor === color ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-full border" style={{ backgroundColor: color }} />
                            <span className="text-xs font-medium">Color {index + 1}</span>
                          </button>
                        ))}

                      <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 border-border">
                        <Input
                          type="color"
                          value={ctaBgColor || '#EC4899'}
                          onChange={(e) => {
                            setUseBrandColors(true);
                            setCtaBgColor(e.target.value);
                            if (usePublicRenderer) setPublicPrimary(e.target.value);
                          }}
                          className="w-8 h-8 p-0 border-0 rounded-full cursor-pointer"
                          title="Custom color"
                        />
                        <span className="text-xs font-medium">Custom</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm">Show Logo</Label>
                      <Switch id="show-logo" checked={showLogo} onCheckedChange={setShowLogo} />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Logo Position</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'top-left', label: 'Top Left' },
                          { id: 'top-right', label: 'Top Right' },
                          { id: 'bottom-left', label: 'Bottom Left' },
                          { id: 'bottom-right', label: 'Bottom Right' },
                        ].map((option) => (
                          <Button
                            key={option.id}
                            type="button"
                            variant={logoPosition === option.id ? 'secondary' : 'outline'}
                            className="justify-center"
                            disabled={!showLogo}
                            onClick={() => handleLogoPositionChange(option.id as any)}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Logo Size</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={!showLogo || logoSize <= 0.5}
                          onClick={() => handleLogoSizeChange(logoSize - 0.1)}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                        <div className="flex-1 text-center font-medium">{Math.round(logoSize * 100)}%</div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={!showLogo || logoSize >= 2.0}
                          onClick={() => handleLogoSizeChange(logoSize + 0.1)}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              )}

              {activeSidebarTab === 'uploads' && (
                <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Uploaded Images
                  </CardTitle>
                  {activeImageSlot && (
                    <p className="text-sm text-primary font-medium">
                      Selecting for: {activeImageSlot === 'image' ? 'Main Image' : activeImageSlot === 'image_1' ? 'Image 1' : activeImageSlot === 'image_2' ? 'Image 2' : 'Image 3'}
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="upload-image">Upload</Label>
                    <Input
                      id="upload-image"
                      type="file"
                      accept="image/*"
                      disabled={uploadsLoading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUserImageUpload(file);
                        e.target.value = '';
                      }}
                    />
                    {uploadsLoading && <p className="text-xs text-muted-foreground">Uploading...</p>}
                    {uploadsError && <p className="text-xs text-destructive">{uploadsError}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Your library</Label>
                    {userUploads.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No uploads yet. Add images to reuse across campaigns.</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto">
                        {userUploads.map((url) => (
                          <button
                            key={url}
                            onClick={() => handleBackgroundImageSelect(url)}
                            className="relative group aspect-square rounded border overflow-hidden bg-muted"
                            title="Use this image"
                          >
                            <img src={url} alt="Uploaded" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
                </Card>
              )}

              {activeSidebarTab === 'elements' && (
                <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Elements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {usePublicRenderer && publicImages.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-sm">Template assets</Label>
                      <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                        {publicImages.map((img) => (
                          <button
                            key={img}
                            onClick={() => handleBackgroundImageSelect(resolvePublicAssetUrl(publicCampaign?.id || '', img) || img)}
                            className="relative group aspect-square rounded border overflow-hidden bg-muted"
                          >
                            <img src={resolvePublicAssetUrl(publicCampaign?.id || '', img) || img} alt={img} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                </CardContent>
                </Card>
              )}

              {activeSidebarTab === 'text' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Type className="h-4 w-4" />
                    Text
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {usePublicRenderer ? (
                    <>
                      {/* Only show fields that the current template declares */}
                      {/* Preset lookup: try industry-specific first, then fall back to "general" */}
                      {(() => {
                        const opts = publicCampaign?.uiOptions ?? {};
                        const industryKey = publicIndustry || '';
                        const tplId = publicTemplateId || '';
                        const getPresets = (field: string): string[] =>
                          (opts as any)?.[industryKey]?.[field]?.[tplId]
                          || (opts as any)?.general?.[field]?.[tplId]
                          || [];
                        const headlinePresets: string[] = getPresets('headline');
                        const subheadingPresets: string[] = getPresets('subheading');
                        const text1Presets: string[] = getPresets('text_1');
                        const ctaPresets: string[] = getPresets('cta');
                        return (
                          <>
                      {(!publicTemplate?.fields || publicTemplate.fields.includes('headline')) && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Headline</Label>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={showHeader}
                              onCheckedChange={(value) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowHeader(value);
                              }}
                            />
                            <TextColorPicker
                              value={headerColor}
                              onChange={handleHeaderColorChange}
                              brandColors={uniqueBrandColors}
                            />
                          </div>
                        </div>
                        {headlinePresets.length > 0 && (
                          <div className="flex gap-2 flex-wrap">
                            {headlinePresets.map((opt: string) => (
                              <Button
                                key={opt}
                                variant={headerText === normalizePresetText(opt) ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  if (isDraft) void ensureDraftCreated();
                                  setHeaderText(normalizePresetText(opt));
                                }}
                              >
                                {opt.replace(/\\n/g, ' ')}
                              </Button>
                            ))}
                          </div>
                        )}
                        <details className={headlinePresets.length > 0 ? "group" : ""}>
                          <summary className={headlinePresets.length > 0 ? "text-xs text-muted-foreground cursor-pointer hover:text-foreground select-none" : "hidden"}>
                            Custom text
                          </summary>
                          <Textarea rows={2} value={headerText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setHeaderText(e.target.value);
                          }} className={headlinePresets.length > 0 ? "mt-2" : ""} />
                        </details>
                        {headlinePresets.length === 0 && (
                          <Textarea rows={2} value={headerText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setHeaderText(e.target.value);
                          }} />
                        )}
                      </div>
                      )}

                      {(!publicTemplate?.fields || publicTemplate.fields.includes('subheading')) && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Subheading</Label>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={showDescription}
                              onCheckedChange={(value) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowDescription(value);
                              }}
                            />
                            <TextColorPicker
                              value={descriptionColor}
                              onChange={handleDescriptionColorChange}
                              brandColors={uniqueBrandColors}
                            />
                          </div>
                        </div>
                        {subheadingPresets.length > 0 && (
                          <div className="flex gap-2 flex-wrap">
                            {subheadingPresets.map((opt: string) => (
                              <Button
                                key={opt}
                                variant={descriptionText === normalizePresetText(opt) ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  if (isDraft) void ensureDraftCreated();
                                  setDescriptionText(normalizePresetText(opt));
                                }}
                              >
                                {opt}
                              </Button>
                            ))}
                          </div>
                        )}
                        <details className={subheadingPresets.length > 0 ? "group" : ""}>
                          <summary className={subheadingPresets.length > 0 ? "text-xs text-muted-foreground cursor-pointer hover:text-foreground select-none" : "hidden"}>
                            Custom text
                          </summary>
                          <Textarea rows={2} value={descriptionText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setDescriptionText(e.target.value);
                          }} className={subheadingPresets.length > 0 ? "mt-2" : ""} />
                        </details>
                        {subheadingPresets.length === 0 && (
                          <Textarea rows={2} value={descriptionText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setDescriptionText(e.target.value);
                          }} />
                        )}
                      </div>
                      )}

                      {(!publicTemplate?.fields || publicTemplate.fields.includes('text_1')) && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Body</Label>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={showBody}
                              onCheckedChange={(value) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowBody(value);
                              }}
                            />
                            <TextColorPicker
                              value={contentColor}
                              onChange={handleContentColorChange}
                              brandColors={uniqueBrandColors}
                            />
                          </div>
                        </div>
                        {text1Presets.length > 0 && (
                          <div className="flex gap-2 flex-wrap">
                            {text1Presets.map((opt: string) => (
                              <Button
                                key={opt}
                                variant={contentText === normalizePresetText(opt) ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  if (isDraft) void ensureDraftCreated();
                                  setContentText(normalizePresetText(opt));
                                }}
                              >
                                {opt.replace(/\\n/g, ' / ')}
                              </Button>
                            ))}
                          </div>
                        )}
                        <details className={text1Presets.length > 0 ? "group" : ""}>
                          <summary className={text1Presets.length > 0 ? "text-xs text-muted-foreground cursor-pointer hover:text-foreground select-none" : "hidden"}>
                            Custom text
                          </summary>
                          <Textarea rows={4} value={contentText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setContentText(e.target.value);
                          }} className={text1Presets.length > 0 ? "mt-2 font-mono text-xs" : "font-mono text-xs"} />
                        </details>
                        {text1Presets.length === 0 && (
                          <Textarea rows={4} value={contentText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setContentText(e.target.value);
                          }} className="font-mono text-xs" />
                        )}
                      </div>
                      )}

                      {(!publicTemplate?.fields || publicTemplate.fields.includes('cta')) && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">CTA</Label>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={showCta}
                              onCheckedChange={(value) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowCta(value);
                              }}
                            />
                            <TextColorPicker
                              value={ctaTextColor}
                              onChange={handleCtaTextColorChange}
                              brandColors={uniqueBrandColors}
                            />
                          </div>
                        </div>
                        {ctaPresets.length > 0 && (
                          <div className="flex gap-2 flex-wrap">
                            {ctaPresets.map((opt: string) => (
                              <Button
                                key={opt}
                                variant={ctaText === normalizePresetText(opt) ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  if (isDraft) void ensureDraftCreated();
                                  setCtaText(normalizePresetText(opt));
                                }}
                              >
                                {opt}
                              </Button>
                            ))}
                          </div>
                        )}
                        <details className={ctaPresets.length > 0 ? "group" : ""}>
                          <summary className={ctaPresets.length > 0 ? "text-xs text-muted-foreground cursor-pointer hover:text-foreground select-none" : "hidden"}>
                            Custom text
                          </summary>
                          <Input value={ctaText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setCtaText(e.target.value);
                          }} className={ctaPresets.length > 0 ? "mt-2" : ""} />
                        </details>
                        {ctaPresets.length === 0 && (
                          <Input value={ctaText} onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setCtaText(e.target.value);
                          }} />
                        )}
                      </div>
                      )}

                      {publicTemplate?.fields && !publicTemplate.fields.includes('headline') && !publicTemplate.fields.includes('subheading') && !publicTemplate.fields.includes('text_1') && !publicTemplate.fields.includes('cta') && (
                        <p className="text-sm text-muted-foreground">
                          This template has no editable text fields.
                        </p>
                      )}
                          </>
                        );
                      })()}
                    </>
                  ) : isDesignSystemCreative ? (
                    <div className="space-y-4">
                      {designManifestLoading && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading design system…
                        </div>
                      )}

                      {designManifestError && (
                        <div className="text-sm text-destructive">
                          {designManifestError}
                        </div>
                      )}

                      {!designManifestLoading && !designManifestError && (
                        <>
                          {designSlotKeys.length > 0 ? (
                            <div className="space-y-3">
                              {designSlotKeys.map((slotKey) => (
                                <div key={slotKey} className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-sm">{slotKey}</Label>
                                    {slotKey === 'headline1' || slotKey === 'headline2' ? (
                                      <TextColorPicker
                                        value={headerColor}
                                        onChange={handleHeaderColorChange}
                                        brandColors={uniqueBrandColors}
                                      />
                                    ) : slotKey === 'primary1' ? (
                                      <TextColorPicker
                                        value={descriptionColor}
                                        onChange={handleDescriptionColorChange}
                                        brandColors={uniqueBrandColors}
                                      />
                                    ) : slotKey === 'primary2' ? (
                                      <TextColorPicker
                                        value={contentColor}
                                        onChange={handleContentColorChange}
                                        brandColors={uniqueBrandColors}
                                      />
                                    ) : slotKey === 'cta1' || slotKey === 'cta2' ? (
                                      <TextColorPicker
                                        value={ctaTextColor}
                                        onChange={handleCtaTextColorChange}
                                        brandColors={uniqueBrandColors}
                                      />
                                    ) : null}
                                  </div>
                                  <Textarea
                                    rows={2}
                                    value={dsSlotValues[slotKey] || ""}
                                    onChange={(e) => handleDsSlotChange(slotKey, e.target.value)}
                                  />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              No editable slots defined for this post type.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Headline</Label>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={showHeader}
                            onCheckedChange={(value) => {
                              if (isDraft) void ensureDraftCreated();
                              setShowHeader(value);
                            }}
                          />
                          <TextColorPicker
                            value={headerColor}
                            onChange={handleHeaderColorChange}
                            brandColors={uniqueBrandColors}
                          />
                        </div>
                      </div>
                      <Textarea rows={2} value={headerText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setHeaderText(e.target.value);
                      }} />

                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Subheading</Label>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={showDescription}
                            onCheckedChange={(value) => {
                              if (isDraft) void ensureDraftCreated();
                              setShowDescription(value);
                            }}
                          />
                          <TextColorPicker
                            value={descriptionColor}
                            onChange={handleDescriptionColorChange}
                            brandColors={uniqueBrandColors}
                          />
                        </div>
                      </div>
                      <Textarea rows={2} value={descriptionText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setDescriptionText(e.target.value);
                      }} />

                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Body</Label>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={showBody}
                            onCheckedChange={(value) => {
                              if (isDraft) void ensureDraftCreated();
                              setShowBody(value);
                            }}
                          />
                          <TextColorPicker
                            value={contentColor}
                            onChange={handleContentColorChange}
                            brandColors={uniqueBrandColors}
                          />
                        </div>
                      </div>
                      <Textarea rows={3} value={contentText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setContentText(e.target.value);
                      }} className="font-mono text-xs" />

                      <div className="flex items-center justify-between">
                        <Label className="text-sm">CTA</Label>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={showCta}
                            onCheckedChange={(value) => {
                              if (isDraft) void ensureDraftCreated();
                              setShowCta(value);
                            }}
                          />
                          <TextColorPicker
                            value={ctaTextColor}
                            onChange={handleCtaTextColorChange}
                            brandColors={uniqueBrandColors}
                          />
                        </div>
                      </div>
                      <Input value={ctaText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setCtaText(e.target.value);
                      }} />
                    </div>
                  )}

                  {/* Social Copy */}
                  {campaign && getSocialCopyFromCampaign(campaign).length > 0 && (
                    <div className="space-y-2 border-t pt-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="social-copy">
                          Social Copy
                          <span className="ml-1 text-xs text-muted-foreground">(Instagram)</span>
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowSocialCopyAI(!showSocialCopyAI)}
                          className="h-7 px-2"
                        >
                          <Wand2 className="h-3.5 w-3.5 mr-1" />
                          AI
                        </Button>
                      </div>
                      {showSocialCopyAI && (
                        <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                          <Input
                            placeholder="Optional: Add custom instructions..."
                            value={socialCopyAIPrompt}
                            onChange={(e) => setSocialCopyAIPrompt(e.target.value)}
                            className="text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleEnhanceText('social_copy')}
                              disabled={aiLoading === 'social_copy'}
                              className="flex-1"
                            >
                              {aiLoading === 'social_copy' ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                                  {socialCopyAIPrompt ? 'Generate' : 'Craft Social Copy'}
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setShowSocialCopyAI(false);
                                setSocialCopyAIPrompt('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                      <Textarea
                        id="social-copy"
                        value={socialCopyText}
                        onChange={(e) => setSocialCopyText(e.target.value)}
                        placeholder="Your Instagram caption here..."
                        rows={4}
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{socialCopyText.length} characters</span>
                        <span>From Campaign (not on-image)</span>
                      </div>
                    </div>
                  )}

                  {/* AI Generation */}
                  {creative && getSVGTemplate(creative.layout_type) && (
                    <div className="space-y-3 pt-4 border-t">
                      <Label className="text-base">AI Generation</Label>
                      <p className="text-sm text-muted-foreground">Generate content optimized for this template</p>
                      <div className="flex gap-2">
                        <Button
                          onClick={handleAIRewriteText}
                          disabled={generatingText}
                          variant="outline"
                          size="sm"
                          className="flex-1 gap-2"
                        >
                          {generatingText ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4" />
                              Rewrite text with AI
                            </>
                          )}
                        </Button>

                        <Button
                          onClick={handleAIGenerateImage}
                          disabled={generatingImage}
                          variant="outline"
                          size="sm"
                          className="flex-1 gap-2"
                        >
                          {generatingImage ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Wand2 className="h-4 w-4" />
                              Generate image with AI
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
                </Card>
              )}

              {activeSidebarTab === 'settings' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isDesignSystemCreative && (
                    <div className="space-y-4">
                      {designManifestLoading && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading design system…
                        </div>
                      )}

                      {designManifestError && (
                        <div className="text-sm text-destructive">
                          {designManifestError}
                        </div>
                      )}

                      {!designManifestLoading && !designManifestError && (
                        <>
                          <div className="space-y-2">
                            <Label className="text-sm">Post Type</Label>
                            <Select
                              value={dsPostTypeId || ""}
                              onValueChange={(value) => {
                                if (!value || value === dsPostTypeId) return;
                                setDsPostTypeId(value);
                                handleRegeneratePost({ newPostTypeId: value });
                              }}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select post type" />
                              </SelectTrigger>
                              <SelectContent>
                                {(designCampaignDefinition?.postTypeSequence || []).map((id) => (
                                  <SelectItem key={id} value={id}>
                                    {designPostTypesById[id]?.title || id}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm">Layout</Label>
                            <Select
                              value={dsLayoutId || ""}
                              onValueChange={(value) => {
                                if (!value || value === dsLayoutId) return;
                                setDsLayoutId(value);
                                handleRegeneratePost({ newLayoutId: value });
                              }}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select layout" />
                              </SelectTrigger>
                              <SelectContent>
                                {(designPostTypeDefinition?.allowedLayoutIds || []).map((id) => (
                                  <SelectItem key={id} value={id}>
                                    {designLayoutsById[id]?.title || id}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <Separator />

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm">Caption</Label>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleRegeneratePost({})}
                                disabled={dsRegenerating}
                              >
                                {dsRegenerating ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    Regenerating…
                                  </>
                                ) : (
                                  "Regenerate caption"
                                )}
                              </Button>
                            </div>
                            <Textarea
                              rows={4}
                              value={dsCaption}
                              onChange={(e) => setDsCaption(e.target.value)}
                            />
                          </div>

                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleCopyDesignSystemCaption}
                              className="flex-1"
                            >
                              Copy caption
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleExportPublic}
                              disabled={(!useJsonPublicTemplate && !publicRenderedSvg) || saving || dsRegenerating}
                              className="flex-1"
                            >
                              Export PNG
                            </Button>
                          </div>

                          <Button
                            type="button"
                            onClick={() => handleSaveDesignSystem()}
                            disabled={saving}
                            className="w-full"
                          >
                            {saving ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Saving…
                              </>
                            ) : (
                              "Save Design System Content"
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Swap Layout for weekly pack creatives */}
                  {isWeeklyPackCreative && weeklyPackMeta && (
                    <div className="space-y-2">
                      <Label className="text-sm">Layout</Label>
                      <p className="text-xs text-muted-foreground">
                        Swap to a different layout for this slot
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full gap-2"
                        onClick={() => setSwapPickerOpen(true)}
                      >
                        <Repeat className="h-4 w-4" />
                        Swap layout
                      </Button>
                    </div>
                  )}

                  {/* Export / Save for public renderer creatives */}
                  {usePublicRenderer && !isDesignSystemCreative && (
                    <div className="space-y-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleExportPublic}
                        disabled={(!useJsonPublicTemplate && !publicRenderedSvg) || saving}
                        className="w-full"
                      >
                        Export PNG
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              )}

        </aside>

        {/* ── Centre canvas (row 1, col 2) ── */}
        <div className="relative overflow-hidden min-h-0">
            <CanvasViewport
              canvasWidth={1080}
              canvasHeight={usePublicRenderer && publicTemplate?.format === 'story' ? 1920 : 1350}
              fitPadding={60}
              className="h-full"
            >
              {usePublicRenderer && publicCampaign && publicTemplateId && (publicTemplateLayoutFile || publicTemplateFile) ? (
                useJsonPublicTemplate && publicTemplateLayoutFile ? (
                  <PublicCampaignJsonRenderer
                    campaignId={publicCampaign.id}
                    templateId={publicTemplateId}
                    layoutFile={publicTemplateLayoutFile}
                    primary={publicPrimary}
                    overlayPack={(creative as any)?.overlay_pack ?? null}
                    fields={clampPublicFields(
                      {
                        headline: showHeader ? headerText : '',
                        subheading: showDescription ? descriptionText : '',
                        text_1: showBody ? contentText : '',
                        cta: showCta ? ctaText : '',
                      },
                      publicCampaign,
                      publicTemplateId,
                    )}
                    image={needsMultiImage ? undefined : publicImage || undefined}
                    image_1={needsMultiImage ? publicImage1 || undefined : undefined}
                    image_2={needsMultiImage ? publicImage2 || undefined : undefined}
                    image_3={multiImageCount >= 3 ? publicImage3 || undefined : undefined}
                    brandLogoUrl={resolvedBrandLogoUrl}
                    showLogo={showLogo}
                    onTextEdit={handleCanvasTextEdit}
                    textOverrides={canvasTextOverrides}
                    className="w-[1080px] h-auto"
                  />
                ) : (
                  <PublicCampaignRenderer
                    campaignId={publicCampaign.id}
                    templateId={publicTemplateId as any}
                    templateFile={publicTemplateFile as string}
                    primary={publicPrimary}
                    overlayPack={(creative as any)?.overlay_pack ?? null}
                    fields={clampPublicFields(
                      {
                        headline: showHeader ? headerText : '',
                        subheading: showDescription ? descriptionText : '',
                        text_1: showBody ? contentText : '',
                        cta: showCta ? ctaText : '',
                      },
                      publicCampaign,
                      publicTemplateId,
                    )}
                    image={needsBeforeAfter ? undefined : publicImage || undefined}
                    image_1={needsBeforeAfter ? publicImage1 || undefined : undefined}
                    image_2={needsBeforeAfter ? publicImage2 || undefined : undefined}
                    imageCropOffsets={imageCropOffsets}
                    positioningSlot={positioningSlot as 'image' | 'image_1' | 'image_2' | null}
                    onPositionChange={handleImagePositionChange}
                    className="w-[1080px] h-auto"
                    onRenderedSvg={setPublicRenderedSvg}
                    onFieldClick={(field) => setActivePublicField(field as any)}
                    onImageClick={handleImageSlotClick}
                    brandLogoUrl={resolvedBrandLogoUrl}
                    showLogo={showLogo}
                    logoPosition={logoPosition}
                    logoSize={logoSize}
                    fieldColors={{
                      headline: headerColor,
                      subheading: descriptionColor,
                      text_1: contentColor,
                      cta: ctaTextColor,
                    }}
                  />
                )
              ) : (
                previewCreative && (
                  <UnifiedCreativeRenderer
                    creative={previewCreative}
                    brandLogoUrl={resolvedBrandLogoUrl}
                    editable={true}
                    layerOverrides={layerOverrides}
                    onTextEdit={handleInlineTextEdit}
                    onTextColorChange={handleInlineTextColorChange}
                    onTextAIRewrite={handleInlineTextAIRewrite}
                    brandColors={uniqueBrandColors}
                    logoPosition={logoPosition}
                    logoSize={logoSize}
                    campaign={campaign}
                    brandSettings={brandSettings}
                  />
                )
              )}
            </CanvasViewport>
            {useJsonPublicTemplate && publicCampaign && publicTemplateId && publicTemplateLayoutFile && (
              <PublicCampaignJsonRenderer
                exportMode
                containerRef={publicJsonExportRef}
                campaignId={publicCampaign.id}
                templateId={publicTemplateId}
                layoutFile={publicTemplateLayoutFile}
                primary={publicPrimary}
                overlayPack={(creative as any)?.overlay_pack ?? null}
                fields={clampPublicFields(
                  {
                    headline: showHeader ? headerText : '',
                    subheading: showDescription ? descriptionText : '',
                    text_1: showBody ? contentText : '',
                    cta: showCta ? ctaText : '',
                  },
                  publicCampaign,
                  publicTemplateId,
                )}
                image={needsMultiImage ? undefined : publicImage || undefined}
                image_1={needsMultiImage ? publicImage1 || undefined : undefined}
                image_2={needsMultiImage ? publicImage2 || undefined : undefined}
                image_3={multiImageCount >= 3 ? publicImage3 || undefined : undefined}
                brandLogoUrl={resolvedBrandLogoUrl}
                showLogo={showLogo}
              />
            )}
            {isRefreshing && (
              <div className="pointer-events-none absolute right-4 top-4 z-30 flex items-center gap-2 rounded-full bg-card/90 px-3 py-1 text-xs text-muted-foreground shadow">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                Loading updates...
              </div>
            )}
        </div>

        {/* ── Footer (row 2, col 2) ── */}
        {totalCreatives > 0 && footerItems.length > 0 && (
          <EditorFooter
            items={footerItems}
            activeIndex={activeIndex >= 0 ? activeIndex : 0}
            total={totalCreatives}
          />
        )}
      </div>

      {/* Positioning Mode Overlay with Instructions */}
      {positioningSlot && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-3">
          {/* Instruction text */}
          <div className="bg-card/95 backdrop-blur px-4 py-2 rounded-full shadow-lg border border-border">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Drag to reposition</span> the image within the frame
            </p>
          </div>
          {/* Done button */}
          <Button
            onClick={finishPositioning}
            className="shadow-xl gap-2 px-8 bg-primary hover:bg-primary/90"
            size="lg"
          >
            <Check className="h-5 w-5" />
            Done Positioning
          </Button>
        </div>
      )}
    </AppLayout>
  );
}
