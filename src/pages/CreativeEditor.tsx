import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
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
import { EditorFooter } from "@/components/CreativeEditor/EditorFooter";
import { CanvasViewport } from "@/components/CreativeEditor/CanvasViewport";
import type { CropOffset } from "@/utils/svgImageSlots";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Sparkles, Check, ChevronUp, ChevronDown, Wand2, Palette, Download, Upload, Type } from "lucide-react";
import { getTemplateById } from "@/config/creativeTemplates";
import { getSVGTemplate } from "@/config/svgTemplates";
import type { Database } from "@/integrations/supabase/types";
import { enhanceText } from "@/actions/aiGeneration";
import { callEdgeFunction, type ExportCreativeAiPngResponse } from "@/actions/edgeFunctions";
import { loadPublicCampaignDefinition, prefetchPublicTemplateSvgs } from "@/campaigns/publicCampaigns";
import type { PublicCampaignDefinition } from "@/types/publicCampaign";
import type { PublicDraftCreative } from "@/campaigns/drafts/storage";
import { deleteDraft, updateDraft } from "@/campaigns/drafts/storage";
import { generateNewClientStarter } from "@/campaigns/generation/generateNewClientStarter";
import type { SocialCopy, Campaign as CampaignV2 } from "@/types/campaign";
import { getSocialCopyFromCampaign } from "@/utils/socialCopyHelpers";
import { applyHeroImageToAiHtml } from "@/lib/applyHeroImageToAiHtml";
import {
  AI_HTML_IFRAME_SANDBOX,
  buildAiHtmlSrcDoc,
  DEFAULT_AI_HTML_LOGO_SCALE_PCT,
} from "@/lib/buildAiHtmlSrcDoc";
import { mergeLayerStyleTextColor, parseLayerStyleOverrides } from "@/lib/layerStyleOverrides";
import { sanitizeColor } from "@/lib/utils";
import { ctaTextColorForBackground, ensureContrastRatio } from "@/lib/colorContrast";
import {
  computeAutoSelection,
  ControlledV1BuilderControls,
  type ControlledV1Family,
  type ControlledV1Mode,
  type ControlledV1Template,
} from "@/components/dev/ControlledV1BuilderControls";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

/** `creatives` string columns editable from SVG template `editableText.bind` values. */
const CREATIVE_STRING_TEXT_BINDS = new Set<string>([
  'header_text',
  'description_text',
  'cta_text',
  'cta_message',
  'content_text',
  'strip_1',
  'strip_2',
  'strip_3',
  'strip_4',
  'strip_5',
  'strip_6',
  'strip_7',
  'strip_8',
  'intro_text',
  'label_text',
  'option_a_label',
  'option_b_label',
  'cta_line_1',
  'cta_line_2',
  'cta_line_3',
]);

type EditorSnapshot = {
  timestamp: number;
  // Text fields
  headerText: string;
  descriptionText: string;
  ctaText: string;
  captionText: string;
  // Images
  publicImage: string | null;
  publicImage1: string | null;
  publicImage2: string | null;
  backgroundImageUrl: string | null;
  imageAUrl: string | null;
  imageBUrl: string | null;
  imageCropOffsets: Record<string, { offsetX: number; offsetY: number }>;
  // Colors
  publicPrimary: string;
  headerColor: string;
  descriptionColor: string;
  ctaTextColor: string;
  ctaBgColor: string | null;
  // Visibility toggles
  showHeader: boolean;
  showDescription: boolean;
  showCta: boolean;
  showLogo: boolean;
  showInstagramHandle: boolean;
};

/** PostgREST error when creatives.show_instagram_handle migration not applied yet. */
function isMissingCreativesInstagramColumnError(message: string | undefined): boolean {
  if (!message) return false;
  return (
    message.includes('show_instagram_handle') ||
    (message.includes('schema cache') && message.toLowerCase().includes('creatives'))
  );
}

function EditorOverlayPanel({
  children,
  className,
  style,
  onMouseEnter,
}: {
  children: ReactNode;
  className: string;
  style?: CSSProperties;
  onMouseEnter?: MouseEventHandler<HTMLDivElement>;
}) {
  // Must be inside AppLayout (SidebarProvider), so keep this hook usage in a child component.
  const { state: globalSidebarState, isMobile: isGlobalSidebarMobile } = useSidebar();
  const sidebarExpanded = !isGlobalSidebarMobile && globalSidebarState === "expanded";

  return (
    <div
      className={className}
      onMouseEnter={onMouseEnter}
      style={{
        ...style,
        left: `calc(${sidebarExpanded ? "var(--sidebar-width)" : "0px"} + 6rem)`,
      }}
    >
      {children}
    </div>
  );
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
                      ? 'text-gray-600'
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
  const [publicIndustry, setPublicIndustry] = useState<string | null>(null);
  const [publicImage, setPublicImage] = useState<string | null>(null);
  const [publicImage1, setPublicImage1] = useState<string | null>(null);
  const [publicImage2, setPublicImage2] = useState<string | null>(null);
  const [publicRenderedSvg, setPublicRenderedSvg] = useState<string>('');
  const [publicPrimary, setPublicPrimary] = useState<string>('#111111');
  const [activeImageSlot, setActiveImageSlot] = useState<'image' | 'image_1' | 'image_2' | 'background' | 'image_a' | 'image_b' | null>(null);
  const [positioningSlot, setPositioningSlot] = useState<'image' | 'image_1' | 'image_2' | null>(null);
  const [imageCropOffsets, setImageCropOffsets] = useState<Record<string, { offsetX: number; offsetY: number }>>({});
  const [backgroundImageUrl, setBackgroundImageUrl] = useState<string | null>(null);
  const [imageAUrl, setImageAUrl] = useState<string | null>(null);
  const [imageBUrl, setImageBUrl] = useState<string | null>(null);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'brand' | 'uploads' | 'text'>('brand');
  const [sidebarPanelVisible, setSidebarPanelVisible] = useState<boolean>(false);
  const [sidebarPanelPinned, setSidebarPanelPinned] = useState<boolean>(false);
  const [sidebarPanelCollapsed, setSidebarPanelCollapsed] = useState<boolean>(true);
  const [userUploads, setUserUploads] = useState<string[]>([]);
  const [uploadsLoading, setUploadsLoading] = useState(false);
  const [uploadsError, setUploadsError] = useState<string | null>(null);
  const [brandDnaImages, setBrandDnaImages] = useState<string[]>([]);
  const [brandAssetsLogoUrl, setBrandAssetsLogoUrl] = useState<string | null>(null);
  const [availableLogoUrls, setAvailableLogoUrls] = useState<string[]>([]);
  const [logosLoading, setLogosLoading] = useState(false);
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [instagramHandle, setInstagramHandle] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [fitZoom, setFitZoom] = useState<number>(1.0);
  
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

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAutoCreating, setIsAutoCreating] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [exportingAiPng, setExportingAiPng] = useState(false);
  const [creative, setCreative] = useState<Creative | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [brandSettings, setBrandSettings] = useState<BrandSettings | null>(null);
  const [campaignCreatives, setCampaignCreatives] = useState<Creative[]>([]);
  
  // Cache of public campaign definitions for thumbnail rendering
  const [publicCampaignsCache, setPublicCampaignsCache] = useState<Record<string, PublicCampaignDefinition>>({});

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
  const [showInstagramHandle, setShowInstagramHandle] = useState(true);
  
  // Social copy state (separate from on-image text)
  const [socialCopyText, setSocialCopyText] = useState("");
  const [socialCopyId, setSocialCopyId] = useState<string | null>(null);
  
  // Color state
  const [headerColor, setHeaderColor] = useState("#101828");
  const [descriptionColor, setDescriptionColor] = useState("#101828");
  const [ctaTextColor, setCtaTextColor] = useState("#FFFFFF");
  const [ctaBgColor, setCtaBgColor] = useState<string | null>(null);

  const brandPreferredOnImageTextHex = useMemo(() => {
    const p = brandSettings?.preferred_on_image_text_colour?.trim();
    return p && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(p) ? p : null;
  }, [brandSettings?.preferred_on_image_text_colour]);

  const handleHeaderColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setHeaderColor(color);
  };
  const handleDescriptionColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setDescriptionColor(color);
  };
  const handleCtaTextColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    if (ctaBgColor) {
      setCtaTextColor(
        ensureContrastRatio(color, sanitizeColor(ctaBgColor, "#101828"), 4.5),
      );
    } else {
      setCtaTextColor(color);
    }
  };

  const handleCtaBgColorChange = (color: string | null) => {
    if (isDraft) void ensureDraftCreated();
    setCtaBgColor(color);
    if (color) {
      setCtaTextColor((prev) => ctaTextColorForBackground(color, prev));
    }
  };
  
  // Theme toggle state
  const [useBrandColors, setUseBrandColors] = useState(false);

  // Logo positioning state
  const [logoPosition, setLogoPosition] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('bottom-right');
  const [logoSize, setLogoSize] = useState<number>(1.3); // Scale factor: 0.5 to 2.0
  const [logoLayerId, setLogoLayerId] = useState<string | null>(null);
  const [layerOverrides, setLayerOverrides] = useState<LayerOverrides>({});

  // AI enhancement state
  const [showHeaderAI, setShowHeaderAI] = useState(false);
  const [showDescriptionAI, setShowDescriptionAI] = useState(false);
  const [showCtaAI, setShowCtaAI] = useState(false);
  const [showSocialCopyAI, setShowSocialCopyAI] = useState(false);
  const [headerAIPrompt, setHeaderAIPrompt] = useState('');
  const [descriptionAIPrompt, setDescriptionAIPrompt] = useState('');
  const [ctaAIPrompt, setCtaAIPrompt] = useState('');
  const [socialCopyAIPrompt, setSocialCopyAIPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState<'header' | 'description' | 'cta' | 'social_copy' | null>(null);
  
  // Template-aware AI generation state
  const [generatingText, setGeneratingText] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);

  // History for undo/redo (using refs to avoid React timing issues)
  const historyRef = useRef<EditorSnapshot[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const [historyVersion, setHistoryVersion] = useState(0); // Just for re-render
  const skipSnapshotRef = useRef(false);
  const aiHtmlIframeRef = useRef<HTMLIFrameElement>(null);
  const iframeReady = useRef(false);
  /** Per-creative logo scale (50–150%) for AI HTML iframe preview (in-session; visibility uses `showLogo`). */
  const [aiHtmlLogoPrefsByCreative, setAiHtmlLogoPrefsByCreative] = useState<
    Record<string, { scalePct: number }>
  >({});
  const [controlledV1BuilderPrefsByCreative, setControlledV1BuilderPrefsByCreative] = useState<
    Record<
      string,
      {
        mode: ControlledV1Mode;
        manualFamily: ControlledV1Family;
        manualTemplate: ControlledV1Template;
      }
    >
  >({});

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    captionText: string;
    showCta: boolean;
    showLogo: boolean;
    showInstagramHandle: boolean;
    showHeader: boolean;
    showDescription: boolean;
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
    backgroundImageUrl: string | null;
    imageAUrl: string | null;
    imageBUrl: string | null;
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

  const svgTextTemplate = useMemo(
    () => (creative?.layout_type ? getSVGTemplate(creative.layout_type) : null),
    [creative?.layout_type],
  );

  const svgFirstIndexByBind = useMemo(() => {
    if (!svgTextTemplate) return {} as Record<string, number>;
    const m: Record<string, number> = {};
    svgTextTemplate.editableText.forEach((t, i) => {
      if (!(t.bind in m)) m[t.bind] = i;
    });
    return m;
  }, [svgTextTemplate]);

  const layerTextColorsMap = useMemo(
    () => parseLayerStyleOverrides(creative?.layer_style_overrides).textColors ?? {},
    [creative?.layer_style_overrides],
  );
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

  const aiHtmlTextLayoutKey = useMemo(() => {
    if (!creativeId) return '';
    return `${showHeader}-${showDescription}-${showCta}-${showInstagramHandle}`;
  }, [creativeId, showHeader, showDescription, showCta, showInstagramHandle]);

  const aiHtmlLogoEditorKey = useMemo(() => {
    if (!creativeId) return '';
    const scalePct =
      aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT;
    return `${showLogo}-${scalePct}`;
  }, [creativeId, showLogo, aiHtmlLogoPrefsByCreative]);

  const aiHtmlPreviewSrcDoc = useMemo(() => {
    const raw = creative?.ai_html;
    if (!raw || typeof raw !== "string") return "";
    const heroUrl = backgroundImageUrl ?? creative?.background_image_url ?? null;
    const logoScalePct =
      creativeId != null && creativeId !== ""
        ? (aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT)
        : DEFAULT_AI_HTML_LOGO_SCALE_PCT;
    return buildAiHtmlSrcDoc({
      rawHtml: raw,
      heroUrl,
      showHeadline: showHeader,
      showSubheading: showDescription,
      showCta,
      showInstagram: showInstagramHandle,
      showLogo,
      logoScalePct,
      textColors: {
        headline: headerColor,
        subheading: descriptionColor,
        cta: ctaTextColor,
      },
    });
  }, [
    creative?.ai_html,
    creative?.background_image_url,
    backgroundImageUrl,
    creativeId,
    showHeader,
    showDescription,
    showCta,
    showInstagramHandle,
    aiHtmlLogoPrefsByCreative,
    showLogo,
    headerColor,
    descriptionColor,
    ctaTextColor,
  ]);

  // Reset iframeReady when ai_html, hero image, or injected editor CSS changes (iframe srcDoc will reload)
  useEffect(() => {
    if (creative?.ai_html) iframeReady.current = false;
  }, [
    creative?.ai_html,
    creative?.background_image_url,
    backgroundImageUrl,
    aiHtmlTextLayoutKey,
    aiHtmlLogoEditorKey,
  ]);

  // Live preview: direct DOM manipulation in iframe for text only (logo uses injected CSS in srcDoc)
  useEffect(() => {
    const iframe = aiHtmlIframeRef.current;
    if (!iframe?.contentDocument || !iframeReady.current) return;
    const doc = iframe.contentDocument;
    const headline = doc.querySelector('[data-field="headline"]');
    const subheading = doc.querySelector('[data-field="subheading"]');
    const cta = doc.querySelector('[data-field="cta"]');
    if (headline) headline.textContent = headerText;
    if (subheading) subheading.textContent = descriptionText;
    if (cta) cta.textContent = ctaText;
  }, [headerText, descriptionText, ctaText, creative?.ai_html, creativeId]);
  
  // Debug: log brand colors
  if (import.meta.env.DEV) {
    console.log('[CreativeEditor] Brand Colors:', {
      primary: brandSettings?.primary_colour,
      secondary: brandSettings?.secondary_colour,
      colors: brandSettings?.colors,
      colours: brandSettings?.colours,
      coloursArray,
      allBrandColors: uniqueBrandColors
    });
  }

  const uploadsPathPrefix = useMemo(() => {
    if (!user?.id) return null;
    // Storage policies require the first folder segment to equal auth.uid()
    // (see storage.objects INSERT policy for generated-content).
    return `${user.id}/user-uploads`;
  }, [user?.id]);

  const legacyUploadsPathPrefix = useMemo(() => {
    if (!user?.id) return null;
    // Backward-compat: older uploads used to be stored under this prefix.
    return `user-uploads/${user.id}`;
  }, [user?.id]);

  const loadUserUploads = async () => {
    if (!uploadsPathPrefix) return;
    setUploadsLoading(true);
    setUploadsError(null);
    try {
      const listPrefix = async (prefix: string) => {
        const { data, error } = await supabase.storage
          .from('generated-content')
          .list(prefix, {
            limit: 100,
            sortBy: { column: 'created_at', order: 'desc' },
          });

        if (error) throw error;

        const urls =
          data?.map((item) => {
            const { data: publicUrlData } = supabase.storage
              .from('generated-content')
              .getPublicUrl(`${prefix}/${item.name}`);
            return publicUrlData.publicUrl;
          }) ?? [];

        return urls.filter(Boolean);
      };

      const prefixesToTry: Array<{ prefix: string; required: boolean }> = [
        { prefix: uploadsPathPrefix, required: true },
        ...(legacyUploadsPathPrefix ? [{ prefix: legacyUploadsPathPrefix, required: false }] : []),
      ];

      const merged: string[] = [];
      for (const entry of prefixesToTry) {
        try {
          const urls = await listPrefix(entry.prefix);
          merged.push(...urls);
        } catch (e) {
          if (entry.required) throw e;
          if (import.meta.env.DEV) {
            console.warn('[CreativeEditor] Failed to list legacy uploads prefix:', entry.prefix, e);
          }
        }
      }

      // Dedupe while preserving insertion order (new prefix first).
      setUserUploads(Array.from(new Set(merged)));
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
      setPublicPrimary(draft.primary || def.uiOptions.shared.primary?.[0] || '#111111');

      setPublicImage(draft.image ?? null);
      setPublicImage1(draft.image_1 ?? null);
      setPublicImage2(draft.image_2 ?? null);

      // Seed text fields from draft (presets) immediately.
      const seeded = draft.fields || {};
      setHeaderText(seeded.headline || '');
      setDescriptionText(seeded.subheading || '');
      setCtaText(seeded.cta || '');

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
            selections: { headline: null, subheading: null, cta: null },
          });
          if (cancelled) return;
          setHeaderText(payload.fields.headline || '');
          setDescriptionText(payload.fields.subheading || '');
          setCtaText(payload.fields.cta || '');
          updateDraft(draft.id, { fields: payload.fields, prefillWithAI: false });
        } catch (e) {
          if (import.meta.env.DEV) {
            console.warn('[CreativeEditor] Draft AI prefill failed, using presets.', e);
          }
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
      setShowHeader((creative as any).show_header ?? true);
      setShowDescription((creative as any).show_description ?? true);
      setShowCta((creative as any).show_cta ?? true);

      const variants = (creative as any).background_variants as any;
      if (parsed.templateId === 'post_3_proof' && variants) {
        setPublicImage1(variants.image_1 ?? null);
        setPublicImage2(variants.image_2 ?? null);
      } else {
        setPublicImage((creative as any).background_image_url || null);
      }
      
      // Load saved image crop offsets (focal point positions)
      if (variants?.image_offsets) {
        setImageCropOffsets(variants.image_offsets);
      }
    })().catch((e) => console.error('[CreativeEditor] Failed to load public campaign for saved creative:', e));

    return () => {
      cancelled = true;
    };
  }, [isPublicCreative, (creative as any)?.layout_type, (creative as any)?.background_variants, (creative as any)?.background_image_url, (creative as any)?.cta_bg_color, (creative as any)?.header_text, (creative as any)?.description_text, (creative as any)?.cta_text, (campaign as any)?.industry]);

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
            if (import.meta.env.DEV) {
              console.warn(`[CreativeEditor] Could not load public campaign def for thumbnails: ${cid}`, e);
            }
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user?.id) return;
      try {
        const { data, error } = await supabase.rpc('get_user_integrations_safe');
        if (error) return;
        if (cancelled) return;
        const ig = (data ?? []).find((i) =>
          typeof i?.platform === 'string' && i.platform.toLowerCase().includes('instagram')
        );
        const raw = typeof ig?.platform_username === 'string' ? ig.platform_username.trim() : '';
        setInstagramHandle(raw ? raw.replace(/^@/, '') : null);
      } catch {
        // Non-critical
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Helper function to create a snapshot of current editor state
  const createSnapshot = (): EditorSnapshot => ({
    timestamp: Date.now(),
    headerText,
    descriptionText,
    ctaText,
    captionText: socialCopyText,
    publicImage,
    publicImage1,
    publicImage2,
    backgroundImageUrl,
    imageAUrl,
    imageBUrl,
    imageCropOffsets,
    publicPrimary,
    headerColor,
    descriptionColor,
    ctaTextColor,
    ctaBgColor,
    showHeader,
    showDescription,
    showCta,
    showLogo,
    showInstagramHandle,
  });

  // Helper function to restore a snapshot
  const restoreSnapshot = (snapshot: EditorSnapshot) => {
    setHeaderText(snapshot.headerText);
    setDescriptionText(snapshot.descriptionText);
    setCtaText(snapshot.ctaText);
    setSocialCopyText(snapshot.captionText);
    setSocialCopyId(null);
    setPublicImage(snapshot.publicImage);
    setPublicImage1(snapshot.publicImage1);
    setPublicImage2(snapshot.publicImage2);
    setImageAUrl(snapshot.imageAUrl ?? null);
    setImageBUrl(snapshot.imageBUrl ?? null);
    setBackgroundImageUrl(snapshot.backgroundImageUrl);
    setImageCropOffsets(snapshot.imageCropOffsets);
    setPublicPrimary(snapshot.publicPrimary);
    setHeaderColor(snapshot.headerColor);
    setDescriptionColor(snapshot.descriptionColor);
    setCtaTextColor(snapshot.ctaTextColor);
    setCtaBgColor(snapshot.ctaBgColor);
    setShowHeader(snapshot.showHeader);
    setShowDescription(snapshot.showDescription);
    setShowCta(snapshot.showCta);
    setShowLogo(snapshot.showLogo);
    setShowInstagramHandle(snapshot.showInstagramHandle);
  };

  // Simple function to add current state to history
  const addToHistory = () => {
    if (skipSnapshotRef.current) {
      if (import.meta.env.DEV) {
        console.log('[CreativeEditor] addToHistory skipped - skipSnapshotRef is true');
      }
      return;
    }
    
    const snapshot = createSnapshot();
    const history = historyRef.current;
    const idx = historyIndexRef.current;
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] addToHistory called', {
        currentIdx: idx,
        historyLength: history.length,
        snapshotImage: snapshot.publicImage || snapshot.publicImage1 || snapshot.backgroundImageUrl,
      });
    }
    
    // Check if actually changed from last snapshot
    if (idx >= 0 && idx < history.length) {
      const last = history[idx];
      const { timestamp: _a, ...restLast } = last;
      const { timestamp: _b, ...restNew } = snapshot;
      const lastStr = JSON.stringify(restLast);
      const newStr = JSON.stringify(restNew);
      if (lastStr === newStr) {
        if (import.meta.env.DEV) {
          console.log('[CreativeEditor] addToHistory skipped - no change detected');
        }
        return;
      }
      if (import.meta.env.DEV) {
        console.log('[CreativeEditor] Change detected, adding snapshot');
      }
    }
    
    // Trim any redo history and add new snapshot
    historyRef.current = [...history.slice(0, idx + 1), snapshot];
    historyIndexRef.current = historyRef.current.length - 1;
    setHistoryVersion(v => v + 1);
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Added to history', { newIndex: historyIndexRef.current, totalSnapshots: historyRef.current.length });
    }
  };

  const imageCropOffsetsStr = useMemo(() => JSON.stringify(imageCropOffsets), [imageCropOffsets]);

  const applyCreativeData = (
    data: Creative,
    campaignData: Campaign | null,
    allCreatives: Creative[],
    brandData: BrandSettings | null,
  ) => {
    let fallbackCaptionText = '';
    let fallbackCaptionId: string | null = null;
    if (campaignData) {
      setCampaign(campaignData);
      setCampaignCreatives(allCreatives || []);

      // Legacy campaign social_copy (campaign-level). Use only as fallback when a creative
      // does not have caption_text yet.
      const socialCopyArray = getSocialCopyFromCampaign(campaignData);
      const instagramCopy = socialCopyArray.find(
        (copy) => copy.platform === 'instagram' && copy.variant === 'short'
      );

      if (instagramCopy) {
        fallbackCaptionText = instagramCopy.text;
        fallbackCaptionId = instagramCopy.id;
      } else if (socialCopyArray.length > 0) {
        // Fallback to first entry if instagram not found
        fallbackCaptionText = socialCopyArray[0].text;
        fallbackCaptionId = socialCopyArray[0].id;
      }
    }

    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Loaded creative', data.id, 'layout_type:', data.layout_type);
    }
    const templateForLoaded = getTemplateById(data.layout_type);
    const svgTemplate = getSVGTemplate(data.layout_type);
    const detectedLogoLayerId = getLogoLayerId(templateForLoaded);
    setLogoLayerId(detectedLogoLayerId);
    setCreative(data);
    setBackgroundImageUrl(data.background_image_url || null);
    setImageAUrl((data as any).image_a_url || null);
    setImageBUrl((data as any).image_b_url || null);
    
    // Set local edit state
    setHeaderText(data.header_text || "");
    setDescriptionText(data.description_text || "");
    setCtaText(data.cta_text || "");
    setShowHeader(data.show_header ?? true);
    setShowDescription(data.show_description ?? true);
    setShowCta(data.show_cta ?? true);
    setShowLogo(data.show_logo ?? false);
    setShowInstagramHandle(data.show_instagram_handle ?? true);
    
    // Set color state — use template's default textColor as fallback (e.g. white for generic templates)
    const tmpl = getTemplateById(data.layout_type);
    const defaultHeaderColor = tmpl?.layers.find(l => l.role === 'headline')?.textColor || '#101828';
    const defaultDescColor = tmpl?.layers.find(l => l.role === 'subheadline')?.textColor || '#101828';
    const brandPrefRaw = brandData?.preferred_on_image_text_colour?.trim();
    const brandPrefHex =
      brandPrefRaw && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(brandPrefRaw) ? brandPrefRaw : null;
    const resolvedHeaderColor = data.header_color || brandPrefHex || defaultHeaderColor;
    const resolvedDescriptionColor = data.description_color || brandPrefHex || defaultDescColor;
    const ctaBgResolved = data.cta_bg_color;
    const resolvedCtaTextColor =
      ctaBgResolved
        ? data.cta_text_color
          ? ensureContrastRatio(
              data.cta_text_color,
              sanitizeColor(ctaBgResolved, '#101828'),
              4.5,
            )
          : ctaTextColorForBackground(ctaBgResolved, null)
        : data.cta_text_color || '#FFFFFF';
    setHeaderColor(resolvedHeaderColor);
    setDescriptionColor(resolvedDescriptionColor);
    setCtaTextColor(resolvedCtaTextColor);
    setCtaBgColor(data.cta_bg_color || null);

    // Per-creative caption (preferred). Fall back to campaign-level social_copy if missing.
    const creativeCaptionRaw = (data as any).caption_text;
    const creativeCaption =
      typeof creativeCaptionRaw === "string" ? creativeCaptionRaw.trim() : "";
    const resolvedCaptionText = creativeCaption || fallbackCaptionText || "";
    const resolvedCaptionId =
      creativeCaption ? null : (fallbackCaptionText ? fallbackCaptionId : null);
    setSocialCopyText(resolvedCaptionText);
    setSocialCopyId(resolvedCaptionId);
    
    // Set theme toggle based on whether brand colors are applied
    const usingBrand = !!data.cta_bg_color;
    setUseBrandColors(usingBrand);

    // Load layer overrides (empty for SVG templates)
    const loadedOverrides: LayerOverrides = {};
    setLayerOverrides(loadedOverrides);
    setLogoPosition('bottom-right');
    setLogoSize(1.3);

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
      captionText: resolvedCaptionText,
      showHeader: data.show_header ?? true,
      showDescription: data.show_description ?? true,
      showCta: data.show_cta,
      showLogo: data.show_logo,
      showInstagramHandle: data.show_instagram_handle ?? true,
      headerColor: resolvedHeaderColor,
      descriptionColor: resolvedDescriptionColor,
      ctaTextColor: resolvedCtaTextColor,
      airdropIgnoreColor: (data as any).airdrop_ignore_color || null,
      airdropAcceptColor: (data as any).airdrop_accept_color || null,
      ctaBgColor: data.cta_bg_color || null,
      backgroundImageUrl: data.background_image_url || null,
      imageAUrl: (data as any).image_a_url || null,
      imageBUrl: (data as any).image_b_url || null,
      backgroundVariants: (data as any).background_variants || null,
      useBrandColors: usingBrand,
      logoPosition: 'bottom-right',
      logoSize: 1.3,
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

    if (import.meta.env.DEV) {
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
    }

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
          aspect_ratio,
          ai_html,
          ai_image_url,
          background_image_url,
          background_source,
          background_variants,
          image_a_url,
          image_b_url,
          header_text,
          description_text,
          cta_text,
          cta_message,
          caption_text,
          content_text,
          intro_text,
          label_text,
          option_a_label,
          option_b_label,
          cta_line_1,
          cta_line_2,
          cta_line_3,
          layer_style_overrides,
          show_header,
          show_description,
          show_cta,
          show_logo,
          show_instagram_handle,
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
        if (import.meta.env.DEV) {
          console.warn('[CreativeEditor] Missing airdrop color columns, retrying legacy select:', error.message);
        }
        ({ data, error } = await supabase
          .from('creatives')
          .select(baseSelect)
          .eq('id', creativeId)
          .single());
      }

      if (error && typeof error.message === 'string' && isMissingCreativesInstagramColumnError(error.message)) {
        if (import.meta.env.DEV) {
          console.warn('[CreativeEditor] Missing show_instagram_handle column, retrying without it:', error.message);
        }
        const legacySelect = extendedSelect.replace(/\s*,\s*show_instagram_handle\s*/i, '').replace(
          /\s*show_instagram_handle\s*,/i,
          '',
        );
        ({ data, error } = await supabase
          .from('creatives')
          .select(legacySelect)
          .eq('id', creativeId)
          .single());
        if (data && data.show_instagram_handle === undefined) {
          (data as { show_instagram_handle?: boolean }).show_instagram_handle = true;
        }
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

      // Fetch brand assets (scraped website images) for the image picker
      let loadedBrandImages: string[] = [];
      try {
        const { data: brandAssetsData } = await supabase
          .from('brand_assets')
          .select('images, logo_url')
          .eq('workspace_id', currentWorkspace.id)
          .maybeSingle();

        if (brandAssetsData && Array.isArray(brandAssetsData.images)) {
          loadedBrandImages = brandAssetsData.images.filter((url: unknown) => typeof url === 'string' && (url as string).length > 0);
          setBrandDnaImages(loadedBrandImages);
        }
        setBrandAssetsLogoUrl(typeof brandAssetsData?.logo_url === 'string' ? brandAssetsData.logo_url : null);
      } catch {
        // Non-critical — brand DNA images just won't appear in the picker
      }

      applyCreativeData(data, finalCampaign, finalCreatives, brandData || null);

      // Auto-populate images for generic templates if the DB values are null.
      // This covers cases where the edge function didn't assign images at generation
      // time, or for campaigns generated before the image-assignment fix.
      // Filter out logo/icon/emoji/sprite URLs so they don't end up as full-bleed backgrounds.
      const nonPhotoPattern = /logo|favicon|icon|apple-touch|emoji|sprite|badge|avatar/i;
      const nonPhotoExt = /\.(svg|gif|ico)(\?|$)/i;
      const nonPhotoDomain = /slack-edge\.com|twemoji|cdnjs\.cloudflare\.com\/ajax\/libs/i;
      const brandLogoUrlValue = brandData?.logo_url || '';
      const photosOnly = loadedBrandImages.filter(url => {
        if (brandLogoUrlValue && url === brandLogoUrlValue) return false;
        if (nonPhotoPattern.test(url)) return false;
        if (nonPhotoExt.test(url)) return false;
        if (nonPhotoDomain.test(url)) return false;
        return true;
      });

      // Helper: check if a URL looks like a real photo (not an emoji/icon)
      const isRealPhoto = (url: string | null | undefined): boolean => {
        if (!url) return false;
        if (nonPhotoPattern.test(url)) return false;
        if (nonPhotoExt.test(url)) return false;
        if (nonPhotoDomain.test(url)) return false;
        if (brandLogoUrlValue && url === brandLogoUrlValue) return false;
        return true;
      };

      if (photosOnly.length > 0) {
        const lt = data.layout_type;
        if ((lt === 'generic_single_image' || lt === 'editorial_single_image' || lt === 'centered_single_image') && !isRealPhoto(data.background_image_url)) {
          setBackgroundImageUrl(photosOnly[0]);
        } else if ((lt === 'generic_side_by_side' || lt === 'generic_stacked') &&
                   (!isRealPhoto((data as any).image_a_url) || !isRealPhoto((data as any).image_b_url))) {
          if (!isRealPhoto((data as any).image_a_url)) setImageAUrl(photosOnly[0] || null);
          if (!isRealPhoto((data as any).image_b_url)) setImageBUrl(photosOnly[1] || photosOnly[0] || null);
        }
      }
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

  const handleSave = async (options?: { skipReload?: boolean; silent?: boolean; regenerateAiPreview?: boolean }) => {
    if (isDraft) return handleSaveDraft();
    if (!creative || !creativeId) return;

    try {
      setSaving(true);

      // Build background_variants with image URLs and offsets
      const existingVariants = (creative as any).background_variants || {};
      const updatedVariants = {
        ...existingVariants,
        // Save image URLs for public templates with before/after images
        ...(needsBeforeAfter ? {
          image_1: publicImage1 || existingVariants.image_1,
          image_2: publicImage2 || existingVariants.image_2,
        } : {}),
        // Also save single image if applicable for public templates
        ...(usePublicRenderer && !needsBeforeAfter && publicImage ? {
          image: publicImage,
        } : {}),
        // Save crop offsets
        image_offsets: Object.keys(imageCropOffsets).length > 0 ? imageCropOffsets : existingVariants.image_offsets,
      };

      const heroUrlForAiMerge = usePublicRenderer
        ? null
        : (backgroundImageUrl ?? creative?.background_image_url ?? null);
      const aiHtmlWithHero =
        !usePublicRenderer &&
        typeof creative?.ai_html === 'string' &&
        creative.ai_html.trim() !== ''
          ? applyHeroImageToAiHtml(creative.ai_html, heroUrlForAiMerge)
          : undefined;

      const ctaBgForSave = isPublicCreative ? publicPrimary : ctaBgColor;
      const ctaTextForSave =
        ctaBgForSave
          ? ensureContrastRatio(
              ctaTextColor,
              sanitizeColor(String(ctaBgForSave), '#101828'),
              4.5,
            )
          : ctaTextColor;

      // Save creative (on-image text only)
      const creativeUpdatePayload: Record<string, unknown> = {
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        caption_text: socialCopyText,
        cta_bg_color: isPublicCreative ? publicPrimary : ctaBgColor,
        background_image_url: usePublicRenderer
          ? (needsBeforeAfter ? (creative as any).background_image_url : (publicImage || (creative as any).background_image_url))
          : (backgroundImageUrl ?? (creative as any).background_image_url ?? null),
        image_a_url: imageAUrl ?? (creative as any).image_a_url ?? null,
        image_b_url: imageBUrl ?? (creative as any).image_b_url ?? null,
        background_variants: updatedVariants,
        show_header: showHeader,
        show_description: showDescription,
        show_cta: showCta,
        show_logo: showLogo,
        show_instagram_handle: showInstagramHandle,
        header_color: headerColor,
        description_color: descriptionColor,
        cta_text_color: ctaTextForSave,
        ...(aiHtmlWithHero !== undefined ? { ai_html: aiHtmlWithHero } : {}),
        updated_at: new Date().toISOString(),
      };

      let { error: creativeError } = await supabase
        .from('creatives')
        .update(creativeUpdatePayload as any)
        .eq('id', creativeId)
        .eq('campaign_id', campaign?.id);

      if (creativeError && isMissingCreativesInstagramColumnError(creativeError.message)) {
        if (import.meta.env.DEV) {
          console.warn('[CreativeEditor] Retrying save without show_instagram_handle:', creativeError.message);
        }
        const { show_instagram_handle: _omitIg, ...payloadWithoutIg } = creativeUpdatePayload;
        ({ error: creativeError } = await supabase
          .from('creatives')
          .update(payloadWithoutIg as any)
          .eq('id', creativeId)
          .eq('campaign_id', campaign?.id));
      }

      if (creativeError) throw creativeError;

      if (ctaTextForSave !== ctaTextColor) {
        setCtaTextColor(ctaTextForSave);
      }

      // Regenerate AI preview HTML after save (only on explicit save, not auto-save)
      const regenerateAiPreview = options?.regenerateAiPreview !== false;
      if (regenerateAiPreview && brandSettings && campaign) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            const idForIndexedCreative = creative?.id ?? creativeId;
            const postIndexForAi =
              idForIndexedCreative && campaignCreatives.length > 0
                ? campaignCreatives.findIndex((c) => c.id === idForIndexedCreative)
                : -1;
            const aiPostNumber = postIndexForAi >= 0 ? postIndexForAi + 1 : 1;
            const rowForLayout =
              (idForIndexedCreative
                ? campaignCreatives.find((c) => c.id === idForIndexedCreative)
                : null) ?? creative;
            const layoutTypeForAi =
              typeof rowForLayout?.layout_type === 'string'
                ? rowForLayout.layout_type.trim() || undefined
                : undefined;
            const baseUrl = import.meta.env.DEV ? '' : import.meta.env.VITE_SUPABASE_URL;
            const res = await fetch(`${baseUrl}/functions/v1/generate-creative-ai`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                brandProfile: {
                  name: brandSettings.business_name ?? brandSettings.brand_name,
                  primary_color: brandSettings.primary_colour ?? undefined,
                  secondary_color: brandSettings.secondary_colour ?? undefined,
                  accent_color: brandSettings.primary_colour ?? undefined,
                  font_preference: brandSettings.font_family ?? undefined,
                  brand_vibe:
                    brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
                  tone: brandSettings.tone ?? undefined,
                  logo_url: brandSettings.logo_url ?? undefined,
                  instagram_handle: brandSettings.instagram_handle ?? undefined,
                },
                campaignData: {
                  campaign_name: campaign.title,
                  campaign_type: campaign.campaign_type ?? undefined,
                  headline: headerText,
                  subheading: descriptionText,
                  cta_text: ctaText,
                },
                postNumber: aiPostNumber,
                workspaceId: currentWorkspace?.id,
                layout_type: layoutTypeForAi,
                creative_direction:
                  typeof campaign?.creative_direction === 'string'
                    ? campaign.creative_direction.trim() || undefined
                    : undefined,
                campaignPresetId: (campaign as { preset_id?: string | null })?.preset_id ?? undefined,
                offerDetails: (campaign as { offer_details?: string | null })?.offer_details ?? undefined,
                ...(activeBuilderPrefs.mode === "manual"
                  ? {
                      layout_family: activeBuilderPrefs.manualFamily,
                      layout_template: activeBuilderPrefs.manualTemplate,
                    }
                  : {}),
              }),
            });
            if (!res.ok) {
              let bodyText = '';
              let extractedMessage = `HTTP ${res.status} ${res.statusText}`;
              try {
                bodyText = await res.text();
                if (bodyText) {
                  const parsed = JSON.parse(bodyText) as { error?: string; message?: string };
                  extractedMessage =
                    typeof parsed.error === 'string'
                      ? parsed.error
                      : typeof parsed.message === 'string'
                        ? parsed.message
                        : bodyText.slice(0, 240);
                }
              } catch {
                // Keep fallback HTTP message.
              }
              console.warn('[CreativeEditor] generate-creative-ai non-2xx after save:', {
                status: res.status,
                statusText: res.statusText,
                extractedMessage,
                bodyPreview: bodyText.slice(0, 1200),
              });
              toast({
                title: "AI preview refresh failed",
                description: extractedMessage,
                variant: "destructive",
              });
              return;
            }

            const data = await res.json();
            if (data.success && typeof data.html === 'string') {
              const nextAiHtml = usePublicRenderer
                ? data.html
                : applyHeroImageToAiHtml(data.html, heroUrlForAiMerge);
              await supabase
                .from('creatives')
                .update({ ai_html: nextAiHtml })
                .eq('id', creativeId)
                .eq('campaign_id', campaign.id);
            }
          }
        } catch (err: unknown) {
          console.warn('[CreativeEditor] generate-creative-ai failed after save:', err);
        }
      }

      if (!options?.silent) {
        toast({
          title: "Saved",
          description: "Creative updated successfully",
        });
      }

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
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] handleBackgroundImageSelect called', { url, slot, activeImageSlot, usePublicRenderer, needsBeforeAfter });
    }
    if (isDraft) void ensureDraftCreated();
    
    // Handle JSON template multi-image slots (image_a, image_b, background)
    if (activeImageSlot === 'image_a') {
      setImageAUrl(url);
      setActiveImageSlot(null);
      setSidebarPanelVisible(false);
      setSidebarPanelPinned(false);
      return;
    }
    if (activeImageSlot === 'image_b') {
      setImageBUrl(url);
      setActiveImageSlot(null);
      setSidebarPanelVisible(false);
      setSidebarPanelPinned(false);
      return;
    }
    if (activeImageSlot === 'background') {
      setBackgroundImageUrl(url);
      setActiveImageSlot(null);
      // Positioning mode is only supported for SVG/public templates.
      // Layer/JSON templates don't support image repositioning, so don't enter positioning mode.
      setPositioningSlot(null);
      setSidebarPanelVisible(false);
      setSidebarPanelPinned(false);
      return;
    }

    // Use activeImageSlot if set, otherwise fall back to slot parameter
    let targetSlot: 'image' | 'image_1' | 'image_2' = 'image';
    
    if (activeImageSlot) {
      targetSlot = activeImageSlot;
    } else if (usePublicRenderer && needsBeforeAfter) {
      targetSlot = slot === 'after' ? 'image_2' : 'image_1';
    }
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Setting positioningSlot to:', targetSlot);
    }

    // Apply image immediately (useEffect will capture snapshot automatically)
    if (usePublicRenderer && needsBeforeAfter) {
      if (targetSlot === 'image_2') {
        setPublicImage2(url);
      } else {
        setPublicImage1(url);
      }
    } else if (usePublicRenderer) {
      setPublicImage(url);
    } else {
      setBackgroundImageUrl(url);
    }
    
    // Enter positioning mode for this slot (SVG/public templates only)
    if (usePublicRenderer) {
      setPositioningSlot(targetSlot);
    } else {
      setPositioningSlot(null);
    }
    setActiveImageSlot(null);
    
    // Close sidebar panel
    setSidebarPanelVisible(false);
    setSidebarPanelPinned(false);
  };

  // Handle position change from dragging on canvas
  const handleImagePositionChange = (slot: 'image' | 'image_1' | 'image_2', offset: CropOffset) => {
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] handleImagePositionChange called', { slot, offset });
    }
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
    setSidebarPanelPinned(true);
    setSidebarPanelVisible(true);
    setSidebarPanelCollapsed(false);
  };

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
      handleBackgroundImageSelect(imageUrl, needsBeforeAfter ? 'before' : 'main');

      // Also add this upload to Brand DNA (brand_assets.images) by copying into the brand-assets bucket.
      // Non-blocking: if this fails, the user upload still succeeds.
      if (currentWorkspace?.id) {
        try {
          const extRaw = file.name.split('.').pop() || 'jpg';
          const safeExt =
            extRaw.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
          const brandAssetsPath = `${currentWorkspace.id}/images/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

          const { error: brandAssetsUploadError } = await supabase.storage
            .from('brand-assets')
            .upload(brandAssetsPath, file);
          if (brandAssetsUploadError) throw brandAssetsUploadError;

          const { data: brandAssetsPublicUrlData } = supabase.storage
            .from('brand-assets')
            .getPublicUrl(brandAssetsPath);

          const brandAssetsUrl = brandAssetsPublicUrlData.publicUrl;
          if (brandAssetsUrl) {
            const { data: existingAssets, error: existingAssetsError } =
              await supabase
                .from('brand_assets')
                .select('images, image_tags')
                .eq('workspace_id', currentWorkspace.id)
                .maybeSingle();

            if (existingAssetsError) throw existingAssetsError;

            const existingImages = Array.isArray(existingAssets?.images)
              ? (existingAssets?.images as unknown[]).filter(
                  (u): u is string => typeof u === 'string' && u.length > 0,
                )
              : [];
            const existingTags = Array.isArray((existingAssets as { image_tags?: string[] })?.image_tags)
              ? ((existingAssets as { image_tags?: string[] }).image_tags as string[])
              : [];

            const nextImages = Array.from(
              new Set([brandAssetsUrl, ...existingImages]),
            ).slice(0, 100);

            // Classify the new image and prepend tag to keep parallel with images
            let newTag = 'lifestyle';
            try {
              const { data: classifyData } = await supabase.functions.invoke('classify-image-tag', {
                body: { imageUrl: brandAssetsUrl },
              });
              if (classifyData?.tag) newTag = classifyData.tag;
            } catch {
              // keep lifestyle
            }
            const baseTags = [newTag, ...existingTags];
            const nextTags = Array.from(
              { length: nextImages.length },
              (_, i) => baseTags[i] ?? 'lifestyle',
            );

            const { error: upsertError } = await supabase
              .from('brand_assets')
              .upsert(
                {
                  workspace_id: currentWorkspace.id,
                  images: nextImages,
                  image_tags: nextTags,
                } as any,
                { onConflict: 'workspace_id' },
              );
            if (upsertError) throw upsertError;

            // Update UI immediately.
            setBrandDnaImages((prev) =>
              Array.from(new Set([brandAssetsUrl, ...prev])),
            );
          }
        } catch (e) {
          toast({
            title: "Uploaded",
            description: "Saved to your uploads, but couldn't add to Brand DNA.",
          });
        }
      }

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
      handleCtaBgColorChange(brandSettings.primary_colour);
    } else {
      setCtaBgColor(null);
    }
  };

  const applyBrandPreferredTextColours = useCallback(() => {
    if (!brandPreferredOnImageTextHex) return;
    if (isDraft) void ensureDraftCreated();
    setHeaderColor(brandPreferredOnImageTextHex);
    setDescriptionColor(brandPreferredOnImageTextHex);
  }, [brandPreferredOnImageTextHex, isDraft]);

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
            fieldType: 'text',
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
          caption_text: initial.captionText,
          show_header: initial.showHeader,
          show_description: initial.showDescription,
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          show_instagram_handle: initial.showInstagramHandle,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
          background_image_url: initial.backgroundImageUrl,
          image_a_url: initial.imageAUrl,
          image_b_url: initial.imageBUrl,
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
        .eq('id', creativeId)
        .eq('campaign_id', campaign?.id);

      if (error && typeof error.message === 'string' &&
        (error.message.includes('airdrop_ignore_color') || error.message.includes('airdrop_accept_color'))) {
        if (import.meta.env.DEV) {
          console.warn('[CreativeEditor] Missing airdrop color columns during reset, retrying without them:', error.message);
        }
        delete resetPayload.airdrop_ignore_color;
        delete resetPayload.airdrop_accept_color;
        ({ error } = await supabase
          .from('creatives')
          .update(resetPayload as any)
          .eq('id', creativeId)
          .eq('campaign_id', campaign?.id));
      }

      if (error && isMissingCreativesInstagramColumnError(error.message)) {
        if (import.meta.env.DEV) {
          console.warn('[CreativeEditor] Retrying reset without show_instagram_handle:', error.message);
        }
        delete resetPayload.show_instagram_handle;
        ({ error } = await supabase
          .from('creatives')
          .update(resetPayload as any)
          .eq('id', creativeId)
          .eq('campaign_id', campaign?.id));
      }

      if (error) throw error;

      if (import.meta.env.DEV) {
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
      }

      // Immediately update creative state with reset values
      // This ensures the preview re-renders immediately with correct strip values
      if (creative) {
        const updatedCreative = {
          ...creative,
          header_text: initial.headerText,
          description_text: initial.descriptionText,
          cta_text: initial.ctaText,
          caption_text: initial.captionText,
          show_header: initial.showHeader,
          show_description: initial.showDescription,
          show_cta: initial.showCta,
          show_logo: initial.showLogo,
          show_instagram_handle: initial.showInstagramHandle,
          header_color: initial.headerColor,
          description_color: initial.descriptionColor,
          cta_text_color: initial.ctaTextColor,
          background_image_url: initial.backgroundImageUrl,
          image_a_url: initial.imageAUrl,
          image_b_url: initial.imageBUrl,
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
        if (import.meta.env.DEV) {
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
      }

      // Reset local state
      setHeaderText(initial.headerText);
      setDescriptionText(initial.descriptionText);
      setCtaText(initial.ctaText);
      setSocialCopyText(initial.captionText || "");
      setSocialCopyId(null);
      setShowHeader(initial.showHeader);
      setShowDescription(initial.showDescription);
      setShowCta(initial.showCta);
      setShowLogo(initial.showLogo);
      setShowInstagramHandle(initial.showInstagramHandle);
      setHeaderColor(initial.headerColor);
      setDescriptionColor(initial.descriptionColor);
      setCtaTextColor(initial.ctaTextColor);
      setCtaBgColor(initial.ctaBgColor);
      setBackgroundImageUrl(initial.backgroundImageUrl);
      setImageAUrl(initial.imageAUrl);
      setImageBUrl(initial.imageBUrl);
      if (usePublicRenderer && needsBeforeAfter) {
        const variants = initial.backgroundVariants as any;
        setPublicImage1(variants?.image_1 || null);
        setPublicImage2(variants?.image_2 || null);
        setPublicImage(null);
      } else if (usePublicRenderer) {
        setPublicImage(initial.backgroundImageUrl);
        setPublicImage1(null);
        setPublicImage2(null);
      } else {
        setPublicImage(null);
        setPublicImage1(null);
        setPublicImage2(null);
      }
      setImageCropOffsets({});
      setUseBrandColors(initial.useBrandColors);
      setLogoPosition('bottom-right');
      setLogoSize(1.0);
      setLayerOverrides({});
      
      // Clear history stack
      historyRef.current = [];
      historyIndexRef.current = -1;
      setHistoryVersion(v => v + 1);
      
      // Reload from database to ensure sync
      if (import.meta.env.DEV) {
        console.log('[CreativeEditor] Reset: Reloading creative from database...');
      }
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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not export creative";
      toast({
        title: "Export failed",
        description: message,
        variant: "destructive",
      });
    }
  };

  const handleExportAiPng = async () => {
    if (!creativeId || !creative?.ai_html) return;
    try {
      setExportingAiPng(true);
      const data = await callEdgeFunction<ExportCreativeAiPngResponse>('export-creative-ai-png', {
        creativeId,
      });

      if (!data.success || typeof data.imageUrl !== 'string') {
        throw new Error('Invalid export response from server');
      }

      setCreative((prev) => (prev ? { ...prev, ai_image_url: data.imageUrl } : null));

      const downloadBlob = (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `creative-${creativeId.slice(0, 8)}.png`;
        a.click();
        URL.revokeObjectURL(url);
      };

      if (typeof data.imagePngBase64 === 'string' && data.imagePngBase64.length > 0) {
        const binary = atob(data.imagePngBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        downloadBlob(new Blob([bytes], { type: 'image/png' }));
        toast({ title: "Exported", description: "PNG downloaded successfully" });
        return;
      }

      try {
        const imgRes = await fetch(data.imageUrl);
        if (!imgRes.ok) {
          throw new Error(`Download failed: ${imgRes.status}`);
        }
        const blob = await imgRes.blob();
        downloadBlob(blob);
        toast({ title: "Exported", description: "PNG downloaded successfully" });
      } catch {
        window.open(data.imageUrl, '_blank', 'noopener,noreferrer');
        toast({
          title: 'Exported',
          description:
            'Image opened in a new tab. Right-click the image and choose “Save image as…” if it did not download automatically.',
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not export PNG";
      toast({ title: "Export failed", description: message, variant: "destructive" });
    } finally {
      setExportingAiPng(false);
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

  const persistCreativeTextBind = async (bind: string, value: string) => {
    if (!creative || !creativeId || !campaign?.id) return;
    if (!CREATIVE_STRING_TEXT_BINDS.has(bind)) {
      if (import.meta.env.DEV) {
        console.warn('[CreativeEditor] Refused to persist unknown text bind:', bind);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('creatives')
        .update({
          [bind]: value,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId)
        .eq('campaign_id', campaign.id);

      if (error) throw error;

      setCreative({
        ...creative,
        [bind]: value,
      } as Creative);

      if (bind === 'header_text') setHeaderText(value);
      else if (bind === 'description_text') setDescriptionText(value);
      else if (bind === 'cta_text') setCtaText(value);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save text';
      toast({
        title: 'Error saving text',
        description: message,
        variant: 'destructive',
      });
    }
  };

  const persistLayerStyleTextColorForElement = async (elementId: string, color: string) => {
    if (!creative || !creativeId || !campaign?.id) return;
    const safe = sanitizeColor(color, '#000000');
    const merged = mergeLayerStyleTextColor(creative.layer_style_overrides, elementId, safe);
    try {
      const { error } = await supabase
        .from('creatives')
        .update({
          layer_style_overrides: merged,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId)
        .eq('campaign_id', campaign.id);

      if (error) throw error;

      setCreative({
        ...creative,
        layer_style_overrides: merged as Creative['layer_style_overrides'],
      } as Creative);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save color';
      toast({
        title: 'Error saving color',
        description: message,
        variant: 'destructive',
      });
    }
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

    // Body text has been removed from the editor UI and should not be edited from the canvas.
    if (fieldName === 'content_text') return;
    
    // Get previous value
    const previousValue = (creative as any)[fieldName] || '';
    
    // Special handling for header_text and description_text (update local state)
    if (fieldName === 'header_text') {
      setHeaderText(newValue);
    } else if (fieldName === 'description_text') {
      setDescriptionText(newValue);
    } else if (fieldName === 'cta_text') {
      setCtaText(newValue);
    }
    
    try {
      // Update database
      const { error } = await supabase
        .from('creatives')
        .update({
          [fieldName]: newValue,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId)
        .eq('campaign_id', campaign?.id);

      if (error) throw error;

      // Immediately update creative state so preview updates right away
      setCreative({
        ...creative,
        [fieldName]: newValue,
      } as Creative);
      
      if (import.meta.env.DEV) {
        console.log(`[CreativeEditor] Updated ${fieldName} (${textId}) to:`, newValue);
      }
      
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
                  : bindField === 'cta_text' || bindField === 'cta_message'
                    ? 'cta_text_color'
                    : null;
            })();

    if (!dbField) {
      const safe = sanitizeColor(color, '#000000');
      const merged = mergeLayerStyleTextColor(creative.layer_style_overrides, textId, safe);
      try {
        const { error } = await supabase
          .from('creatives')
          .update({
            layer_style_overrides: merged,
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', creativeId)
          .eq('campaign_id', campaign?.id);

        if (error) throw error;

        setCreative({
          ...creative,
          layer_style_overrides: merged as Creative['layer_style_overrides'],
        } as Creative);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to save color';
        toast({
          title: 'Error saving color',
          description: message,
          variant: 'destructive',
        });
      }
      return;
    }

    const ctaBgForInline =
      dbField === 'cta_text_color' ? (creative.cta_bg_color ?? ctaBgColor) : null;
    const colorToPersist =
      dbField === 'cta_text_color' && ctaBgForInline
        ? ensureContrastRatio(
            color,
            sanitizeColor(String(ctaBgForInline), '#101828'),
            4.5,
          )
        : color;

    // Update local state immediately for snappy preview updates
    if (dbField === 'header_color') setHeaderColor(colorToPersist);
    if (dbField === 'description_color') setDescriptionColor(colorToPersist);
    if (dbField === 'cta_text_color') setCtaTextColor(colorToPersist);
    // For airdrop_ignore_color / airdrop_accept_color we rely on creative state update below.

    try {
      const { error } = await supabase
        .from('creatives')
        .update({
          [dbField]: colorToPersist,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', creativeId)
        .eq('campaign_id', campaign?.id);

      if (error) throw error;

      setCreative({
        ...creative,
        [dbField]: colorToPersist,
      } as Creative);

      if (import.meta.env.DEV) {
        console.log(`[CreativeEditor] Updated ${dbField} via inline editor (${textId}) to:`, colorToPersist);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save text color';
      console.error('Error saving text color:', error);
      toast({
        title: "Error saving color",
        description: message,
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
      const resolvedCreativeId = creative?.id ?? creativeId;

      const normalized = (currentValue || '').trim();
      const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
      const constraints = normalized
        ? { exactWords: countWords(normalized), maxChars: normalized.length }
        : undefined;

      const fieldType =
        bindField === 'header_text'
          ? 'header'
          : bindField === 'description_text'
            ? 'description'
            : bindField === 'cta_text'
              ? 'cta'
              : 'text';

      const creativeContextPayload =
        resolvedCreativeId && fieldType !== 'text'
          ? {
              layoutType: creative?.layout_type,
              role: undefined as string | undefined,
              headerText: headerText || '',
              descriptionText: descriptionText || '',
              ctaText: ctaText || '',
              campaignTitle: campaign?.title,
              campaignDescription: campaign?.description,
              campaignCreativeDirection: campaign?.creative_direction,
              industry: campaign?.industry,
              instagramHandle: brandSettings?.instagram_handle ?? instagramHandle,
            }
          : undefined;

      const result = await enhanceText({
        workspaceId: currentWorkspace.id,
        creativeId: resolvedCreativeId && fieldType !== 'text' ? resolvedCreativeId : undefined,
        currentText: normalized,
        fieldType,
        constraints: fieldType === 'header' ? constraints : undefined,
        creativeContext: creativeContextPayload,
      });

      return result.text || normalized;
    } catch (error: unknown) {
      console.error('Inline AI rewrite error:', error);
      const msg = error instanceof Error ? error.message : 'Please try again';
      toast({
        title: "AI rewrite failed",
        description: msg,
        variant: "destructive",
      });
      return currentValue;
    }
  };

  const isCurrentlyTyping = () => {
    const el = document.activeElement;
    if (!el) return false;
    if (!(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
  };

  const handleUndo = () => {
    if (isCurrentlyTyping()) return;
    const idx = historyIndexRef.current;
    const history = historyRef.current;
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] handleUndo called', {
        currentIndex: idx,
        historyLength: history.length,
        canUndo: idx > 0,
      });
    }

    if (idx <= 0) {
      if (import.meta.env.DEV) {
        console.log('[CreativeEditor] Cannot undo - at beginning of history');
      }
      toast({
        title: "Nothing to undo",
        description: "No recent changes to undo",
      });
      return;
    }
    
    const previousSnapshot = history[idx - 1];
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Restoring to snapshot', {
        targetIndex: idx - 1,
        image: previousSnapshot.publicImage || previousSnapshot.publicImage1 || previousSnapshot.backgroundImageUrl,
        headerText: previousSnapshot.headerText?.substring(0, 20),
      });
    }
    
    skipSnapshotRef.current = true;
    historyIndexRef.current = idx - 1;
    restoreSnapshot(previousSnapshot);
    setHistoryVersion(v => v + 1);
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Undone to index:', idx - 1);
    }
    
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
    if (isCurrentlyTyping()) return;
    const idx = historyIndexRef.current;
    const history = historyRef.current;
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] handleRedo called', { idx, historyLength: history.length });
    }
    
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
    
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Redone to index:', idx + 1);
    }
    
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
    const getDeepActiveElement = (): Element | null => {
      let el: Element | null = document.activeElement;
      // Walk into shadow roots when focus is inside a web component.
      // eslint-disable-next-line no-constant-condition
      while (true) {
        if (!el) return null;
        if (!(el instanceof HTMLElement)) return el;
        const next = el.shadowRoot?.activeElement as Element | null | undefined;
        if (!next || next === el) return el;
        el = next;
      }
    };

    const isTextEditingContext = (node: unknown): boolean => {
      if (!(node instanceof Element)) return false;

      // Direct targets
      if (node instanceof HTMLInputElement) return true;
      if (node instanceof HTMLTextAreaElement) return true;
      if (node instanceof HTMLElement && node.isContentEditable) return true;

      // Ancestors / ARIA textbox patterns (covers some editors & portals)
      const closest = node.closest?.('input, textarea, [contenteditable], [role="textbox"]') ?? null;
      if (!closest) return false;
      if (closest instanceof HTMLInputElement) return true;
      if (closest instanceof HTMLTextAreaElement) return true;
      if (closest instanceof HTMLElement) {
        if (closest.isContentEditable) return true;
        if (closest.getAttribute('role') === 'textbox') return true;
        // Treat contenteditable="" / contenteditable="true" as editing; ignore explicit false.
        const ce = closest.getAttribute('contenteditable');
        if (ce !== null && ce !== 'false') return true;
      }
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only intercept undo/redo shortcuts.
      if (!(e.metaKey || e.ctrlKey)) return;

      const key = e.key.toLowerCase();
      if (key !== 'z') return;

      // Don't hijack native text undo/redo while typing in form fields or contenteditable.
      // Use multiple signals to avoid focus edge-cases (portals/shadow DOM/retargeting).
      const path = typeof (e as any).composedPath === 'function' ? (e as any).composedPath() as unknown[] : [];
      if (
        isTextEditingContext(e.target) ||
        isTextEditingContext(getDeepActiveElement()) ||
        path.some(isTextEditingContext)
      ) {
        return;
      }

      // Cmd+Z (Mac) or Ctrl+Z (Windows/Linux) for Undo
      if (!e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Cmd+Shift+Z (Mac) or Ctrl+Shift+Z (Windows/Linux) for Redo
      else {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Capture initial snapshot when creative first loads
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('[CreativeEditor] Initial snapshot effect check', { loading, hasCreative: !!creative, creativeId, historyLength: historyRef.current.length });
    }
    if (!loading && creative && creativeId && historyRef.current.length === 0) {
      const initialSnapshot = createSnapshot();
      historyRef.current = [initialSnapshot];
      historyIndexRef.current = 0;
      setHistoryVersion(v => v + 1);
      if (import.meta.env.DEV) {
        console.log('[CreativeEditor] Captured INITIAL snapshot', {
          image: initialSnapshot.publicImage || initialSnapshot.publicImage1 || initialSnapshot.backgroundImageUrl,
          headerText: initialSnapshot.headerText?.substring(0, 20),
        });
      }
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
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    
    const newAutoSaveTimer = setTimeout(() => {
      if (!skipSnapshotRef.current) {
        if (import.meta.env.DEV) {
          console.log('[CreativeEditor] Auto-saving...');
        }
        handleSave({ skipReload: true, silent: true, regenerateAiPreview: false }).then(() => {
          if (import.meta.env.DEV) {
            console.log('[CreativeEditor] Auto-save complete');
          }
        }).catch((err) => {
          console.error('[CreativeEditor] Auto-save failed:', err);
        });
      }
    }, 2000);
    
    autoSaveTimerRef.current = newAutoSaveTimer;

    return () => {
      clearTimeout(snapshotTimer);
      if (newAutoSaveTimer) clearTimeout(newAutoSaveTimer);
    };
  }, [
    headerText,
    descriptionText,
    ctaText,
    socialCopyText,
    publicImage,
    publicImage1,
    publicImage2,
    backgroundImageUrl,
    imageAUrl,
    imageBUrl,
    imageCropOffsetsStr,
    publicPrimary,
    headerColor,
    descriptionColor,
    ctaTextColor,
    ctaBgColor,
    showHeader,
    showDescription,
    showCta,
    showLogo,
    showInstagramHandle,
  ]);

  const handleEnhanceText = async (fieldType: 'header' | 'social_copy' | 'description' | 'cta') => {
    if (!currentWorkspace?.id) {
      toast({
        title: "Error",
        description: "No workspace found",
        variant: "destructive",
      });
      return;
    }

    const resolvedCreativeIdEarly = creative?.id ?? creativeId ?? undefined;
    if (fieldType === 'social_copy' && !resolvedCreativeIdEarly) {
      toast({
        title: "Error",
        description: "Save the creative before generating a caption.",
        variant: "destructive",
      });
      return;
    }

    setAiLoading(fieldType);

    try {
      const resolvedCreativeId = resolvedCreativeIdEarly;
      const usesCreativePath =
        Boolean(resolvedCreativeId) &&
        (fieldType === 'social_copy' ||
          fieldType === 'header' ||
          fieldType === 'description' ||
          fieldType === 'cta');

      const currentText =
        fieldType === 'header'
          ? headerText
          : fieldType === 'social_copy'
            ? socialCopyText
            : fieldType === 'description'
              ? descriptionText
              : ctaText;

      const customPrompt =
        fieldType === 'header'
          ? headerAIPrompt
          : fieldType === 'social_copy'
            ? socialCopyAIPrompt
            : fieldType === 'description'
              ? descriptionAIPrompt
              : ctaAIPrompt;

      const templateOccasion = template?.occasion;
      const normalizedCurrentText = (currentText || '').trim();
      const countWords = (text: string) =>
        text
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;

      const creativeContextPayload = {
        layoutType: creative?.layout_type,
        role: undefined as string | undefined,
        headerText: headerText || '',
        descriptionText: descriptionText || '',
        ctaText: ctaText || '',
        campaignTitle: campaign?.title,
        campaignDescription: campaign?.description,
        campaignCreativeDirection: campaign?.creative_direction,
        industry: campaign?.industry,
        instagramHandle: brandSettings?.instagram_handle ?? instagramHandle,
      };

      const result = await enhanceText({
        workspaceId: currentWorkspace.id,
        creativeId: usesCreativePath ? resolvedCreativeId : undefined,
        currentText: normalizedCurrentText,
        fieldType,
        customPrompt: customPrompt || undefined,
        templateContext: templateOccasion,
        creativeContext: usesCreativePath ? creativeContextPayload : undefined,
        constraints:
          fieldType === 'header' && normalizedCurrentText && usesCreativePath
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
        } else if (fieldType === 'description') {
          setDescriptionText(result.text);
          setShowDescriptionAI(false);
          setDescriptionAIPrompt('');
        } else if (fieldType === 'cta') {
          setCtaText(result.text);
          setShowCtaAI(false);
          setCtaAIPrompt('');
        } else {
          setSocialCopyText(result.text);
          setShowSocialCopyAI(false);
          setSocialCopyAIPrompt('');
        }

        const updatedCreative = (result as { creative?: Creative }).creative;
        if (updatedCreative) {
          setCreative(updatedCreative);
        }

        toast({
          title: "✨ Text enhanced!",
          description: "Your text has been rewritten in your brand voice.",
        });
      }
    } catch (error: unknown) {
      console.error('AI enhancement error:', error);
      const message = error instanceof Error ? error.message : "Failed to enhance text";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setAiLoading(null);
    }
  };

  const resolvedBrandLogoUrl =
    brandSettings?.logo_url ||
    brandAssetsLogoUrl ||
    (creative as any)?.brand_logo_url ||
    (currentWorkspace as any)?.logo_url ||
    undefined;

  const fallbackInstagramHandle = useMemo(() => {
    const base =
      instagramHandle ||
      brandSettings?.brand_name ||
      currentWorkspace?.name ||
      'brand';
    const clean = String(base)
      .trim()
      .replace(/^@/, '')
      .replace(/[^a-zA-Z0-9._]/g, '')
      .toLowerCase();
    return `@${clean || 'brand'}`;
  }, [instagramHandle, brandSettings?.brand_name, currentWorkspace?.name]);

  const loadAvailableLogos = async () => {
    if (!currentWorkspace?.id) return;
    setLogosLoading(true);
    try {
      const bucket = supabase.storage.from('brand-assets');
      const workspaceId = currentWorkspace.id;

      const urls: string[] = [];

      // 1) logos folder (multiple logos)
      try {
        const { data, error } = await bucket.list(`${workspaceId}/logos`, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' },
        });
        if (!error) {
          for (const item of data ?? []) {
            if (!item?.name) continue;
            const lower = item.name.toLowerCase();
            if (!/\.(png|jpg|jpeg|webp|svg)$/.test(lower)) continue;
            const path = `${workspaceId}/logos/${item.name}`;
            const { data: publicUrlData } = bucket.getPublicUrl(path);
            if (publicUrlData.publicUrl) urls.push(publicUrlData.publicUrl);
          }
        }
      } catch {
        // ignore
      }

      // 2) legacy single logo at workspace root: <workspaceId>/logo.*
      try {
        const { data, error } = await bucket.list(`${workspaceId}`, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' },
        });
        if (!error) {
          for (const item of data ?? []) {
            if (!item?.name) continue;
            const lower = item.name.toLowerCase();
            if (!lower.startsWith('logo.')) continue;
            if (!/\.(png|jpg|jpeg|webp|svg)$/.test(lower)) continue;
            const path = `${workspaceId}/${item.name}`;
            const { data: publicUrlData } = bucket.getPublicUrl(path);
            if (publicUrlData.publicUrl) urls.push(publicUrlData.publicUrl);
          }
        }
      } catch {
        // ignore
      }

      // 3) Current DB logo URLs (ensure included)
      const candidates = [
        brandSettings?.logo_url,
        brandAssetsLogoUrl,
        (creative as any)?.brand_logo_url,
      ].filter((v): v is string => typeof v === 'string' && v.length > 0);
      urls.push(...candidates);

      setAvailableLogoUrls(Array.from(new Set(urls)));
    } finally {
      setLogosLoading(false);
    }
  };

  const persistLogoUrl = async (url: string) => {
    if (!currentWorkspace?.id) return;
    const wsId = currentWorkspace.id;
    const brandName = brandSettings?.brand_name || currentWorkspace?.name || 'Brand';

    // Update brand_settings (used throughout editor)
    await supabase
      .from('brand_settings')
      .upsert(
        {
          workspace_id: wsId,
          brand_name: brandName,
          logo_url: url,
        } as any,
        { onConflict: 'workspace_id' },
      );

    // Keep brand_assets.logo_url aligned for Brand DNA flows
    await supabase
      .from('brand_assets')
      .upsert(
        {
          workspace_id: wsId,
          logo_url: url,
        } as any,
        { onConflict: 'workspace_id' },
      );

    setBrandAssetsLogoUrl(url);
    setBrandSettings((prev) => (prev ? ({ ...prev, logo_url: url } as BrandSettings) : prev));
  };

  const handleLogoUpload = async (file: File) => {
    if (!currentWorkspace?.id) return;
    setLogoUploading(true);
    try {
      const fileExt = file.name.split('.').pop() || 'png';
      const safeExt = fileExt.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
      const path = `${currentWorkspace.id}/logos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

      const { error: uploadError } = await supabase.storage
        .from('brand-assets')
        .upload(path, file);
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('brand-assets')
        .getPublicUrl(path);
      const publicUrl = publicUrlData.publicUrl;
      if (!publicUrl) throw new Error('Failed to get public logo URL');

      await persistLogoUrl(publicUrl);
      setAvailableLogoUrls((prev) => Array.from(new Set([publicUrl, ...prev])));
      setLogoPickerOpen(false);
    } finally {
      setLogoUploading(false);
    }
  };
  const usePublicRenderer = isDraft || isPublicCreative;
  const campaignPresetId = (campaign as { preset_id?: string | null } | null)?.preset_id ?? null;
  const builderVibeInput = useMemo(() => {
    const items: string[] = [];
    const rawVibe = brandSettings?.brand_vibe;
    if (typeof rawVibe === "string" && rawVibe.trim()) items.push(rawVibe.trim());
    if (Array.isArray(brandSettings?.keywords)) {
      const keywordItems = brandSettings.keywords
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
        .map((value) => value.trim());
      items.push(...keywordItems);
    }
    return items;
  }, [brandSettings?.brand_vibe, brandSettings?.keywords]);

  const controlledV1AutoSelection = useMemo(
    () => computeAutoSelection({ vibeInput: builderVibeInput, campaignPresetId }),
    [builderVibeInput, campaignPresetId],
  );

  const activeBuilderPrefs = useMemo(() => {
    if (!creativeId) {
      return {
        mode: "auto" as ControlledV1Mode,
        manualFamily: controlledV1AutoSelection.family,
        manualTemplate: controlledV1AutoSelection.template,
      };
    }
    return (
      controlledV1BuilderPrefsByCreative[creativeId] ?? {
        mode: "auto" as ControlledV1Mode,
        manualFamily: controlledV1AutoSelection.family,
        manualTemplate: controlledV1AutoSelection.template,
      }
    );
  }, [creativeId, controlledV1BuilderPrefsByCreative, controlledV1AutoSelection]);

  const setBuilderPrefsForCurrentCreative = (updater: (current: {
    mode: ControlledV1Mode;
    manualFamily: ControlledV1Family;
    manualTemplate: ControlledV1Template;
  }) => {
    mode: ControlledV1Mode;
    manualFamily: ControlledV1Family;
    manualTemplate: ControlledV1Template;
  }) => {
    if (!creativeId) return;
    setControlledV1BuilderPrefsByCreative((prev) => {
      const current = prev[creativeId] ?? {
        mode: "auto" as ControlledV1Mode,
        manualFamily: controlledV1AutoSelection.family,
        manualTemplate: controlledV1AutoSelection.template,
      };
      return {
        ...prev,
        [creativeId]: updater(current),
      };
    });
  };

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const raw = creative?.ai_html;
    const aiHtmlFirst100 = typeof raw === 'string' ? raw.slice(0, 100) : raw;
    const showAiHtmlPanel = !isDraft && !!creative?.ai_html && !usePublicRenderer && !!creativeId;
    console.log('[CreativeEditor] AI creative (HTML) panel gate', {
      aiHtmlFirst100,
      showAiHtmlPanel,
      gate: {
        notDraft: !isDraft,
        hasAiHtml: !!creative?.ai_html,
        notPublicRenderer: !usePublicRenderer,
        hasCreativeId: !!creativeId,
      },
    });
  }, [creative?.ai_html, creative, isDraft, usePublicRenderer, creativeId]);
  
  // Safety: positioning mode is only implemented for public/SVG templates.
  // If the user navigates to a layer/JSON template, make sure we exit positioning mode.
  useEffect(() => {
    if (!usePublicRenderer) {
      setPositioningSlot(null);
    }
  }, [usePublicRenderer]);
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
  const needsBeforeAfter = useMemo(() => publicTemplateId === 'post_3_proof', [publicTemplateId]);
  const canvasHeight = usePublicRenderer && publicTemplate?.format === 'story' ? 1920 : 1350;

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

  // Detect multi-image template slots based on current template's layer bindings
  // (must be before any early returns so hook count is stable)
  const templateImageSlots = useMemo(() => {
    const tmpl = creative ? getTemplateById((creative as any).layout_type) : null;
    if (!tmpl) return { hasBackground: true, hasImageA: false, hasImageB: false, templateId: '' };
    const hasImageA = tmpl.layers.some(l => l.bind === 'creative.image_a_url');
    const hasImageB = tmpl.layers.some(l => l.bind === 'creative.image_b_url');
    const hasBackground = tmpl.layers.some(l => l.bind === 'creative.background_image_url');
    return { hasBackground, hasImageA, hasImageB, templateId: tmpl.id };
  }, [creative]);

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
        cta_message: showCta ? String((creative as { cta_message?: string | null }).cta_message ?? '') : '',
        // Body text is intentionally not rendered/edited in the Creative Editor.
        content_text: '',
        show_header: showHeader,
        show_description: showDescription,
        show_cta: showCta,
        show_logo: showLogo,
        show_instagram_handle: showInstagramHandle,
        header_color: headerColor,
        description_color: descriptionColor,
        cta_text_color: ctaTextColor,
        cta_bg_color: ctaBgColor,
        background_image_url: backgroundImageUrl ?? (creative as any).background_image_url,
        image_a_url: imageAUrl ?? (creative as any).image_a_url ?? null,
        image_b_url: imageBUrl ?? (creative as any).image_b_url ?? null,
        background_variants: (creative as any).background_variants,
      } as Creative)
    : null;

  const activeIndex = campaignCreatives.findIndex((c) => c.id === creative?.id);
  const totalCreatives = campaignCreatives.length || (creative ? 1 : 0);

  // Helper to render public creative thumbnails
  const renderPublicThumbnail = (c: Creative) => {
    const lt = (c as any).layout_type as string | undefined;
    if (typeof lt !== 'string' || !lt.startsWith('public:')) return null;
    const parsed = parsePublicLayoutType(lt);
    if (!parsed) return null;
    const def = publicCampaignsCache[parsed.publicCampaignId];
    if (!def) return null;
    const tpl = def.templates.find((t) => t.id === parsed.templateId);
    if (!tpl) return null;

    const variants = (c as any).background_variants as any;
    const isProof = parsed.templateId === 'post_3_proof';
    const isStory = tpl.format === 'story';

    return (
      <div style={{ width: 1080, height: isStory ? 1920 : 1350 }}>
        <PublicCampaignRenderer
          campaignId={parsed.publicCampaignId}
          templateId={parsed.templateId as any}
          templateFile={tpl.file}
          primary={(c as any).cta_bg_color || def.uiOptions.shared.primary?.[0] || '#111111'}
          fields={{
            headline: (c as any).header_text || '',
            subheading: (c as any).description_text || '',
            cta: (c as any).cta_text || '',
          }}
          image={isProof ? undefined : (c as any).background_image_url || undefined}
          image_1={isProof && variants ? variants.image_1 : undefined}
          image_2={isProof && variants ? variants.image_2 : undefined}
        />
      </div>
    );
  };

  const footerItems =
    campaignCreatives.length > 0
      ? campaignCreatives.map((c, idx) => {
          const aiRaw = c.ai_html;
          const aiHtmlThumb =
            typeof aiRaw === "string" && aiRaw.trim() !== "" ? (
              (() => {
                const isActiveRow = c.id === creative?.id;
                const logoScalePct =
                  isActiveRow && creativeId != null && creativeId !== ""
                    ? (aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ??
                        DEFAULT_AI_HTML_LOGO_SCALE_PCT)
                    : (aiHtmlLogoPrefsByCreative[c.id]?.scalePct ??
                        DEFAULT_AI_HTML_LOGO_SCALE_PCT);
                const srcDoc = buildAiHtmlSrcDoc({
                  rawHtml: aiRaw,
                  heroUrl: isActiveRow
                    ? (backgroundImageUrl ?? c.background_image_url ?? null)
                    : (c.background_image_url ?? null),
                  showHeadline: isActiveRow ? showHeader : (c.show_header ?? true),
                  showSubheading: isActiveRow ? showDescription : (c.show_description ?? true),
                  showCta: isActiveRow ? showCta : (c.show_cta ?? true),
                  showInstagram: isActiveRow
                    ? showInstagramHandle
                    : (c.show_instagram_handle ?? true),
                  showLogo: isActiveRow ? showLogo : (c.show_logo ?? true),
                  logoScalePct,
                  textColors: {
                    headline: isActiveRow ? headerColor : (c.header_color ?? '#111111'),
                    subheading: isActiveRow ? descriptionColor : (c.description_color ?? '#111111'),
                    cta: isActiveRow ? ctaTextColor : (c.cta_text_color ?? '#111111'),
                  },
                  plainTextFields: {
                    headline: (c as { header_text?: string | null }).header_text ?? '',
                    subheading: (c as { description_text?: string | null }).description_text ?? '',
                    cta: (c as { cta_text?: string | null }).cta_text ?? '',
                  },
                });
                return (
                  <div style={{ width: "1080px", height: "1350px", position: "relative" }}>
                    <iframe
                      srcDoc={srcDoc}
                      title={`Creative ${idx + 1} thumbnail`}
                      sandbox={AI_HTML_IFRAME_SANDBOX}
                      style={{ width: "1080px", height: "1350px", border: "none" }}
                    />
                  </div>
                );
              })()
            ) : null;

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
            thumbnail:
              aiHtmlThumb ??
              publicThumb ?? (
                <UnifiedCreativeRenderer
                  creative={{ ...c, content_text: "" } as Creative}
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
            thumbnail:
              typeof previewCreative.ai_html === "string" &&
              previewCreative.ai_html.trim() !== "" ? (
                <div style={{ width: "1080px", height: "1350px", position: "relative" }}>
                  <iframe
                    srcDoc={buildAiHtmlSrcDoc({
                      rawHtml: previewCreative.ai_html,
                      heroUrl: previewCreative.background_image_url ?? null,
                      showHeadline: previewCreative.show_header ?? true,
                      showSubheading: previewCreative.show_description ?? true,
                      showCta: previewCreative.show_cta ?? true,
                      showInstagram: previewCreative.show_instagram_handle ?? true,
                      showLogo: previewCreative.show_logo ?? true,
                      logoScalePct:
                        creativeId != null && creativeId !== ""
                          ? (aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ??
                              DEFAULT_AI_HTML_LOGO_SCALE_PCT)
                          : DEFAULT_AI_HTML_LOGO_SCALE_PCT,
                      textColors: {
                        headline: previewCreative.header_color ?? "#111111",
                        subheading: previewCreative.description_color ?? "#111111",
                        cta: previewCreative.cta_text_color ?? "#111111",
                      },
                      plainTextFields: {
                        headline: previewCreative.header_text ?? "",
                        subheading: previewCreative.description_text ?? "",
                        cta: previewCreative.cta_text ?? "",
                      },
                    })}
                    title="Current creative thumbnail"
                    sandbox={AI_HTML_IFRAME_SANDBOX}
                    style={{ width: "1080px", height: "1350px", border: "none" }}
                  />
                </div>
              ) : (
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
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between px-4 lg:h-[60px] text-white shadow-sm"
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
              onClick={handleUndo}
              disabled={saving || rewriting || historyIndexRef.current <= 0}
              variant="ghost"
              className="gap-2 text-white hover:bg-white/15 hover:text-white"
              title={`Undo ${historyIndexRef.current} change${historyIndexRef.current !== 1 ? "s" : ""}`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              Undo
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
              Redo
            </Button>

            <span className="text-xs text-white/80">
              {isAutoCreating ? "Creating..." : saving ? "Saving..." : "Auto-saved"}
            </span>

            {usePublicRenderer && (
              <Button
                onClick={handleExportPublic}
                disabled={!publicRenderedSvg || saving || rewriting}
                variant="ghost"
                className="gap-2 text-white hover:bg-white/15 hover:text-white"
              >
                <Download className="h-4 w-4" />
                Export PNG
              </Button>
            )}
            {!isDraft && creative?.ai_html && !usePublicRenderer && (
              <Button
                onClick={handleExportAiPng}
                disabled={exportingAiPng || saving || rewriting}
                variant="ghost"
                className="gap-2 text-white hover:bg-white/15 hover:text-white"
              >
                {exportingAiPng ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Export as PNG
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="creative-editor flex flex-col h-[calc(100vh-60px)] w-full overflow-hidden">

        <div className="flex flex-1 min-h-0 flex-col lg:flex-row lg:justify-start lg:items-stretch gap-0 overflow-hidden">
          {/* Top floating toolbar pill intentionally disabled for now.
              Re-enable by rendering <EditorTopFloatingBar /> here. */}
          {/* Left toolbar rail + hoverable panel container */}
          <div
            className="flex lg:flex-row gap-4 relative"
            onMouseLeave={() => {
              if (!sidebarPanelPinned && !sidebarPanelCollapsed) setSidebarPanelVisible(false);
            }}
          >
            {/* Left toolbar rail */}
            <div
              className="flex lg:flex-col gap-[var(--ce-rail-gap)] lg:w-[var(--ce-rail-w)] w-full pr-[5px]"
              onMouseEnter={() => {
                if (!sidebarPanelCollapsed) setSidebarPanelVisible(true);
              }}
            >
            {[
              { id: 'brand', label: 'Brand', icon: Palette },
              { id: 'uploads', label: 'Uploads', icon: Upload },
              { id: 'text', label: 'Text', icon: Type },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeSidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    if (isActive && sidebarPanelPinned) {
                      // Clicking the active tab again toggles back to hover-only
                      setSidebarPanelPinned(false);
                      setSidebarPanelVisible(false);
                      // Keep expanded mode; don't collapse the toolbar entirely
                    } else {
                      setActiveSidebarTab(item.id as any);
                      setSidebarPanelVisible(true);
                      setSidebarPanelPinned(true);
                      setSidebarPanelCollapsed(false);
                    }
                  }}
                  onMouseEnter={() => {
                    if (!sidebarPanelCollapsed) {
                      setActiveSidebarTab(item.id as any);
                      setSidebarPanelVisible(true);
                    }
                  }}
                  onFocus={() => {
                    if (!sidebarPanelCollapsed) {
                      setActiveSidebarTab(item.id as any);
                      setSidebarPanelVisible(true);
                    }
                  }}
                  className={`flex flex-1 lg:flex-none items-center lg:flex-col gap-2 justify-center rounded-[var(--ce-rail-radius)] border transition-all h-[var(--ce-rail-item-h)] px-3 ${
                    isActive
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-muted/40 border-transparent text-muted-foreground hover:border-border hover:bg-muted/60'
                  }`}
                >
                  <Icon className="h-[var(--ce-icon-size)] w-[var(--ce-icon-size)]" />
                  <span className="text-xs font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>

            {/* Sidebar panels (overlay on desktop, in-flow on mobile) */}
            <EditorOverlayPanel
              className={`w-full space-y-[var(--ce-panel-section-gap)] transition-all duration-150 ${
                sidebarPanelVisible && !sidebarPanelCollapsed
                  ? 'opacity-100 pointer-events-auto translate-x-0'
                  : 'opacity-0 pointer-events-none -translate-x-2'
              } lg:fixed lg:z-40 lg:w-[var(--ce-panel-w)] lg:overflow-y-auto lg:px-[var(--ce-panel-padding)] lg:py-[var(--ce-panel-padding)] lg:rounded-[var(--ce-panel-radius)] lg:bg-card`}
              onMouseEnter={() => {
                if (!sidebarPanelCollapsed) setSidebarPanelVisible(true);
              }}
              style={{
                top: '60px',
                right: '1rem',
                // Allow the overlay to cover the pages/templates strip, but not the bottom controls bar.
                bottom: 'calc(76px + env(safe-area-inset-bottom))',
              }}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setSidebarPanelPinned(false);
                    setSidebarPanelVisible(false);
                    setSidebarPanelCollapsed(true);
                  }}
                >
                  ↘
                </button>
              </div>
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
                    <Popover open={logoPickerOpen} onOpenChange={(open) => {
                      setLogoPickerOpen(open);
                      if (open) void loadAvailableLogos();
                    }}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="group relative h-10 w-10 rounded bg-muted p-1 overflow-hidden border"
                          title="Change logo"
                        >
                          {resolvedBrandLogoUrl ? (
                            <img
                              src={resolvedBrandLogoUrl}
                              alt="Brand logo"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-[10px] font-semibold text-muted-foreground">
                              {fallbackInstagramHandle}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-semibold text-white">
                              {resolvedBrandLogoUrl ? 'Change' : 'Add'}
                            </span>
                          </div>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-80">
                        <div className="space-y-3">
                          <div className="text-sm font-semibold">Logo</div>

                          {logosLoading ? (
                            <p className="text-xs text-muted-foreground">Loading logos…</p>
                          ) : availableLogoUrls.length > 0 ? (
                            <div className="grid grid-cols-5 gap-2">
                              {availableLogoUrls.map((url) => (
                                <button
                                  key={url}
                                  type="button"
                                  className={`h-12 w-12 rounded border bg-muted p-1 overflow-hidden hover:border-primary ${
                                    resolvedBrandLogoUrl === url ? 'border-primary ring-2 ring-primary/20' : 'border-border'
                                  }`}
                                  onClick={() => {
                                    void persistLogoUrl(url);
                                    setLogoPickerOpen(false);
                                  }}
                                  title="Use this logo"
                                >
                                  <img src={url} alt="Logo option" className="h-full w-full object-contain" />
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">No logos yet. Upload one below.</p>
                          )}

                          <div className="pt-2 border-t space-y-2">
                            <Label className="text-xs">Upload new logo</Label>
                            <Input
                              type="file"
                              accept="image/*"
                              disabled={logoUploading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleLogoUpload(file);
                                e.target.value = '';
                              }}
                            />
                            {logoUploading && (
                              <p className="text-xs text-muted-foreground">Uploading…</p>
                            )}
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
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
                            handleCtaBgColorChange(brandSettings.primary_colour);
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
                            handleCtaBgColorChange(brandSettings.secondary_colour);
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
                              handleCtaBgColorChange(color);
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
                            handleCtaBgColorChange(e.target.value);
                            if (usePublicRenderer) setPublicPrimary(e.target.value);
                          }}
                          className="w-8 h-8 p-0 border-0 rounded-full cursor-pointer"
                          title="Custom color"
                        />
                        <span className="text-xs font-medium">Custom</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Show Logo</Label>
                    <Switch id="show-logo" checked={showLogo} onCheckedChange={setShowLogo} />
                  </div>

                  {!creative?.ai_html && (
                    <div className="space-y-3">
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
                  )}

                  {!isDraft && creative?.ai_html && !usePublicRenderer && creativeId && (
                    <>
                      <Separator className="my-2" />
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          AI creative (HTML)
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Use <span className="font-semibold text-foreground">Show Logo</span> above for visibility (saved with the creative). Logo scale applies when the HTML includes{' '}
                          <code className="text-[10px]">data-field=&quot;logo&quot;</code>. Text needs{' '}
                          <code className="text-[10px]">headline</code>, <code className="text-[10px]">subheading</code>,{' '}
                          <code className="text-[10px]">cta</code>, <code className="text-[10px]">instagram</code>. Regenerate if controls do nothing.
                        </p>
                        {import.meta.env.DEV && !usePublicRenderer && (
                          <ControlledV1BuilderControls
                            vibeInput={builderVibeInput}
                            campaignPresetId={campaignPresetId}
                            mode={activeBuilderPrefs.mode}
                            manualFamily={activeBuilderPrefs.manualFamily}
                            manualTemplate={activeBuilderPrefs.manualTemplate}
                            onModeChange={(mode) =>
                              setBuilderPrefsForCurrentCreative((current) => ({
                                ...current,
                                mode,
                              }))
                            }
                            onManualFamilyChange={(manualFamily) =>
                              setBuilderPrefsForCurrentCreative((current) => ({
                                ...current,
                                manualFamily,
                              }))
                            }
                            onManualTemplateChange={(manualTemplate) =>
                              setBuilderPrefsForCurrentCreative((current) => ({
                                ...current,
                                manualTemplate,
                              }))
                            }
                          />
                        )}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm">Logo size (AI canvas)</Label>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {(aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT)}%
                            </span>
                          </div>
                          <Slider
                            min={50}
                            max={150}
                            step={1}
                            value={[(aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT)]}
                            onValueChange={(vals) => {
                              const scalePct = vals[0] ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT;
                              setAiHtmlLogoPrefsByCreative((prev) => ({
                                ...prev,
                                [creativeId]: { scalePct },
                              }));
                            }}
                          />
                        </div>
                        <p className="text-xs font-medium text-muted-foreground">
                          Text on canvas (same as Text tab)
                        </p>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Show headline</Label>
                          <Switch
                            id="ai-html-show-headline"
                            checked={showHeader}
                            onCheckedChange={setShowHeader}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Show subheading</Label>
                          <Switch
                            id="ai-html-show-subheading"
                            checked={showDescription}
                            onCheckedChange={setShowDescription}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Show CTA</Label>
                          <Switch
                            id="ai-html-show-cta"
                            checked={showCta}
                            onCheckedChange={setShowCta}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Show Instagram handle</Label>
                          <Switch
                            id="ai-html-show-instagram"
                            checked={showInstagramHandle}
                            onCheckedChange={setShowInstagramHandle}
                          />
                        </div>
                      </div>
                    </>
                  )}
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
                      Selecting for: {
                        activeImageSlot === 'image' ? 'Main Image' :
                        activeImageSlot === 'image_1' ? 'Before Image' :
                        activeImageSlot === 'image_2' ? 'After Image' :
                        activeImageSlot === 'background' ? 'Background Image' :
                        activeImageSlot === 'image_a' ? (templateImageSlots.templateId === 'before_after' ? 'Before Image' : templateImageSlots.templateId.includes('stacked') ? 'Top Image' : 'Left Image') :
                        activeImageSlot === 'image_b' ? (templateImageSlots.templateId === 'before_after' ? 'After Image' : templateImageSlots.templateId.includes('stacked') ? 'Bottom Image' : 'Right Image') :
                        'Image'
                      }
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image slot selector for multi-image JSON templates */}
                  {!usePublicRenderer && (templateImageSlots.hasImageA || templateImageSlots.hasImageB) && (
                    <div className="space-y-2">
                      <Label className="text-sm">Select image slot</Label>
                      <div className="flex gap-1 flex-wrap">
                        {templateImageSlots.hasBackground && (
                          <Button
                            type="button"
                            variant={activeImageSlot === 'background' ? 'default' : 'outline'}
                            size="sm"
                            className="text-xs"
                            onClick={() => setActiveImageSlot(activeImageSlot === 'background' ? null : 'background')}
                          >
                            Background
                          </Button>
                        )}
                        {templateImageSlots.hasImageA && (
                          <Button
                            type="button"
                            variant={activeImageSlot === 'image_a' ? 'default' : 'outline'}
                            size="sm"
                            className="text-xs"
                            onClick={() => setActiveImageSlot(activeImageSlot === 'image_a' ? null : 'image_a')}
                          >
                            {templateImageSlots.templateId === 'before_after' ? 'Before Image' : templateImageSlots.templateId.includes('stacked') ? 'Top Image' : 'Left Image'}
                          </Button>
                        )}
                        {templateImageSlots.hasImageB && (
                          <Button
                            type="button"
                            variant={activeImageSlot === 'image_b' ? 'default' : 'outline'}
                            size="sm"
                            className="text-xs"
                            onClick={() => setActiveImageSlot(activeImageSlot === 'image_b' ? null : 'image_b')}
                          >
                            {templateImageSlots.templateId === 'before_after' ? 'After Image' : templateImageSlots.templateId.includes('stacked') ? 'Bottom Image' : 'Right Image'}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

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

                  {/* Brand DNA Photos */}
                  {brandDnaImages.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-sm">Brand Photos</Label>
                      <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                        {brandDnaImages.map((url) => (
                          <button
                            key={url}
                            onClick={() => handleBackgroundImageSelect(url)}
                            className="relative group aspect-square rounded border overflow-hidden bg-muted"
                            title="Use brand photo"
                          >
                            <img src={url} alt="Brand" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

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

              {activeSidebarTab === 'text' && (
                <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Type className="h-4 w-4" />
                    Text
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {brandPreferredOnImageTextHex && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={applyBrandPreferredTextColours}>
                        Apply brand text colour
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        Sets headline and subheading to your Brand DNA preference.
                      </span>
                    </div>
                  )}
                  {usePublicRenderer ? (
                    <>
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
                            {creative && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowHeaderAI(!showHeaderAI)}
                                className="h-7 px-2"
                              >
                                <Wand2 className="h-3.5 w-3.5 mr-1" />
                                AI
                              </Button>
                            )}
                          </div>
                        </div>
                        {creative && showHeaderAI && (
                          <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                            <Input
                              placeholder="Optional: Add custom instructions..."
                              value={headerAIPrompt}
                              onChange={(e) => setHeaderAIPrompt(e.target.value)}
                              className="text-sm"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleEnhanceText('header')}
                                disabled={aiLoading === 'header'}
                                className="flex-1"
                              >
                                {aiLoading === 'header' ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                                    {headerAIPrompt ? 'Regenerate' : 'Regenerate headline'}
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setShowHeaderAI(false);
                                  setHeaderAIPrompt('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <Textarea rows={2} value={headerText} onChange={(e) => {
                          if (isDraft) void ensureDraftCreated();
                          setHeaderText(e.target.value);
                        }} />
                        <div className="flex gap-2 flex-wrap">
                          {(publicCampaign?.uiOptions?.[publicIndustry || '']?.headline?.[publicTemplateId || ''] || []).map((opt: string) => (
                            <Button key={opt} variant="outline" size="sm" onClick={() => setHeaderText(normalizePresetText(opt))}>
                              {opt.replace(/\\n/g, ' ')}
                            </Button>
                          ))}
                        </div>
                      </div>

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
                            {creative && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowDescriptionAI(!showDescriptionAI)}
                                className="h-7 px-2"
                              >
                                <Wand2 className="h-3.5 w-3.5 mr-1" />
                                AI
                              </Button>
                            )}
                          </div>
                        </div>
                        {creative && showDescriptionAI && (
                          <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                            <Input
                              placeholder="Optional: Add custom instructions..."
                              value={descriptionAIPrompt}
                              onChange={(e) => setDescriptionAIPrompt(e.target.value)}
                              className="text-sm"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleEnhanceText('description')}
                                disabled={aiLoading === 'description'}
                                className="flex-1"
                              >
                                {aiLoading === 'description' ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                                    {descriptionAIPrompt ? 'Regenerate' : 'Regenerate subheading'}
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setShowDescriptionAI(false);
                                  setDescriptionAIPrompt('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <Textarea rows={2} value={descriptionText} onChange={(e) => {
                          if (isDraft) void ensureDraftCreated();
                          setDescriptionText(e.target.value);
                        }} />
                        <div className="flex gap-2 flex-wrap">
                          {(publicCampaign?.uiOptions?.[publicIndustry || '']?.subheading?.[publicTemplateId || ''] || []).map((opt: string) => (
                            <Button key={opt} variant="outline" size="sm" onClick={() => setDescriptionText(normalizePresetText(opt))}>
                              {opt}
                            </Button>
                          ))}
                        </div>
                      </div>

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
                            {creative && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowCtaAI(!showCtaAI)}
                                className="h-7 px-2"
                              >
                                <Wand2 className="h-3.5 w-3.5 mr-1" />
                                AI
                              </Button>
                            )}
                          </div>
                        </div>
                        {creative && showCtaAI && (
                          <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                            <Input
                              placeholder="Optional: Add custom instructions..."
                              value={ctaAIPrompt}
                              onChange={(e) => setCtaAIPrompt(e.target.value)}
                              className="text-sm"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleEnhanceText('cta')}
                                disabled={aiLoading === 'cta'}
                                className="flex-1"
                              >
                                {aiLoading === 'cta' ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                                    {ctaAIPrompt ? 'Regenerate' : 'Regenerate CTA'}
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setShowCtaAI(false);
                                  setCtaAIPrompt('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <Input value={ctaText} onChange={(e) => {
                          if (isDraft) void ensureDraftCreated();
                          setCtaText(e.target.value);
                        }} />
                        <div className="flex gap-2 flex-wrap">
                          {(publicCampaign?.uiOptions?.[publicIndustry || '']?.cta?.[publicTemplateId || ''] || []).map((opt: string) => (
                            <Button key={opt} variant="outline" size="sm" onClick={() => setCtaText(normalizePresetText(opt))}>
                              {opt}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : svgTextTemplate && creative ? (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground">
                        Edit all text that appears on this SVG. Use the palette for colours; extra lines use per-block colours saved on the creative.
                      </p>
                      <div className="flex flex-wrap gap-4 pb-3 border-b border-border/60">
                        {svgTextTemplate.editableText.some((t) => t.bind === 'header_text') && (
                          <div className="flex items-center gap-2">
                            <Label className="text-xs whitespace-nowrap">Show headline</Label>
                            <Switch
                              checked={showHeader}
                              onCheckedChange={(v) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowHeader(v);
                              }}
                            />
                          </div>
                        )}
                        {svgTextTemplate.editableText.some((t) => t.bind === 'description_text') && (
                          <div className="flex items-center gap-2">
                            <Label className="text-xs whitespace-nowrap">Show subheading</Label>
                            <Switch
                              checked={showDescription}
                              onCheckedChange={(v) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowDescription(v);
                              }}
                            />
                          </div>
                        )}
                        {svgTextTemplate.editableText.some((t) => t.bind === 'cta_text' || t.bind === 'cta_message') && (
                          <div className="flex items-center gap-2">
                            <Label className="text-xs whitespace-nowrap">Show CTA</Label>
                            <Switch
                              checked={showCta}
                              onCheckedChange={(v) => {
                                if (isDraft) void ensureDraftCreated();
                                setShowCta(v);
                              }}
                            />
                          </div>
                        )}
                      </div>
                      {svgTextTemplate.editableText.map((entry, idx) => {
                        if (entry.bind === 'content_text') return null;
                        const rawVal = (creative as Record<string, unknown>)[entry.bind];
                        const textValue =
                          rawVal === undefined || rawVal === null ? entry.defaultValue : String(rawVal);
                        const showColPicker =
                          (entry.bind === 'header_text' && svgFirstIndexByBind.header_text === idx) ||
                          (entry.bind === 'description_text' && svgFirstIndexByBind.description_text === idx) ||
                          (entry.bind === 'cta_text' && svgFirstIndexByBind.cta_text === idx) ||
                          (entry.bind === 'cta_message' && svgFirstIndexByBind.cta_message === idx);
                        const showLayerPicker = !showColPicker;
                        const enhanceField =
                          entry.bind === 'header_text'
                            ? ('header' as const)
                            : entry.bind === 'description_text'
                              ? ('description' as const)
                              : entry.bind === 'cta_text' || entry.bind === 'cta_message'
                                ? ('cta' as const)
                                : null;
                        return (
                          <div key={entry.id} className="space-y-2 border-b border-border/40 pb-3 last:border-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <Label className="text-sm font-medium">{entry.label}</Label>
                              <div className="flex items-center gap-2">
                                {showColPicker && entry.bind === 'header_text' && (
                                  <TextColorPicker
                                    value={headerColor}
                                    onChange={handleHeaderColorChange}
                                    brandColors={uniqueBrandColors}
                                  />
                                )}
                                {showColPicker && entry.bind === 'description_text' && (
                                  <TextColorPicker
                                    value={descriptionColor}
                                    onChange={handleDescriptionColorChange}
                                    brandColors={uniqueBrandColors}
                                  />
                                )}
                                {showColPicker && (entry.bind === 'cta_text' || entry.bind === 'cta_message') && (
                                  <TextColorPicker
                                    value={ctaTextColor}
                                    onChange={handleCtaTextColorChange}
                                    brandColors={uniqueBrandColors}
                                  />
                                )}
                                {showLayerPicker && (
                                  <TextColorPicker
                                    value={sanitizeColor(layerTextColorsMap[entry.id] || '#374151', '#374151')}
                                    onChange={(c) => void persistLayerStyleTextColorForElement(entry.id, c)}
                                    brandColors={uniqueBrandColors}
                                  />
                                )}
                                {creative && enhanceField && entry.bind !== 'cta_message' && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2"
                                    onClick={() => void handleEnhanceText(enhanceField)}
                                    disabled={aiLoading === enhanceField}
                                  >
                                    <Wand2 className="h-3.5 w-3.5 mr-1" />
                                    AI
                                  </Button>
                                )}
                              </div>
                            </div>
                            <Textarea
                              rows={2}
                              value={textValue}
                              onChange={(e) => void persistCreativeTextBind(entry.bind, e.target.value)}
                            />
                          </div>
                        );
                      })}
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
                          {creative && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowHeaderAI(!showHeaderAI)}
                              className="h-7 px-2"
                            >
                              <Wand2 className="h-3.5 w-3.5 mr-1" />
                              AI
                            </Button>
                          )}
                        </div>
                      </div>
                      {creative && showHeaderAI && (
                        <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                          <Input
                            placeholder="Optional: Add custom instructions..."
                            value={headerAIPrompt}
                            onChange={(e) => setHeaderAIPrompt(e.target.value)}
                            className="text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleEnhanceText('header')}
                              disabled={aiLoading === 'header'}
                              className="flex-1"
                            >
                              {aiLoading === 'header' ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                                  {headerAIPrompt ? 'Regenerate' : 'Regenerate headline'}
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setShowHeaderAI(false);
                                setHeaderAIPrompt('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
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
                          {creative && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowDescriptionAI(!showDescriptionAI)}
                              className="h-7 px-2"
                            >
                              <Wand2 className="h-3.5 w-3.5 mr-1" />
                              AI
                            </Button>
                          )}
                        </div>
                      </div>
                      {creative && showDescriptionAI && (
                        <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                          <Input
                            placeholder="Optional: Add custom instructions..."
                            value={descriptionAIPrompt}
                            onChange={(e) => setDescriptionAIPrompt(e.target.value)}
                            className="text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleEnhanceText('description')}
                              disabled={aiLoading === 'description'}
                              className="flex-1"
                            >
                              {aiLoading === 'description' ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                                  {descriptionAIPrompt ? 'Regenerate' : 'Regenerate subheading'}
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setShowDescriptionAI(false);
                                setDescriptionAIPrompt('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                      <Textarea rows={2} value={descriptionText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setDescriptionText(e.target.value);
                      }} />

                      <div className="flex items-center justify-between">
                        <Label className="text-sm">{templateImageSlots.templateId.startsWith('generic_') ? 'Handle' : 'CTA'}</Label>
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
                          {creative && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowCtaAI(!showCtaAI)}
                              className="h-7 px-2"
                            >
                              <Wand2 className="h-3.5 w-3.5 mr-1" />
                              AI
                            </Button>
                          )}
                        </div>
                      </div>
                      {creative && showCtaAI && (
                        <div className="space-y-2 p-3 bg-muted/50 rounded-md border">
                          <Input
                            placeholder="Optional: Add custom instructions..."
                            value={ctaAIPrompt}
                            onChange={(e) => setCtaAIPrompt(e.target.value)}
                            className="text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleEnhanceText('cta')}
                              disabled={aiLoading === 'cta'}
                              className="flex-1"
                            >
                              {aiLoading === 'cta' ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                                  {ctaAIPrompt ? 'Regenerate' : 'Regenerate CTA'}
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setShowCtaAI(false);
                                setCtaAIPrompt('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                      <Input value={ctaText} onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setCtaText(e.target.value);
                      }} />
                    </div>
                  )}

                  {/* Caption (per creative) */}
                  {creative && (
                    <div className="space-y-2 border-t pt-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="social-copy">
                          Caption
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
                        placeholder="Write a caption for this creative..."
                        rows={4}
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{socialCopyText.length} characters</span>
                        <span>Saved per creative (not on-image)</span>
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
            </EditorOverlayPanel>
          </div>

          {/* Canvas Viewport - Canva-style infinite canvas */}
        <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden pb-[180px]">
            <CanvasViewport
              canvasWidth={1080}
              canvasHeight={canvasHeight}
              zoom={zoom}
              onZoomChange={setZoom}
              minZoom={0.1}
              maxZoom={3}
              fitPadding={60}
              onFitZoomCalculated={setFitZoom}
              panEnabled={false}
              className="h-full"
            >
              {!isDraft && creative?.ai_html ? (
                <iframe
                  ref={aiHtmlIframeRef}
                  srcDoc={aiHtmlPreviewSrcDoc}
                  onLoad={() => {
                    iframeReady.current = true;
                    // Apply initial values via direct DOM manipulation
                    const iframe = aiHtmlIframeRef.current;
                    if (!iframe?.contentDocument) return;
                    const doc = iframe.contentDocument;
                    const headline = doc.querySelector('[data-field="headline"]');
                    const subheading = doc.querySelector('[data-field="subheading"]');
                    const cta = doc.querySelector('[data-field="cta"]');
                    if (headline) headline.textContent = headerText;
                    if (subheading) subheading.textContent = descriptionText;
                    if (cta) cta.textContent = ctaText;
                  }}
                  title="Creative preview"
                  sandbox={AI_HTML_IFRAME_SANDBOX}
                  style={{
                    width: '1080px',
                    height: `${canvasHeight}px`,
                    border: 'none',
                  }}
                />
              ) : usePublicRenderer && publicCampaign && publicTemplateId && publicTemplateFile ? (
                <PublicCampaignRenderer
                  campaignId={publicCampaign.id}
                  templateId={publicTemplateId as any}
                  templateFile={publicTemplateFile}
                  primary={publicPrimary}
                  fields={{
                    headline: showHeader ? headerText : '',
                    subheading: showDescription ? descriptionText : '',
                    cta: showCta ? ctaText : '',
                  }}
                  image={needsBeforeAfter ? undefined : publicImage || undefined}
                  image_1={needsBeforeAfter ? publicImage1 || undefined : undefined}
                  image_2={needsBeforeAfter ? publicImage2 || undefined : undefined}
                  imageCropOffsets={imageCropOffsets}
                  positioningSlot={positioningSlot}
                  onPositionChange={handleImagePositionChange}
                  className="w-[1080px] h-auto"
                  onRenderedSvg={setPublicRenderedSvg}
                  onImageClick={handleImageSlotClick}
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
                    // Disable on-canvas drag/resize for layer/JSON templates (they snap back).
                    // Keep SVG templates editable.
                    editable={Boolean(getSVGTemplate(previewCreative.layout_type))}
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
            {isRefreshing && (
              <div className="pointer-events-none absolute right-4 top-4 z-30 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs text-muted-foreground shadow">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                Loading updates...
              </div>
            )}
          </div>
        </div>
      </div>
      {totalCreatives > 0 && footerItems.length > 0 && (
        <EditorFooter
          items={footerItems}
          activeIndex={activeIndex >= 0 ? activeIndex : 0}
          total={totalCreatives}
        />
      )}

      {/* Positioning Mode Overlay with Instructions */}
      {usePublicRenderer && positioningSlot && (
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
