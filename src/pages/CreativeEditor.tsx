import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, Loader2, Sparkles, Check, RotateCcw, ChevronUp, ChevronDown, Wand2, Palette, Download } from "lucide-react";
import { getTemplateById } from "@/config/creativeTemplates";
import { getSVGTemplate } from "@/config/svgTemplates";
import type { Database } from "@/integrations/supabase/types";
import { enhanceText } from "@/actions/aiGeneration";
import { loadPublicCampaignDefinition } from "@/campaigns/publicCampaigns";
import type { PublicCampaignDefinition } from "@/types/publicCampaign";
import type { PublicDraftCreative } from "@/campaigns/drafts/storage";
import { deleteDraft, updateDraft } from "@/campaigns/drafts/storage";
import { generateNewClientStarter } from "@/campaigns/generation/generateNewClientStarter";
import type { SocialCopy, Campaign as CampaignV2 } from "@/types/campaign";
import { getSocialCopyFromCampaign } from "@/utils/socialCopyHelpers";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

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
                      ? 'text-gray-600' 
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

export default function CreativeEditor({ draft }: { draft?: PublicDraftCreative } = {}) {
  const { workspaceId, campaignId, creativeId } = useParams<{ 
    workspaceId: string; 
    campaignId?: string;
    creativeId?: string;
  }>();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isDraft = !!draft;
  const [publicCampaign, setPublicCampaign] = useState<PublicCampaignDefinition | null>(null);
  const [publicTemplateId, setPublicTemplateId] = useState<string | null>(null);
  const [publicTemplateFile, setPublicTemplateFile] = useState<string | null>(null);
  const [publicIndustry, setPublicIndustry] = useState<string | null>(null);
  const [publicImage, setPublicImage] = useState<string | null>(null);
  const [publicImage1, setPublicImage1] = useState<string | null>(null);
  const [publicImage2, setPublicImage2] = useState<string | null>(null);
  const [publicRenderedSvg, setPublicRenderedSvg] = useState<string>('');
  const [publicPrimary, setPublicPrimary] = useState<string>('#111111');
  const [contentText, setContentText] = useState<string>('');
  const [activePublicField, setActivePublicField] = useState<'headline' | 'subheading' | 'text_1' | 'cta' | null>(null);

  const parsePublicLayoutType = (layoutType: string): { publicCampaignId: string; templateId: string } | null => {
    // format: public:<campaignId>:<templateId>
    const parts = layoutType.split(':');
    if (parts.length < 3) return null;
    return { publicCampaignId: parts[1], templateId: parts.slice(2).join(':') };
  };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [creative, setCreative] = useState<Creative | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [brandSettings, setBrandSettings] = useState<BrandSettings | null>(null);
  const [campaignCreatives, setCampaignCreatives] = useState<Creative[]>([]);

  const isPublicCreative = useMemo(() => {
    const lt = (creative as any)?.layout_type as string | undefined;
    return !isDraft && typeof lt === 'string' && lt.startsWith('public:');
  }, [isDraft, (creative as any)?.layout_type]);
  
  // Local state for editing
  const [headerText, setHeaderText] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [showHeader, setShowHeader] = useState(true);
  const [showDescription, setShowDescription] = useState(true);
  const [showCta, setShowCta] = useState(true);
  const [showLogo, setShowLogo] = useState(true);
  
  // Social copy state (separate from on-image text)
  const [socialCopyText, setSocialCopyText] = useState("");
  const [socialCopyId, setSocialCopyId] = useState<string | null>(null);
  
  // Color state
  const [headerColor, setHeaderColor] = useState("#101828");
  const [descriptionColor, setDescriptionColor] = useState("#101828");
  const [ctaTextColor, setCtaTextColor] = useState("#FFFFFF");
  const [ctaBgColor, setCtaBgColor] = useState<string | null>(null);
  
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

  // Undo stack for inline text edits
  const [undoStack, setUndoStack] = useState<Array<{
    textId: string;
    previousValue: string;
    newValue: string;
  }>>([]);

  // Preserve initial values to support reset
  const initialValuesRef = useRef<{
    creative: Creative;
    headerText: string;
    descriptionText: string;
    ctaText: string;
    showCta: boolean;
    showLogo: boolean;
    headerColor: string;
    descriptionColor: string;
    ctaTextColor: string;
    airdropIgnoreColor: string | null;
    airdropAcceptColor: string | null;
    ctaBgColor: string | null;
    useBrandColors: boolean;
    logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    logoSize: number;
    layerOverrides: LayerOverrides;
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
  const colorsArray = brandSettings?.colors || [];
  
  // Handle 'colours' which can be Json (array, object, etc.)
  let coloursArray: string[] = [];
  if (brandSettings?.colours) {
    if (Array.isArray(brandSettings.colours)) {
      coloursArray = brandSettings.colours;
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

    const applied = overrides['logo'] || {};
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

    const applied = overrides['logo'] || {};
    const currentWidth = applied.width ?? logoLayer.width ?? 160;
    const baseWidth = logoLayer.width ?? 160;
    return currentWidth / baseWidth;
  };
  
  useEffect(() => {
    if (!isDraft && creativeId && currentWorkspace) {
      loadCreative();
    }
  }, [isDraft, creativeId, currentWorkspace]);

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
      setPublicIndustry((campaign as any)?.industry ?? null);
      setPublicPrimary((creative as any).cta_bg_color || def.uiOptions.shared.primary?.[0] || '#111111');
      setHeaderText((creative as any).header_text || '');
      setDescriptionText((creative as any).description_text || '');
      setCtaText((creative as any).cta_text || '');
      setContentText((creative as any).content_text || '');

      const variants = (creative as any).background_variants as any;
      if (parsed.templateId === 'post_3_proof' && variants) {
        setPublicImage1(variants.image_1 ?? null);
        setPublicImage2(variants.image_2 ?? null);
      } else {
        setPublicImage((creative as any).background_image_url || null);
      }
    })().catch((e) => console.error('[CreativeEditor] Failed to load public campaign for saved creative:', e));

    return () => {
      cancelled = true;
    };
  }, [isPublicCreative, (creative as any)?.layout_type, (creative as any)?.background_variants, (creative as any)?.background_image_url, (creative as any)?.cta_bg_color, (creative as any)?.header_text, (creative as any)?.description_text, (creative as any)?.cta_text, (creative as any)?.content_text, (campaign as any)?.industry]);

  const loadCreative = async () => {
    if (!creativeId || !currentWorkspace) return;

    try {
      setLoading(true);

      // Fetch creative (select specific columns to avoid missing column errors).
      // NOTE: Some environments may not have newer columns yet (e.g. airdrop_*_color).
      // In that case, retry with a legacy select list so the UI doesn't break.
      const baseSelect = `
          id,
          campaign_id,
          layout_type,
          aspect_ratio,
          background_image_url,
          background_source,
          background_variants,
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

      if (campaignError) {
        console.error('Error loading campaign:', campaignError);
      } else {
        setCampaign(campaignData);
        
        // Load all creatives from this campaign for template switcher
        const { data: allCreatives, error: creativesError } = await supabase
          .from('creatives')
          .select('*')
          .eq('campaign_id', data.campaign_id)
          .order('created_at', { ascending: true });
        
        if (!creativesError && allCreatives) {
          setCampaignCreatives(allCreatives);
        }
        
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
      
      // Set local edit state
      setHeaderText(data.header_text || "");
      setDescriptionText(data.description_text || "");
      setCtaText(data.cta_text || "");
      setShowHeader(true);
      setShowDescription(true);
      setShowCta(data.show_cta ?? true);
      setShowLogo(data.show_logo ?? false);
      
      // Set color state
      setHeaderColor(data.header_color || "#101828");
      setDescriptionColor(data.description_color || "#101828");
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
        showCta: data.show_cta,
        showLogo: data.show_logo,
        headerColor: data.header_color || "#101828",
        descriptionColor: data.description_color || "#101828",
        ctaTextColor: data.cta_text_color || "#FFFFFF",
        airdropIgnoreColor: (data as any).airdrop_ignore_color || null,
        airdropAcceptColor: (data as any).airdrop_accept_color || null,
        ctaBgColor: data.cta_bg_color || null,
        useBrandColors: usingBrand,
        logoPosition: 'bottom-right',
        logoSize: 1.0,
        layerOverrides: {},
        strip_1: data.strip_1 || getStripDefault('t1-strip-1'),
        strip_2: data.strip_2 || getStripDefault('t1-strip-2'),
        strip_3: data.strip_3 || getStripDefault('t1-strip-3'),
        strip_4: data.strip_4 || getStripDefault('t1-strip-4'),
        strip_5: data.strip_5 || getStripDefault('t1-strip-5'),
        strip_6: data.strip_6 || getStripDefault('t1-strip-6'),
        strip_7: data.strip_7 || getStripDefault('t1-strip-7'),
        strip_8: data.strip_8 || getStripDefault('t1-strip-8'),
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

      // Fetch brand settings
      const { data: brandData, error: brandError } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (brandError) {
        console.error('Error loading brand settings:', brandError);
      }
      setBrandSettings(brandData);

    } catch (error: any) {
      console.error('Error loading creative:', error);
      toast({
        title: "Error loading creative",
        description: error.message || "Failed to load creative",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resolvePublicAssetUrl = (publicCampaignId: string, relOrAbs: string | null | undefined) => {
    if (!relOrAbs) return null;
    if (relOrAbs.startsWith('/')) return relOrAbs;
    return `/Campaigns/${publicCampaignId}/${relOrAbs}`;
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

  const handleSave = async () => {
    if (isDraft) return handleSaveDraft();
    if (!creative || !creativeId) return;

    try {
      setSaving(true);

      // Save creative (on-image text only)
      const { error: creativeError } = await supabase
        .from('creatives')
        .update({
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          content_text: contentText,
          cta_bg_color: isPublicCreative ? publicPrimary : ctaBgColor,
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

      // Reload to get fresh data
      await loadCreative();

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
          show_header: true,
          show_description: true,
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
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
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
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
          strip_1: updatedCreative.strip_1,
          strip_2: updatedCreative.strip_2,
          strip_3: updatedCreative.strip_3,
          strip_4: updatedCreative.strip_4,
          strip_5: updatedCreative.strip_5,
          strip_6: updatedCreative.strip_6,
          strip_7: updatedCreative.strip_7,
          strip_8: updatedCreative.strip_8,
        });
      }

      // Reset local state
      setHeaderText(initial.headerText);
      setDescriptionText(initial.descriptionText);
      setCtaText(initial.ctaText);
      setShowCta(initial.showCta);
      setShowLogo(initial.showLogo);
      setHeaderColor(initial.headerColor);
      setDescriptionColor(initial.descriptionColor);
      setCtaTextColor(initial.ctaTextColor);
      setCtaBgColor(initial.ctaBgColor);
      setUseBrandColors(initial.useBrandColors);
      setLogoPosition('bottom-right');
      setLogoSize(1.0);
      setLayerOverrides({});
      
      // Clear undo stack
      setUndoStack([]);
      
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
    if (!publicRenderedSvg) return;
    try {
      await downloadSVGAsPNG(publicRenderedSvg, `${publicTemplateId || 'creative'}.png`);
      toast({
        title: "Export started",
        description: "Rendering SVG to PNG...",
      });
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error?.message || "Could not export creative",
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
      
      // Add to undo stack
      setUndoStack(prev => [...prev, { textId, previousValue, newValue, fieldName }]);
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
    if (undoStack.length === 0) {
      toast({
        title: "Nothing to undo",
        description: "No recent changes to undo",
      });
      return;
    }
    
    if (!creativeId || !creative) return;
    
    // Get the last change
    const lastChange: any = undoStack[undoStack.length - 1];
    const fieldName = lastChange.fieldName;
    
    // Update local state if it's a header or description field
    if (fieldName === 'header_text') {
      setHeaderText(lastChange.previousValue);
    } else if (fieldName === 'description_text') {
      setDescriptionText(lastChange.previousValue);
    }
    
    // Update database
    supabase
      .from('creatives')
      .update({
        [fieldName]: lastChange.previousValue,
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', creativeId)
      .then(({ error }) => {
        if (error) {
          console.error('Error undoing change:', error);
          toast({
            title: "Error",
            description: "Failed to undo change",
            variant: "destructive",
          });
          return;
        }
        
        // Update creative state
        setCreative({
          ...creative,
          [fieldName]: lastChange.previousValue,
        } as Creative);
        
        console.log(`[CreativeEditor] Undone ${fieldName} to:`, lastChange.previousValue);
      });
    
    // Remove from undo stack
    setUndoStack(prev => prev.slice(0, -1));
    
    toast({
      title: "Undone",
      description: "Last change has been undone",
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+Z (Mac) or Ctrl+Z (Windows/Linux) for Undo
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undoStack, handleUndo]);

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
    brandSettings?.logo_url || (creative as any)?.brand_logo_url || currentWorkspace?.logo_url || undefined;
  const usePublicRenderer = isDraft || isPublicCreative;
  const publicTemplate = useMemo(() => {
    if (!publicCampaign || !publicTemplateId) return null;
    return publicCampaign.templates.find((t) => t.id === publicTemplateId) ?? null;
  }, [publicCampaign, publicTemplateId]);
  const publicImages = useMemo(() => {
    if (!publicCampaign || !publicIndustry) return [];
    return (publicCampaign.assets?.[publicIndustry]?.images ?? []) as string[];
  }, [publicCampaign, publicIndustry]);
  const needsBeforeAfter = useMemo(() => publicTemplateId === 'post_3_proof', [publicTemplateId]);

  if (loading) {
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
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText || (creative as any).content_text,
        show_header: showHeader,
        show_description: showDescription,
        show_cta: showCta,
        show_logo: showLogo,
        header_color: headerColor,
        description_color: descriptionColor,
        cta_text_color: ctaTextColor,
        cta_bg_color: ctaBgColor,
        background_variants: (creative as any).background_variants,
      } as Creative)
    : null;

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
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
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {isDraft ? 'Back to Templates' : 'Back to Campaign'}
          </Button>
          <div className="flex gap-2">
            <Button
              onClick={handleRewriteWithBrandVoice}
              disabled={rewriting || saving}
              variant="outline"
              className="gap-2"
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
              disabled={saving || rewriting || undoStack.length === 0}
              variant="outline"
              className="gap-2"
              title={`Undo ${undoStack.length} change${undoStack.length !== 1 ? 's' : ''}`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              Undo {undoStack.length > 0 && `(${undoStack.length})`}
            </Button>
            <Button
              onClick={handleResetToOriginal}
              disabled={saving || rewriting}
              variant="outline"
              className="gap-2"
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
            <Button
              onClick={handleSave}
              disabled={saving || rewriting}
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
            {usePublicRenderer && (
              <Button
                onClick={handleExportPublic}
                disabled={!publicRenderedSvg || saving || rewriting}
                variant="outline"
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export PNG
              </Button>
            )}
          </div>
        </div>

        {/* Main Content: two-column layout (preview + right panel) */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Center: Live preview */}
          <div className="flex-1">
            <Card>
              <CardHeader>
                <CardTitle>Live Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <div 
                    style={{ 
                      width: usePublicRenderer && publicTemplate?.format === 'story' ? '540px' : '540px',
                      height: usePublicRenderer && publicTemplate?.format === 'story' ? '960px' : '675px',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <div 
                      style={{ 
                        transform: 'scale(0.5)',
                        transformOrigin: 'top left',
                        width: '1080px',
                        height: usePublicRenderer && publicTemplate?.format === 'story' ? '1920px' : '1350px',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                      }}
                    >
                      {usePublicRenderer && publicCampaign && publicTemplateId && publicTemplateFile ? (
                        <PublicCampaignRenderer
                          campaignId={publicCampaign.id}
                          templateId={publicTemplateId as any}
                          templateFile={publicTemplateFile}
                          primary={publicPrimary}
                          fields={{
                            headline: headerText,
                            subheading: descriptionText,
                            text_1: contentText,
                            cta: ctaText,
                          }}
                          image={needsBeforeAfter ? undefined : (publicImage || undefined)}
                          image_1={needsBeforeAfter ? (publicImage1 || undefined) : undefined}
                          image_2={needsBeforeAfter ? (publicImage2 || undefined) : undefined}
                          className="w-[1080px] h-auto"
                          onRenderedSvg={setPublicRenderedSvg}
                          onFieldClick={(field) => setActivePublicField(field as any)}
                          brandLogoUrl={resolvedBrandLogoUrl}
                          showLogo={showLogo}
                          logoPosition={logoPosition}
                          logoSize={logoSize}
                          fieldColors={{
                            headline: headerColor,
                            subheading: descriptionColor,
                            cta: ctaTextColor,
                          }}
                        />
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
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Simplified controls */}
          <div className="w-full lg:w-96 space-y-4">
            <details className="border rounded-md" open>
              <summary className="cursor-pointer px-3 py-2 font-semibold flex justify-between items-center">
                Creative Settings
                <span className="text-xs text-muted-foreground">MVP</span>
              </summary>
              <div className="p-3 border-t space-y-6">
                {usePublicRenderer && publicCampaign && publicTemplateId && (
                  <div className="space-y-3 p-3 bg-muted/40 rounded-md border">
                    <div className="text-sm font-semibold">Template</div>
                    <div className="text-xs text-muted-foreground">
                      {publicCampaign.id} / {publicTemplateId} ({publicIndustry})
                    </div>

                    <div className="space-y-2">
                      <Label>Primary</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={publicPrimary}
                          onChange={(e) => setPublicPrimary(e.target.value)}
                          className="w-12 h-9 p-1"
                        />
                        <Input
                          type="text"
                          value={publicPrimary}
                          onChange={(e) => setPublicPrimary(e.target.value)}
                          className="flex-1 h-9 text-xs font-mono"
                        />
                      </div>
                    </div>

                    {!needsBeforeAfter ? (
                      <div className="space-y-2">
                        <Label>Image</Label>
                        <Select value={publicImage || ''} onValueChange={(v) => setPublicImage(v)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select image" />
                          </SelectTrigger>
                          <SelectContent>
                            {publicImages.map((p) => (
                              <SelectItem key={p} value={p}>
                                {p}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="Or paste image URL…"
                          value={publicImage || ''}
                          onChange={(e) => setPublicImage(e.target.value)}
                          className="text-xs"
                        />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label>Before (image_1)</Label>
                          <Select value={publicImage1 || ''} onValueChange={(v) => setPublicImage1(v)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select image" />
                            </SelectTrigger>
                            <SelectContent>
                              {publicImages.map((p) => (
                                <SelectItem key={p} value={p}>
                                  {p}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>After (image_2)</Label>
                          <Select value={publicImage2 || ''} onValueChange={(v) => setPublicImage2(v)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select image" />
                            </SelectTrigger>
                            <SelectContent>
                              {publicImages.map((p) => (
                                <SelectItem key={p} value={p}>
                                  {p}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Inline editor for public templates */}
                {usePublicRenderer && activePublicField && (
                  <div className="space-y-3 p-3 bg-muted/40 rounded-md border">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold capitalize">
                        Editing: {activePublicField.replace('_', ' ')}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => setActivePublicField(null)}>
                        Done
                      </Button>
                    </div>

                    {activePublicField === 'headline' && (
                      <Textarea value={headerText} onChange={(e) => setHeaderText(e.target.value)} rows={2} />
                    )}
                    {activePublicField === 'subheading' && (
                      <Textarea value={descriptionText} onChange={(e) => setDescriptionText(e.target.value)} rows={2} />
                    )}
                    {activePublicField === 'text_1' && (
                      <Textarea
                        value={contentText}
                        onChange={(e) => setContentText(e.target.value)}
                        rows={4}
                        className="font-mono text-xs"
                      />
                    )}
                    {activePublicField === 'cta' && (
                      <Input value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
                    )}

                    {(activePublicField === 'headline' ||
                      activePublicField === 'subheading' ||
                      activePublicField === 'cta') && (
                      <div className="space-y-2">
                        <Label>Text color</Label>
                        <Input
                          type="color"
                          value={
                            activePublicField === 'headline'
                              ? headerColor
                              : activePublicField === 'subheading'
                                ? descriptionColor
                                : ctaTextColor
                          }
                          onChange={(e) => {
                            const color = e.target.value;
                            if (activePublicField === 'headline') setHeaderColor(color);
                            if (activePublicField === 'subheading') setDescriptionColor(color);
                            if (activePublicField === 'cta') setCtaTextColor(color);
                          }}
                          className="w-12 h-10 p-1"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Social Copy - from Campaign.socialCopy */}
                {campaign && getSocialCopyFromCampaign(campaign).length > 0 && (
                  <div className="space-y-2">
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
                    <p className="text-xs text-muted-foreground">
                      This caption is saved to the campaign and used when scheduling posts.
                    </p>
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

                {/* NEW: Template-aware AI Generation Buttons */}
                {creative && getSVGTemplate(creative.layout_type) && (
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-base">AI Generation</Label>
                    <p className="text-sm text-muted-foreground">
                      Generate content optimized for this template
                    </p>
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

                {/* Theme Color Picker */}
                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-base">Theme Color</Label>
                  <p className="text-sm text-muted-foreground">
                    Choose the accent color for backgrounds and buttons.
                  </p>
                  
                  <div className="flex flex-wrap gap-3">
                    {/* Original (Template Default) */}
                    <button
                      type="button"
                      onClick={() => {
                        setUseBrandColors(false);
                        setCtaBgColor(null);
                        if (usePublicRenderer) {
                          const fallback =
                            publicCampaign?.uiOptions?.shared?.primary?.[0] ?? '#111111';
                          setPublicPrimary(fallback);
                        }
                      }}
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                        !useBrandColors 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div 
                        className="w-8 h-8 rounded-full border-2 border-dashed border-muted-foreground/50"
                        style={{ background: 'linear-gradient(135deg, #EC4899 50%, #F9A8D4 50%)' }}
                      />
                      <span className="text-xs font-medium">Original</span>
                    </button>
                    
                    {/* Brand Primary */}
                    {brandSettings?.primary_colour && (
                      <button
                        type="button"
                        onClick={() => {
                          setUseBrandColors(true);
                          setCtaBgColor(brandSettings.primary_colour);
                          if (usePublicRenderer) {
                            setPublicPrimary(brandSettings.primary_colour);
                          }
                        }}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                          useBrandColors && ctaBgColor === brandSettings.primary_colour
                            ? 'border-primary bg-primary/5' 
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div 
                          className="w-8 h-8 rounded-full border"
                          style={{ backgroundColor: brandSettings.primary_colour }}
                        />
                        <span className="text-xs font-medium">Primary</span>
                      </button>
                    )}
                    
                    {/* Brand Secondary */}
                    {brandSettings?.secondary_colour && (
                      <button
                        type="button"
                        onClick={() => {
                          setUseBrandColors(true);
                          setCtaBgColor(brandSettings.secondary_colour);
                          if (usePublicRenderer) {
                            setPublicPrimary(brandSettings.secondary_colour);
                          }
                        }}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                          useBrandColors && ctaBgColor === brandSettings.secondary_colour
                            ? 'border-primary bg-primary/5' 
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div 
                          className="w-8 h-8 rounded-full border"
                          style={{ backgroundColor: brandSettings.secondary_colour }}
                        />
                        <span className="text-xs font-medium">Secondary</span>
                      </button>
                    )}
                    
                    {/* Additional brand colors from the colors/colours arrays */}
                    {uniqueBrandColors
                      .filter(color => 
                        color !== brandSettings?.primary_colour && 
                        color !== brandSettings?.secondary_colour
                      )
                      .map((color: string, index: number) => (
                        <button
                          key={`${color}-${index}`}
                          type="button"
                          onClick={() => {
                            setUseBrandColors(true);
                            setCtaBgColor(color);
                            if (usePublicRenderer) {
                              setPublicPrimary(color);
                            }
                          }}
                          className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                            useBrandColors && ctaBgColor === color
                              ? 'border-primary bg-primary/5' 
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div 
                            className="w-8 h-8 rounded-full border"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-xs font-medium">Color {index + 1}</span>
                        </button>
                      ))}
                    
                    {/* Custom color option */}
                    <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 border-border">
                      <Input
                        type="color"
                        value={ctaBgColor || '#EC4899'}
                        onChange={(e) => {
                          setUseBrandColors(true);
                          setCtaBgColor(e.target.value);
                          if (usePublicRenderer) {
                            setPublicPrimary(e.target.value);
                          }
                        }}
                        className="w-8 h-8 p-0 border-0 rounded-full cursor-pointer"
                        title="Custom color"
                      />
                      <span className="text-xs font-medium">Custom</span>
                    </div>
                  </div>
                  
                  {uniqueBrandColors.length === 0 && (
                    <p className="text-xs text-muted-foreground italic">
                      Set up your brand colors in Brand DNA to see more options.
                    </p>
                  )}
                </div>

                {/* Visibility Toggles */}
                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-base">Visibility</Label>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-logo" className="font-normal">
                      Show Logo
                    </Label>
                    <Switch
                      id="show-logo"
                      checked={showLogo}
                      onCheckedChange={setShowLogo}
                    />
                  </div>

                  {/* Logo positioning controls - available for all templates */}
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
                          variant={logoPosition === option.id ? "secondary" : "outline"}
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
                      <div className="flex-1 text-center font-medium">
                        {Math.round(logoSize * 100)}%
                      </div>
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
              </div>
            </details>

            {/* Templates Section - Switch between creatives in campaign */}
            {campaignCreatives.length > 1 && (
              <details className="border rounded-md">
                <summary className="cursor-pointer px-3 py-2 font-semibold flex justify-between items-center">
                  Templates
                  <span className="text-xs text-muted-foreground">{campaignCreatives.length} creatives</span>
                </summary>
                <div className="p-3 border-t space-y-2">
                  {campaignCreatives.map((c, index) => {
                    const isActive = c.id === creative?.id;
                    return (
                      <Card
                        key={c.id}
                        className={`cursor-pointer transition-all relative ${
                          isActive 
                            ? 'ring-2 ring-primary shadow-md' 
                            : 'hover:shadow-sm hover:ring-1 hover:ring-border'
                        }`}
                        onClick={() => {
                          if (!isActive) {
                            navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${c.id}`);
                          }
                        }}
                      >
                        {/* Selected indicator */}
                        {isActive && (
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
                                  creative={c}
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
              </details>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
