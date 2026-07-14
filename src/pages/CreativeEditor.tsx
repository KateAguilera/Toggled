import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { useSidebar } from "@/components/ui/sidebar";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ToggledLayoutSwitcher } from "@/components/CreativeEditor/ToggledLayoutSwitcher";
import { ExportDialog } from "@/components/ExportDialog";
import { ExportProgressPanel, type ExportProgressStatus } from "@/components/ExportProgressPanel";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import type { CropOffset } from "@/utils/svgImageSlots";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import { ArrowLeft, Loader2, Sparkles, Check, ChevronUp, ChevronDown, Wand2, Palette, MoreHorizontal, Upload, Sun, Moon } from "lucide-react";
import { getTemplateById } from "@/config/creativeTemplates";
import { getSVGTemplate, svgTemplates } from "@/config/svgTemplates";
import type { Database } from "@/integrations/supabase/types";
import { enhanceText } from "@/actions/aiGeneration";
import { callEdgeFunction, type ExportCreativeAiPngResponse } from "@/actions/edgeFunctions";
import {
  runCreativeExportJob,
  type ExportJobPhase,
} from "@/lib/runCreativeExportJob";
import { loadPublicCampaignDefinition, prefetchPublicTemplateSvgs } from "@/campaigns/publicCampaigns";
import type { PublicCampaignDefinition } from "@/types/publicCampaign";
import type { PublicDraftCreative } from "@/campaigns/drafts/storage";
import { deleteDraft, updateDraft } from "@/campaigns/drafts/storage";
import { generateNewClientStarter } from "@/campaigns/generation/generateNewClientStarter";
import type { SocialCopy, Campaign as CampaignV2 } from "@/types/campaign";
import { getSocialCopyFromCampaign } from "@/utils/socialCopyHelpers";
import { applyHeroImageToAiHtml } from "@/lib/applyHeroImageToAiHtml";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import {
  AI_HTML_IFRAME_SANDBOX,
  aiHtmlIsControlledV1Shell,
  aiHtmlIsToggledSsrShell,
  buildAiHtmlSrcDoc,
  DEFAULT_AI_HTML_LOGO_SCALE_PCT,
} from "@/lib/buildAiHtmlSrcDoc";
import {
  aiHtmlIsToggledShell,
  formatToggledLayoutType,
  parseToggledLayoutIdFromHtml,
  parseToggledLayoutType,
  parseToggledMarkersFromAiHtml,
  TOGGLED_LAYOUT_IDS,
  toggledDataFieldTextMap,
  toggledEditorSlotHints,
  toggledEditorTextPanelSlots,
  toggledEditorIntroFieldLabel,
  type ToggledLayoutId,
  type ToggledThemeId,
} from "@/lib/toggledLayoutRegistry";
import {
  buildToggledFieldsFromCreativeRow,
  creativeIsToggledCanonical,
  mergeToggledFieldsFromCreative,
  resolveToggledMarkers,
  syncToggledFieldsFromCreative,
  defaultHeroBadgeLabel,
  type CreativeRowForToggled,
  type ToggledFieldsV1,
} from "@/lib/toggledFields";
import { downtownMuse, nightLuxe, studioMinimal } from "@/themes";
import type { Theme } from "@/types/theme";
import { mergeAiHtmlUserTextColorsFlag, mergeLayerStyleTextColor, parseLayerStyleOverrides } from "@/lib/layerStyleOverrides";
import {
  type CreativeAspectFormat,
  parseCreativeAspectFormat,
  draftFormatToCreativeAspect,
  creativeAspectDimensions,
} from "@/lib/creativeFormat";
import { sanitizeColor } from "@/lib/utils";
import { ctaTextColorForBackground, ensureContrastRatio } from "@/lib/colorContrast";
import {
  resolveStorageDisplayUrl,
  resolveStorageDisplayUrls,
  storageUploadResult,
  toPersistStorageUrl,
} from "@/lib/storageSignedUrl";
import { renderToggledCreativeClientHtml } from "@/lib/renderToggledCreativeClient";
import "@/styles/creativeEditorPage.css";

type Creative = Database['public']['Tables']['creatives']['Row'];
type Campaign = Database['public']['Tables']['campaigns']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

const TOGGLED_THEME_MAP: Record<ToggledThemeId, Theme> = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
};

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
  introText: string;
  contentText: string;
  labelText: string;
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
  embedded,
}: {
  children: ReactNode;
  className: string;
  style?: CSSProperties;
  onMouseEnter?: MouseEventHandler<HTMLDivElement>;
  /** When true, panel sits in-page (e.g. right column) — no fixed left inset. */
  embedded?: boolean;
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
        ...(embedded
          ? {}
          : { left: `calc(${sidebarExpanded ? "var(--sidebar-width)" : "0px"} + 6rem)` }),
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

function creativeSupportsUserTextColorInjects(creative: Creative | null | undefined): boolean {
  if (!creative) return false;
  if (creativeIsToggledCanonical(creative)) return true;
  if (typeof creative.ai_html !== "string" || creative.ai_html.trim() === "") return false;
  return aiHtmlIsControlledV1Shell(creative.ai_html) || aiHtmlIsToggledSsrShell(creative.ai_html);
}

function activateUserTextColorInjects(
  creative: Creative | null | undefined,
  setActive: (value: boolean) => void,
  persist: () => void,
) {
  if (!creativeSupportsUserTextColorInjects(creative)) return;
  setActive(true);
  persist();
}

/** Right panel accordion section keys — single-open behaviour in CreativeEditor */
type CepSectionKey = "brand" | "image" | "text" | "cap" | "layout" | "svgExtra";

function cepSecStateAllClosed(): Record<CepSectionKey, boolean> {
  return {
    brand: false,
    image: false,
    text: false,
    cap: false,
    layout: false,
    svgExtra: false,
  };
}

export default function CreativeEditor({ draft }: { draft?: PublicDraftCreative } = {}) {
  const { workspaceId, campaignId, creativeId } = useParams<{ 
    workspaceId: string; 
    campaignId?: string;
    creativeId?: string;
  }>();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, setTheme, resolvedTheme } = useTheme();

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  /** Matches `--cep-c3` in creativeEditorPage.css */
  const cepShellBackground = resolvedTheme === "dark" ? "#575464" : "#dddcdd";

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
  const [sidebarPanelVisible, setSidebarPanelVisible] = useState<boolean>(false);
  const [sidebarPanelPinned, setSidebarPanelPinned] = useState<boolean>(false);
  const [sidebarPanelCollapsed, setSidebarPanelCollapsed] = useState<boolean>(true);

  /** New editor chrome (HTML shell): left post rail, centre canvas chrome, right accordion */
  const [cepPostPanelOpen, setCepPostPanelOpen] = useState(true);
  const [cepPreviewFormat, setCepPreviewFormat] = useState<CreativeAspectFormat>("4:5");
  const [cepSecOpen, setCepSecOpen] = useState(cepSecStateAllClosed);
  const toggleCepSection = useCallback((key: CepSectionKey) => {
    setCepSecOpen((s) => (s[key] ? cepSecStateAllClosed() : { ...cepSecStateAllClosed(), [key]: true }));
  }, []);
  const openCepSectionOnly = useCallback((key: CepSectionKey) => {
    setCepSecOpen({ ...cepSecStateAllClosed(), [key]: true });
  }, []);
  const [cepCanvasOpacity, setCepCanvasOpacity] = useState(1);
  const [fixLayoutBusy, setFixLayoutBusy] = useState(false);
  const [layoutSwitchBusy, setLayoutSwitchBusy] = useState(false);
  const [uploadsLoading, setUploadsLoading] = useState(false);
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
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportJob, setExportJob] = useState<{
    current: number;
    total: number;
    status: ExportProgressStatus;
    phase?: ExportJobPhase;
    message?: string;
  } | null>(null);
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
  const [introText, setIntroText] = useState("");
  const [contentText, setContentText] = useState("");
  const [labelText, setLabelText] = useState("");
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
  /** Controlled V1 AI HTML: when true, inject creative text colours over template defaults. */
  const [aiHtmlUserTextColorInjects, setAiHtmlUserTextColorInjects] = useState(false);

  const persistAiHtmlUserTextColorsFlagToDb = useCallback(async () => {
    if (!creativeId || !campaign?.id || !creative) return;
    if (!creativeSupportsUserTextColorInjects(creative)) return;
    const merged = mergeAiHtmlUserTextColorsFlag(creative.layer_style_overrides, true);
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
      setCreative((prev) =>
        prev && prev.id === creativeId
          ? ({ ...prev, layer_style_overrides: merged } as Creative)
          : prev,
      );
    } catch (err: unknown) {
      const message = sanitizeUserFacingMessage(
        err instanceof Error ? err.message : 'Failed to save text colour preference',
      );
      toast({
        title: 'Could not save colour preference',
        description: message,
        variant: 'destructive',
      });
    }
  }, [campaign?.id, creative, creativeId, toast]);

  useEffect(() => {
    setAiHtmlUserTextColorInjects(
      parseLayerStyleOverrides(creative?.layer_style_overrides).aiHtml?.userTextColors === true,
    );
  }, [creative?.id, creative?.layer_style_overrides]);

  const handleHeaderColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setHeaderColor(color);
    activateUserTextColorInjects(creative, setAiHtmlUserTextColorInjects, () => {
      void persistAiHtmlUserTextColorsFlagToDb();
    });
  };
  const handleDescriptionColorChange = (color: string) => {
    if (isDraft) void ensureDraftCreated();
    setDescriptionColor(color);
    activateUserTextColorInjects(creative, setAiHtmlUserTextColorInjects, () => {
      void persistAiHtmlUserTextColorsFlagToDb();
    });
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
    activateUserTextColorInjects(creative, setAiHtmlUserTextColorInjects, () => {
      void persistAiHtmlUserTextColorsFlagToDb();
    });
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
  const imageUploadInputRef = useRef<HTMLInputElement>(null);
  const iframeReady = useRef(false);
  /** Per-creative logo scale (50–150%) for AI HTML iframe preview (in-session; visibility uses `showLogo`). */
  const [aiHtmlLogoPrefsByCreative, setAiHtmlLogoPrefsByCreative] = useState<
    Record<string, { scalePct: number }>
  >({});
  /** Server-rendered Toggled HTML (matches export); refreshed after save / `updated_at` changes. */
  const [toggledSsrRaw, setToggledSsrRaw] = useState<string | null>(null);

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
    introText: string;
    contentText: string;
    labelText: string;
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

  const svgExtraEditableEntries = useMemo(() => {
    if (!svgTextTemplate) return [];
    const main = new Set(["header_text", "description_text", "cta_text", "cta_message"]);
    return svgTextTemplate.editableText.filter(
      (t) => t.bind !== "content_text" && !main.has(t.bind),
    );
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

  const toggledCanonical = useMemo(
    () => Boolean(creative && creativeIsToggledCanonical(creative)),
    [creative],
  );

  useEffect(() => {
    if (!toggledCanonical || !creativeId || isDraft) {
      setToggledSsrRaw(null);
      return;
    }
    const t = setTimeout(() => {
      void (async () => {
        try {
          const { data, error } = await supabase.functions.invoke<{ html?: string }>("render-toggled-creative", {
            body: { creativeId, aspect_ratio: cepPreviewFormat },
          });
          if (error || !data?.html) return;
          setToggledSsrRaw(data.html);
        } catch {
          // Non-fatal: iframe falls back to stored ai_html
        }
      })();
    }, 400);
    return () => clearTimeout(t);
  }, [
    toggledCanonical,
    creativeId,
    isDraft,
    creative?.updated_at,
    creative?.toggled_fields,
    creative?.layout_type,
    creative?.toggled_layout_id,
    creative?.toggled_theme_id,
    cepPreviewFormat,
  ]);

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

  const cepCanvasDimensions = useMemo(
    () => creativeAspectDimensions(cepPreviewFormat),
    [cepPreviewFormat],
  );

  const toggledLayoutForPreview = useMemo(() => {
    if (!creative) return null;
    const markers = resolveToggledMarkers(creative);
    return markers?.layout ?? parseToggledLayoutIdFromHtml(creative.ai_html) ?? null;
  }, [creative]);

  const aiHtmlPreviewSrcDoc = useMemo(() => {
    const raw =
      toggledCanonical && typeof toggledSsrRaw === "string" && toggledSsrRaw.trim() !== ""
        ? toggledSsrRaw
        : creative?.ai_html;
    if (!raw || typeof raw !== "string") return "";
    const heroUrl = backgroundImageUrl ?? creative?.background_image_url ?? null;
    const logoScalePct =
      creativeId != null && creativeId !== ""
        ? (aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT)
        : DEFAULT_AI_HTML_LOGO_SCALE_PCT;
    const applySavedTextColors =
      (!aiHtmlIsControlledV1Shell(raw) && !aiHtmlIsToggledSsrShell(raw)) || aiHtmlUserTextColorInjects;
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
      applySavedTextColors,
      editorShellBackground: cepShellBackground,
      artboardSize: cepCanvasDimensions,
      toggledLayoutId: toggledLayoutForPreview,
      plainTextFields: toggledCanonical
        ? {
            headline: headerText,
            subheading: descriptionText,
            cta: ctaText,
            intro_text: introText,
            content_text: contentText,
            label_text: labelText,
          }
        : undefined,
    });
  }, [
    toggledCanonical,
    toggledSsrRaw,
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
    aiHtmlUserTextColorInjects,
    cepShellBackground,
    cepCanvasDimensions,
    toggledLayoutForPreview,
    headerText,
    descriptionText,
    ctaText,
    introText,
    contentText,
    labelText,
  ]);

  // Reset iframeReady when ai_html, hero image, or injected editor CSS changes (iframe srcDoc will reload)
  useEffect(() => {
    if (creative?.ai_html || toggledSsrRaw) iframeReady.current = false;
  }, [
    creative?.ai_html,
    toggledSsrRaw,
    creative?.background_image_url,
    backgroundImageUrl,
    aiHtmlTextLayoutKey,
    aiHtmlLogoEditorKey,
    cepPreviewFormat,
  ]);

  const syncAiHtmlIframeTextFields = useCallback(
    (doc: Document) => {
      const rawForLayout =
        toggledCanonical && typeof toggledSsrRaw === "string" && toggledSsrRaw.trim() !== ""
          ? toggledSsrRaw
          : creative?.ai_html;
      if (!rawForLayout || typeof rawForLayout !== "string") return;
      const fromSlug = parseToggledLayoutType(creative?.layout_type ?? "");
      const toggledLayout =
        fromSlug?.layout ??
        parseToggledLayoutIdFromHtml(rawForLayout) ??
        parseToggledMarkersFromAiHtml(rawForLayout)?.layout ??
        null;
      if (toggledLayout) {
        const map = toggledDataFieldTextMap(toggledLayout, {
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          intro_text: introText,
          content_text: contentText,
          label_text: labelText,
        });
        for (const [key, value] of Object.entries(map)) {
          const n = doc.querySelector(`[data-field="${key}"]`);
          if (n) n.textContent = value;
        }
        if (toggledLayout === "hero") {
          const badge = doc.querySelector('[data-field="badge"]');
          if (badge) badge.textContent = introText;
        }
        return;
      }
      const headline = doc.querySelector('[data-field="headline"]');
      const subheading = doc.querySelector('[data-field="subheading"]');
      const cta = doc.querySelector('[data-field="cta"]');
      if (headline) headline.textContent = headerText;
      if (subheading) subheading.textContent = descriptionText;
      if (cta) cta.textContent = ctaText;
    },
    [
      toggledCanonical,
      toggledSsrRaw,
      creative?.ai_html,
      creative?.layout_type,
      headerText,
      descriptionText,
      ctaText,
      introText,
      contentText,
      labelText,
    ],
  );

  const syncAiHtmlIframeTextColors = useCallback(
    (doc: Document) => {
      if (!aiHtmlUserTextColorInjects) return;
      const apply = (selectors: string, color: string) => {
        doc.querySelectorAll(selectors).forEach((node) => {
          (node as HTMLElement).style.setProperty("color", color, "important");
        });
      };
      apply('[data-field="headline"], [data-field="moodboardTitle"]', headerColor);
      apply(
        '[data-field="subheading"], [data-field="body"], [data-field="caption"], [data-field="moodboardEyebrow"], [data-field="eyebrow"]',
        descriptionColor,
      );
      apply('[data-field="cta"]', ctaTextColor);
    },
    [aiHtmlUserTextColorInjects, headerColor, descriptionColor, ctaTextColor],
  );

  // Live preview: direct DOM manipulation in iframe for text only (logo uses injected CSS in srcDoc)
  useEffect(() => {
    const iframe = aiHtmlIframeRef.current;
    if (!iframe?.contentDocument || !iframeReady.current) return;
    syncAiHtmlIframeTextFields(iframe.contentDocument);
  }, [
    syncAiHtmlIframeTextFields,
    creativeId,
    headerText,
    descriptionText,
    ctaText,
    introText,
    contentText,
    labelText,
  ]);

  useEffect(() => {
    const iframe = aiHtmlIframeRef.current;
    if (!iframe?.contentDocument || !iframeReady.current) return;
    syncAiHtmlIframeTextColors(iframe.contentDocument);
  }, [syncAiHtmlIframeTextColors, creativeId]);
  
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
      setCepPreviewFormat(draftFormatToCreativeAspect(draft.format));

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
    introText,
    contentText,
    labelText,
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
    setIntroText(snapshot.introText);
    setContentText(snapshot.contentText);
    setLabelText(snapshot.labelText);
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
    const loadedIntroRaw = String((data as { intro_text?: string | null }).intro_text ?? "").trim();
    const toggledMarkersOnLoad = resolveToggledMarkers(data);
    let resolvedIntroText = loadedIntroRaw;
    if (!resolvedIntroText && toggledMarkersOnLoad?.layout === "hero") {
      resolvedIntroText = defaultHeroBadgeLabel(toggledMarkersOnLoad.theme) ?? "";
    }
    setIntroText(resolvedIntroText);
    setContentText(String((data as { content_text?: string | null }).content_text ?? ""));
    setLabelText(String((data as { label_text?: string | null }).label_text ?? ""));
    setShowHeader(data.show_header ?? true);
    setShowDescription(data.show_description ?? true);
    setShowCta(data.show_cta ?? true);
    setShowLogo(data.show_logo ?? false);
    setShowInstagramHandle(data.show_instagram_handle ?? true);
    setCepPreviewFormat(parseCreativeAspectFormat(data.aspect_ratio));
    
    // Set color state — use template's default textColor as fallback (e.g. white for generic templates)
    const tmpl = getTemplateById(data.layout_type);
    const defaultHeaderColor = tmpl?.layers.find(l => l.role === 'headline')?.textColor || '#101828';
    const defaultDescColor = tmpl?.layers.find(l => l.role === 'subheadline')?.textColor || '#101828';
    const resolvedHeaderColor = data.header_color || defaultHeaderColor;
    const resolvedDescriptionColor = data.description_color || defaultDescColor;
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
      introText: resolvedIntroText,
      contentText: String((data as { content_text?: string | null }).content_text ?? ""),
      labelText: String((data as { label_text?: string | null }).label_text ?? ""),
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

      const [resolvedBg, resolvedA, resolvedB, resolvedBrandImages] = await Promise.all([
        resolveStorageDisplayUrl(data.background_image_url),
        resolveStorageDisplayUrl((data as { image_a_url?: string | null }).image_a_url),
        resolveStorageDisplayUrl((data as { image_b_url?: string | null }).image_b_url),
        resolveStorageDisplayUrls(loadedBrandImages),
      ]);
      if (resolvedBg) setBackgroundImageUrl(resolvedBg);
      if (resolvedA) setImageAUrl(resolvedA);
      if (resolvedB) setImageBUrl(resolvedB);
      if (resolvedBrandImages.length > 0) setBrandDnaImages(resolvedBrandImages);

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
        description: sanitizeUserFacingMessage(error.message || "Failed to load creative"),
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
          aspect_ratio: cepPreviewFormat,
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
      toast({ title: 'Created', description: 'Recipe created. You can now edit and save changes.' });
      navigate(`/workspaces/${wsId}/campaigns/${createdCampaign.id}/creatives/${createdCreative.id}`);
    } catch (error: any) {
      console.error('Error saving draft campaign:', error);
      toast({
        title: 'Error creating recipe',
        description: sanitizeUserFacingMessage(error.message || 'Failed to create recipe'),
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
        !toggledCanonical &&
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
        intro_text: introText,
        content_text: contentText,
        label_text: labelText,
        caption_text: socialCopyText,
        cta_bg_color: isPublicCreative ? publicPrimary : ctaBgColor,
        background_image_url: usePublicRenderer
          ? (needsBeforeAfter ? (creative as any).background_image_url : (publicImage || (creative as any).background_image_url))
          : toPersistStorageUrl(backgroundImageUrl ?? (creative as any).background_image_url ?? null),
        image_a_url: toPersistStorageUrl(imageAUrl ?? (creative as any).image_a_url ?? null),
        image_b_url: toPersistStorageUrl(imageBUrl ?? (creative as any).image_b_url ?? null),
        background_variants: updatedVariants,
        show_header: showHeader,
        show_description: showDescription,
        show_cta: showCta,
        show_logo: showLogo,
        show_instagram_handle: showInstagramHandle,
        header_color: headerColor,
        description_color: descriptionColor,
        cta_text_color: ctaTextForSave,
        aspect_ratio: cepPreviewFormat,
        ...(toggledCanonical
          ? { ai_html: null }
          : aiHtmlWithHero !== undefined
            ? { ai_html: aiHtmlWithHero }
            : {}),
        updated_at: new Date().toISOString(),
      };

      if (brandSettings && creativeIsToggledCanonical(creative)) {
        const mergedToggled = syncToggledFieldsFromCreative({
          ...creative,
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          intro_text: introText,
          content_text: contentText,
          label_text: labelText,
          background_image_url: creativeUpdatePayload.background_image_url as string | null,
          image_a_url: creativeUpdatePayload.image_a_url as string | null,
          image_b_url: creativeUpdatePayload.image_b_url as string | null,
          show_header: showHeader,
          show_description: showDescription,
          show_cta: showCta,
          show_logo: showLogo,
          show_instagram_handle: showInstagramHandle,
          instagram_handle: brandSettings.instagram_handle ?? null,
        });
        if (mergedToggled) {
          creativeUpdatePayload.toggled_fields = mergedToggled;
        }
      }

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

      // Refresh the derived preview cache after save. Canonical Toggled rows are
      // rendered directly from toggled_fields by React SSR; legacy rows retain
      // their existing generate-creative-ai compatibility path.
      const regenerateAiPreview = options?.regenerateAiPreview !== false;
      if (regenerateAiPreview && brandSettings && campaign) {
        try {
          let data: {
            success?: boolean;
            html?: string;
            error?: string;
          };

          if (toggledCanonical) {
            data = await callEdgeFunction<{ html?: string }>('render-toggled-creative', {
              creativeId,
              aspect_ratio: cepPreviewFormat,
            });
          } else {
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

            data = await callEdgeFunction<{
              success?: boolean;
              html?: string;
              error?: string;
            }>('generate-creative-ai', {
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
                ...(typeof brandSettings.preferred_on_image_text_colour === 'string' &&
                brandSettings.preferred_on_image_text_colour.trim()
                  ? { text_color: brandSettings.preferred_on_image_text_colour.trim() }
                  : {}),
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
            });
          }

          if ((toggledCanonical || data.success) && typeof data.html === 'string') {
            const nextAiHtml = toggledCanonical || usePublicRenderer
              ? data.html
              : applyHeroImageToAiHtml(data.html, heroUrlForAiMerge);
            const { error: cacheError } = await supabase
              .from('creatives')
              .update({ ai_html: nextAiHtml })
              .eq('id', creativeId)
              .eq('campaign_id', campaign.id);
            if (cacheError) throw new Error(`Preview cache update failed: ${cacheError.message}`);
          }
        } catch (err: unknown) {
          const extractedMessage =
            err instanceof Error ? err.message : 'Preview refresh failed';
          console.warn('[CreativeEditor] preview cache refresh failed after save:', err);
          toast({
            title: "Preview refresh failed",
            description: sanitizeUserFacingMessage(extractedMessage),
            variant: "destructive",
          });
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
        description: sanitizeUserFacingMessage(error.message || "Failed to save"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFixLayout = async () => {
    if (isDraft) return;
    if (!toggledCanonical && (!creative?.ai_html || String(creative.ai_html).trim() === "")) return;
    setFixLayoutBusy(true);
    try {
      await handleSave({ silent: false, regenerateAiPreview: true, skipReload: false });
    } finally {
      setFixLayoutBusy(false);
    }
  };

  const handleLayoutVariantSelect = async (nextLayoutType: string) => {
    if (!creativeId || !campaign?.id || !creative) return;
    if (nextLayoutType === creative.layout_type) return;
    if (nextLayoutType.startsWith("public:")) return;
    if (!svgTemplates[nextLayoutType]) return;
    try {
      const { error } = await supabase
        .from("creatives")
        .update({ layout_type: nextLayoutType, updated_at: new Date().toISOString() } as any)
        .eq("id", creativeId)
        .eq("campaign_id", campaign.id);
      if (error) throw error;
      await loadCreative();
      toast({ title: "Layout updated", description: "Template applied to this creative." });
    } catch (err: unknown) {
      const message = sanitizeUserFacingMessage(
        err instanceof Error ? err.message : "Could not update layout",
      );
      toast({ title: "Layout update failed", description: message, variant: "destructive" });
    }
  };

  const buildToggledRowSnapshot = useCallback((): CreativeRowForToggled | null => {
    if (!creative) return null;
    return {
      header_text: headerText,
      description_text: descriptionText,
      cta_text: ctaText,
      intro_text: introText,
      content_text: contentText,
      label_text: labelText,
      background_image_url: backgroundImageUrl ?? creative.background_image_url,
      image_a_url: imageAUrl ?? creative.image_a_url ?? null,
      image_b_url: imageBUrl ?? creative.image_b_url ?? null,
      brand_logo_url: creative.brand_logo_url,
      show_header: showHeader,
      show_description: showDescription,
      show_cta: showCta,
      show_logo: showLogo,
      show_instagram_handle: showInstagramHandle,
      instagram_handle: brandSettings?.instagram_handle ?? null,
    };
  }, [
    creative,
    headerText,
    descriptionText,
    ctaText,
    introText,
    contentText,
    labelText,
    backgroundImageUrl,
    imageAUrl,
    imageBUrl,
    showHeader,
    showDescription,
    showCta,
    showLogo,
    showInstagramHandle,
    brandSettings?.instagram_handle,
  ]);

  const handleToggledLayoutSelect = async (nextLayout: ToggledLayoutId) => {
    if (!creativeId || !campaign?.id || !creative || isDraft) return;
    if (!toggledCanonical || layoutSwitchBusy) return;
    const markers = resolveToggledMarkers(creative);
    if (!markers || nextLayout === markers.layout) return;
    if (!currentWorkspace?.id) return;

    const rowSnapshot = buildToggledRowSnapshot();
    if (!rowSnapshot) return;

    const rebuiltFields =
      syncToggledFieldsFromCreative(
        {
          ...creative,
          ...rowSnapshot,
        },
        nextLayout,
      ) ?? buildToggledFieldsFromCreativeRow(nextLayout, rowSnapshot);
    const slug = formatToggledLayoutType(nextLayout, markers.theme);
    const prevCreative = creative;

    setLayoutSwitchBusy(true);
    setCreative((prev) =>
      prev
        ? {
            ...prev,
            toggled_layout_id: nextLayout,
            toggled_theme_id: markers.theme,
            layout_type: slug,
            toggled_fields: rebuiltFields as Creative["toggled_fields"],
          }
        : prev,
    );

    try {
      const businessName =
        (typeof brandSettings?.business_name === "string" && brandSettings.business_name.trim()
          ? brandSettings.business_name.trim()
          : "") ||
        (typeof brandSettings?.brand_name === "string" ? brandSettings.brand_name.trim() : "") ||
        "Brand";

      const { width, height } = cepCanvasDimensions;
      const html = renderToggledCreativeClientHtml({
        layoutId: nextLayout,
        themeId: markers.theme,
        fields: rebuiltFields,
        businessName,
        width,
        height,
      });

      if (!html.trim()) {
        throw new Error("Failed to render layout preview");
      }

      setToggledSsrRaw(html);
      const updatedAt = new Date().toISOString();
      setCreative((prev) =>
        prev
          ? {
              ...prev,
              toggled_layout_id: nextLayout,
              toggled_theme_id: markers.theme,
              layout_type: slug,
              toggled_fields: rebuiltFields as Creative["toggled_fields"],
              ai_html: html,
              updated_at: updatedAt,
            }
          : prev,
      );

      const { error: updateError } = await supabase
        .from("creatives")
        .update({
          toggled_layout_id: nextLayout,
          toggled_theme_id: markers.theme,
          layout_type: slug,
          toggled_fields: rebuiltFields,
          ai_html: html,
          updated_at: updatedAt,
        } as Record<string, unknown>)
        .eq("id", creativeId)
        .eq("campaign_id", campaign.id);

      if (updateError) throw updateError;
    } catch (err: unknown) {
      setCreative(prevCreative);
      const message = sanitizeUserFacingMessage(
        err instanceof Error ? err.message : "Could not switch layout",
      );
      toast({ title: "Layout switch failed", description: message, variant: "destructive" });
    } finally {
      setLayoutSwitchBusy(false);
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
    openCepSectionOnly("image");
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

      const { displayUrl } = await storageUploadResult('generated-content', filename);
      handleBackgroundImageSelect(displayUrl, needsBeforeAfter ? 'before' : 'main');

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
                .select('images, image_tags, image_tags_v2')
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
            const rawV2 = (existingAssets as { image_tags_v2?: unknown })?.image_tags_v2;
            const parsedV2 = Array.isArray(rawV2)
              ? rawV2.map((row) =>
                  Array.isArray(row)
                    ? row.filter((x): x is string => typeof x === 'string')
                    : [],
                )
              : null;
            const existingTagsV2Aligned = existingImages.map((_, i) => {
              if (parsedV2?.[i]?.length) return [...parsedV2[i]!];
              return [existingTags[i] ?? 'lifestyle'];
            });

            const nextImages = Array.from(
              new Set([brandAssetsUrl, ...existingImages]),
            ).slice(0, 100);

            let newTagsRow: string[] = ['hand_lifestyle', 'minimal'];
            try {
              const { data: classifyData } = await supabase.functions.invoke('classify-image-tag', {
                body: { imageUrl: brandAssetsUrl },
              });
              if (classifyData?.tags && Array.isArray(classifyData.tags)) {
                newTagsRow = classifyData.tags as string[];
              }
            } catch {
              // keep default
            }
            const newLegacyTag = newTagsRow[0] ?? 'hand_lifestyle';
            const baseTags = [newLegacyTag, ...existingTags];
            const nextTags = Array.from(
              { length: nextImages.length },
              (_, i) => baseTags[i] ?? 'lifestyle',
            );
            const baseTagsV2 = [newTagsRow, ...existingTagsV2Aligned];
            const nextTagsV2 = Array.from({ length: nextImages.length }, (_, i) => {
              const row = baseTagsV2[i];
              return row?.length ? [...row] : ['hand_lifestyle', 'minimal'];
            });

            const { error: upsertError } = await supabase
              .from('brand_assets')
              .upsert(
                {
                  workspace_id: currentWorkspace.id,
                  images: nextImages,
                  image_tags: nextTags,
                  image_tags_v2: nextTagsV2,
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
            description: "Image added to brand photos, but couldn't update Brand DNA.",
          });
        }
      }

      toast({
        title: "Image uploaded",
        description: "Image added to brand photos and selected.",
      });
    } catch (error: any) {
      console.error('[CreativeEditor] Upload failed', error);
      toast({
        title: "Upload failed",
        description: sanitizeUserFacingMessage(error?.message || "Could not upload image"),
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

  const handleRewriteWithBrandVoice = async () => {
    if (!creativeId || !currentWorkspace) return;

    try {
      setRewriting(true);
      
      toast({
        title: "Rewriting with brand voice",
        description: "Personalizing your text...",
      });

      const result = await callEdgeFunction<{ creative: typeof creative }>('rewrite-creative-text', {
        workspaceId: currentWorkspace.id,
        creativeId: creativeId,
      });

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
        description: sanitizeUserFacingMessage(error.message || "Failed to rewrite text"),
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
      const { creative: updated } = await callEdgeFunction<{ creative: typeof creative }>('enhance-text', {
        creativeId: creative.id,
        fieldType: 'text',
        industry: campaign?.industry || 'general',
      });
      
      // Update local state
      setCreative(updated);
      setHeaderText(updated.header_text || '');
      setDescriptionText(updated.description_text || '');
      setCtaText(updated.cta_text || '');
      
      toast({ 
        title: "Success", 
        description: "Text regenerated" 
      });
    } catch (error: any) {
      console.error('Error generating text:', error);
      toast({ 
        title: "Error", 
        description: sanitizeUserFacingMessage(error.message || 'Failed to generate text'), 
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
      toast({
        title: "Generating image",
        description: "This may take 30-60 seconds...",
      });

      const { creative: updated } = await callEdgeFunction<{ creative: typeof creative }>(
        'regenerate-creative-background',
        {
          creativeId: creative.id,
          industry: campaign?.industry || 'general',
        },
      );
      
      // Update local state
      setCreative(updated);
      
      toast({ 
        title: "Success", 
        description: "Image generated" 
      });
      
      // Reload to ensure image is displayed
      await loadCreative();
    } catch (error: any) {
      console.error('Error generating image:', error);
      toast({ 
        title: "Error", 
        description: sanitizeUserFacingMessage(error.message || 'Failed to generate image'), 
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
          intro_text: initial.introText,
          content_text: initial.contentText,
          label_text: initial.labelText,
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
          intro_text: initial.introText,
          content_text: initial.contentText,
          label_text: initial.labelText,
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
      setIntroText(initial.introText);
      setContentText(initial.contentText);
      setLabelText(initial.labelText);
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
        description: sanitizeUserFacingMessage(error.message || "Failed to reset creative"),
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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Could not export creative",
      );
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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Could not export PNG",
      );
      toast({ title: "Export failed", description: message, variant: "destructive" });
    } finally {
      setExportingAiPng(false);
    }
  };

  const handleStartExport = useCallback(
    (ids: string[]) => {
      if (exportJob?.status === "running") {
        toast({
          title: "Export in progress",
          description: "Please wait for the current export to finish.",
        });
        return;
      }

      const creativesById = new Map(
        (campaignCreatives.length > 0 ? campaignCreatives : creative ? [creative] : []).map(
          (c) => [c.id, c] as const,
        ),
      );

      setExportJob({
        current: 0,
        total: ids.length,
        status: "running",
        phase: "exporting",
      });

      void runCreativeExportJob({
        ids,
        creativesById,
        campaignTitle: campaign?.title,
        onProgress: (current, total, phase) => {
          setExportJob((prev) =>
            prev
              ? {
                  ...prev,
                  current,
                  total,
                  phase: phase ?? "exporting",
                }
              : null,
          );
        },
        onCreativeExported: (id, imageUrl) => {
          if (id === creativeId) {
            setCreative((prev) => (prev ? { ...prev, ai_image_url: imageUrl } : null));
          }
        },
      })
        .then((result) => {
          if (result.downloadFilename) {
            const partialNote =
              result.failedCount > 0 ? ` (${result.failedCount} failed)` : "";
            const message =
              result.successCount === 1
                ? `Downloaded ${result.downloadFilename}`
                : `Downloaded ${result.downloadFilename}${partialNote}`;
            setExportJob({
              current: ids.length,
              total: ids.length,
              status: "success",
              message,
            });
            return;
          }

          setExportJob({
            current: ids.length,
            total: ids.length,
            status: "error",
            message: result.errorMessage ?? "Export failed. Please try again.",
          });
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : "Export failed. Please try again.";
          setExportJob({
            current: 0,
            total: ids.length,
            status: "error",
            message: sanitizeUserFacingMessage(message),
          });
        });
    },
    [exportJob?.status, campaignCreatives, creative, campaign?.title, creativeId, toast],
  );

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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : 'Failed to save text',
      );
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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : 'Failed to save color',
      );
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
        description: sanitizeUserFacingMessage(error.message || "Failed to save text"),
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
        const message = sanitizeUserFacingMessage(
          error instanceof Error ? error.message : 'Failed to save color',
        );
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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : 'Failed to save text color',
      );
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
      const msg = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : 'Please try again',
      );
      toast({
        title: "Rewrite failed",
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
    introText,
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
    cepPreviewFormat,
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
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Failed to enhance text",
      );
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

  const showAiHtmlMainPanel = useMemo(
    () =>
      !isDraft &&
      !usePublicRenderer &&
      !!creativeId &&
      ((typeof creative?.ai_html === "string" && creative.ai_html.trim() !== "") || toggledCanonical),
    [isDraft, usePublicRenderer, creativeId, creative?.ai_html, toggledCanonical],
  );

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const raw = creative?.ai_html;
    const aiHtmlFirst100 = typeof raw === 'string' ? raw.slice(0, 100) : raw;
    const showAiHtmlPanel =
      !isDraft &&
      !usePublicRenderer &&
      !!creativeId &&
      ((typeof creative?.ai_html === "string" && creative.ai_html.trim() !== "") || toggledCanonical);
    console.log('[CreativeEditor] AI creative (HTML) panel gate', {
      aiHtmlFirst100,
      showAiHtmlPanel,
      gate: {
        notDraft: !isDraft,
        hasAiHtml: !!(creative?.ai_html && String(creative.ai_html).trim()) || toggledCanonical,
        notPublicRenderer: !usePublicRenderer,
        hasCreativeId: !!creativeId,
      },
    });
  }, [creative?.ai_html, creative, isDraft, usePublicRenderer, creativeId, toggledCanonical]);
  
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

  const activeCreativeIndexEarly = useMemo(() => {
    if (!creativeId) return -1;
    return campaignCreatives.findIndex((c) => c.id === creativeId);
  }, [campaignCreatives, creativeId]);

  const goPrevCreative = useCallback(() => {
    if (activeCreativeIndexEarly <= 0 || !workspaceId || !campaignId) return;
    const c = campaignCreatives[activeCreativeIndexEarly - 1];
    if (c) navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${c.id}`);
  }, [activeCreativeIndexEarly, campaignCreatives, workspaceId, campaignId, navigate]);

  const goNextCreative = useCallback(() => {
    if (
      activeCreativeIndexEarly < 0 ||
      activeCreativeIndexEarly >= campaignCreatives.length - 1 ||
      !workspaceId ||
      !campaignId
    )
      return;
    const c = campaignCreatives[activeCreativeIndexEarly + 1];
    if (c) navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${c.id}`);
  }, [activeCreativeIndexEarly, campaignCreatives, workspaceId, campaignId, navigate]);

  const layoutVariantOptions = useMemo(() => {
    const ids = new Set<string>();
    for (const c of campaignCreatives) {
      const lt = (c as { layout_type?: string | null }).layout_type;
      if (typeof lt === "string" && lt.trim() && !lt.startsWith("public:")) ids.add(lt.trim());
    }
    const cur = typeof creative?.layout_type === "string" ? creative.layout_type : "";
    if (cur && !cur.startsWith("public:")) ids.add(cur);
    const arr = [...ids];
    for (const k of Object.keys(svgTemplates)) {
      if (arr.length >= 4) break;
      if (!arr.includes(k)) arr.push(k);
    }
    return arr.slice(0, 4);
  }, [campaignCreatives, creative?.layout_type]);

  useEffect(() => {
    setCepCanvasOpacity(0.28);
    const t = window.setTimeout(() => setCepCanvasOpacity(1), 45);
    return () => clearTimeout(t);
  }, [creative?.id]);

  const previewCreative: Creative | null = creative
    ? ({
        ...creative,
        header_text: showHeader ? headerText : "",
        description_text: showDescription ? descriptionText : "",
        cta_text: showCta ? ctaText : "",
        intro_text: introText,
        content_text: contentText,
        label_text: labelText,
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

  const toggledTextPanelSlots = useMemo(() => {
    if (!creative || usePublicRenderer || svgTextTemplate) return null;
    const markers =
      resolveToggledMarkers(creative) ?? parseToggledMarkersFromAiHtml(creative.ai_html);
    if (!markers) return null;
    return toggledEditorTextPanelSlots(markers.layout, markers.theme);
  }, [creative, usePublicRenderer, svgTextTemplate]);

  const toggledMarkers = useMemo(
    () => (creative ? resolveToggledMarkers(creative) : null),
    [creative],
  );

  const toggledLayoutSwitcherFields = useMemo((): Record<ToggledLayoutId, ToggledFieldsV1> | null => {
    if (!toggledCanonical || !creative) return null;
    const row = buildToggledRowSnapshot();
    if (!row) return null;
    return Object.fromEntries(
      TOGGLED_LAYOUT_IDS.map((id) => [id, buildToggledFieldsFromCreativeRow(id, row)]),
    ) as Record<ToggledLayoutId, ToggledFieldsV1>;
  }, [toggledCanonical, creative, buildToggledRowSnapshot]);

  const showTextHeaderBlock = !toggledTextPanelSlots || toggledTextPanelSlots.header;
  const showTextDescriptionBlock = !toggledTextPanelSlots || toggledTextPanelSlots.description;
  const showTextCtaBlock = !toggledTextPanelSlots || toggledTextPanelSlots.cta;
  const showTextIntroBlock = !toggledTextPanelSlots || toggledTextPanelSlots.intro;

  const toggledIntroFieldLabel = useMemo(() => {
    if (!creative || usePublicRenderer || svgTextTemplate) return "Intro";
    const markers =
      resolveToggledMarkers(creative) ?? parseToggledMarkersFromAiHtml(creative.ai_html);
    if (!markers) return "Intro";
    return toggledEditorIntroFieldLabel(markers.layout, markers.theme);
  }, [creative, usePublicRenderer, svgTextTemplate]);

  const toggledTextExtrasPanel = useMemo(() => {
    if (!creative || usePublicRenderer || svgTextTemplate) return null;
    const markers =
      resolveToggledMarkers(creative) ?? parseToggledMarkersFromAiHtml(creative.ai_html);
    if (!markers) return null;
    const tid = markers.layout;
    const hints = toggledEditorSlotHints(tid);
    const slots =
      toggledTextPanelSlots ?? toggledEditorTextPanelSlots(tid, markers.theme);
    const parts: string[] = [];
    if (slots.intro) parts.push(`${toggledEditorIntroFieldLabel(tid, markers.theme)} — ${hints.intro}`);
    if (slots.header) parts.push(`Header — ${hints.headline}`);
    if (slots.description) parts.push(`Description — ${hints.description}`);
    if (parts.length === 0) return null;
    return (
      <div className="mt-3 border-t border-[var(--cep-border-light)] pt-3">
        <p className="cep-slot-hint">{parts.join(" ")}</p>
      </div>
    );
  }, [
    creative,
    usePublicRenderer,
    svgTextTemplate,
    toggledTextPanelSlots,
  ]);

  const showFullPageLoading = loading && (!isDraft ? !creative : !publicCampaign);
  if (showFullPageLoading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" />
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
    const rawAr = (c as { aspect_ratio?: string | null }).aspect_ratio;
    const thumbDims = creativeAspectDimensions(
      typeof rawAr === "string" && rawAr.trim()
        ? parseCreativeAspectFormat(rawAr)
        : draftFormatToCreativeAspect(isStory ? "story" : "feed"),
    );

    return (
      <div style={{ width: thumbDims.width, height: thumbDims.height }}>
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
                const isToggledSsrRaw = /\bdata-toggled-ssr\s*=/i.test(aiRaw);
                const applySavedTextColors =
                  (!aiHtmlIsControlledV1Shell(aiRaw) && !isToggledSsrRaw) ||
                  parseLayerStyleOverrides(c.layer_style_overrides).aiHtml?.userTextColors === true;
                const thumbDims = creativeAspectDimensions(
                  isActiveRow
                    ? cepPreviewFormat
                    : parseCreativeAspectFormat((c as { aspect_ratio?: string | null }).aspect_ratio),
                );
                const thumbLayout =
                  isActiveRow && toggledLayoutForPreview
                    ? toggledLayoutForPreview
                    : parseToggledLayoutIdFromHtml(aiRaw);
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
                  applySavedTextColors,
                  editorShellBackground: cepShellBackground,
                  artboardSize: thumbDims,
                  toggledLayoutId: thumbLayout,
                  plainTextFields: {
                    headline: isActiveRow
                      ? headerText
                      : String((c as { header_text?: string | null }).header_text ?? ''),
                    subheading: isActiveRow
                      ? descriptionText
                      : String((c as { description_text?: string | null }).description_text ?? ''),
                    cta: isActiveRow ? ctaText : String((c as { cta_text?: string | null }).cta_text ?? ''),
                    intro_text: isActiveRow
                      ? introText
                      : String((c as { intro_text?: string | null }).intro_text ?? ''),
                    content_text: isActiveRow
                      ? contentText
                      : String((c as { content_text?: string | null }).content_text ?? ''),
                    label_text: isActiveRow
                      ? labelText
                      : String((c as { label_text?: string | null }).label_text ?? ''),
                  },
                });
                return (
                  <div
                    style={{
                      width: `${thumbDims.width}px`,
                      height: `${thumbDims.height}px`,
                      position: "relative",
                    }}
                  >
                    <iframe
                      srcDoc={srcDoc}
                      title={`Creative ${idx + 1} thumbnail`}
                      sandbox={AI_HTML_IFRAME_SANDBOX}
                      style={{
                        width: `${thumbDims.width}px`,
                        height: `${thumbDims.height}px`,
                        border: "none",
                      }}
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
                <div
                  style={{
                    width: `${cepCanvasDimensions.width}px`,
                    height: `${cepCanvasDimensions.height}px`,
                    position: "relative",
                  }}
                >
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
                      applySavedTextColors:
                        (!aiHtmlIsControlledV1Shell(previewCreative.ai_html) &&
                          !/\bdata-toggled-ssr\s*=/i.test(previewCreative.ai_html)) ||
                        parseLayerStyleOverrides(previewCreative.layer_style_overrides).aiHtml
                          ?.userTextColors === true,
                      editorShellBackground: cepShellBackground,
                      artboardSize: cepCanvasDimensions,
                      toggledLayoutId: toggledLayoutForPreview,
                      plainTextFields: {
                        headline: previewCreative.header_text ?? "",
                        subheading: previewCreative.description_text ?? "",
                        cta: previewCreative.cta_text ?? "",
                        intro_text: String((previewCreative as { intro_text?: string | null }).intro_text ?? ""),
                        content_text: String((previewCreative as { content_text?: string | null }).content_text ?? ""),
                        label_text: String((previewCreative as { label_text?: string | null }).label_text ?? ""),
                      },
                    })}
                    title="Current creative thumbnail"
                    sandbox={AI_HTML_IFRAME_SANDBOX}
                    style={{
                      width: `${cepCanvasDimensions.width}px`,
                      height: `${cepCanvasDimensions.height}px`,
                      border: "none",
                    }}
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
      sidebarDefaultOpen={false}
      sidebarUseCookie={false}
      header={null}
    >
      <div
        className="creative-editor-page -m-6 flex min-h-0 flex-1 flex-col overflow-hidden"
        style={{ height: "100dvh", maxHeight: "100dvh" }}
      >
        <div className="cep-shell">
          <header className="cep-topbar">
            <div className="flex min-w-0 items-center gap-2">
              <WorkspaceSwitcher variant="creativeBar" />
              <ToggledWordmark size="sm" className="cep-nav-logo shrink-0" />
              <button
                type="button"
                className="cep-back-btn"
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
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="truncate">{isDraft ? "Templates" : "Campaign Review"}</span>
              </button>
            </div>
            <div className="cep-topbar-center">
              <div className="cep-topbar-title">
                {campaign?.title ?? (isDraft ? "Draft creative" : "Recipe")}
              </div>
              <span className="cep-topbar-sub">
                · post{" "}
                {footerItems.length > 0
                  ? Math.min(Math.max(activeCreativeIndexEarly + 1, 1), Math.max(totalCreatives, 1))
                  : Math.max(totalCreatives, 1)}{" "}
                of {Math.max(totalCreatives, 1)}
              </span>
            </div>
            <div className="cep-topbar-right">
              <button
                type="button"
                className="cep-theme-btn flex items-center justify-center"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" strokeWidth={2.25} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={2.25} />
                )}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="cep-btn-more flex items-center justify-center" aria-label="More options">
                    <MoreHorizontal className="h-5 w-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={handleUndo}
                    disabled={saving || rewriting || historyIndexRef.current <= 0}
                  >
                    Undo
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleRedo}
                    disabled={saving || rewriting || historyIndexRef.current >= historyRef.current.length - 1}
                  >
                    Redo
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                    {isAutoCreating ? "Creating…" : saving ? "Saving…" : "Auto-saved"}
                  </DropdownMenuLabel>
                </DropdownMenuContent>
              </DropdownMenu>
              {usePublicRenderer && (
                <button
                  type="button"
                  className="cep-btn-export"
                  onClick={() => void handleExportPublic()}
                  disabled={!publicRenderedSvg || saving || rewriting}
                >
                  ↓ export
                </button>
              )}
              {!isDraft && showAiHtmlMainPanel && (
                <button
                  type="button"
                  className="cep-btn-export"
                  onClick={() => {
                    if (exportJob?.status === "running") {
                      toast({
                        title: "Export in progress",
                        description: "Please wait for the current export to finish.",
                      });
                      return;
                    }
                    setExportDialogOpen(true);
                  }}
                  disabled={saving || rewriting}
                >
                  ↓ export
                </button>
              )}
            </div>
          </header>

          <div
            className="cep-editor-body"
            style={{
              display: "grid",
              gridTemplateColumns:
                footerItems.length > 0 ? "132px minmax(0, 1fr) 300px" : "minmax(0, 1fr) 300px",
              minHeight: 0,
              minWidth: 0,
              flex: 1,
            }}
          >
            {footerItems.length > 0 && (
              <div
                style={{
                  gridColumn: 1,
                  minHeight: 0,
                  position: "relative",
                  display: "flex",
                  flexDirection: "row",
                }}
              >
                <aside className={`cep-post-panel ${!cepPostPanelOpen ? "cep-collapsed" : ""}`}>
                  <div className="cep-pp-header">
                    <span className="cep-pp-title">posts</span>
                    <span className="cep-pp-count">{footerItems.length}</span>
                  </div>
                  <div className="cep-pp-scroll">
                    {footerItems.map((item, idx) => {
                      const row = campaignCreatives[idx] ?? creative;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`cep-pp-thumb ${item.isActive ? "cep-active" : ""}`}
                          onClick={item.onSelect}
                        >
                          <span className="cep-pp-thumb-num">{idx + 1}</span>
                          <div className="cep-pp-thumb-inner">
                            <div>{item.thumbnail}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>
                <button
                  type="button"
                  className={`cep-panel-toggle ${!cepPostPanelOpen ? "cep-panel-collapsed" : ""}`}
                  onClick={() => setCepPostPanelOpen((o) => !o)}
                  title="Toggle posts panel"
                >
                  {cepPostPanelOpen ? "‹" : "›"}
                </button>
              </div>
            )}

            <div
              style={{
                gridColumn: footerItems.length > 0 ? 2 : 1,
                minHeight: 0,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
              }}
              className="cep-canvas-area"
            >
              <div
                className="cep-canvas-fade"
                style={{
                  opacity: cepCanvasOpacity,
                  flex: 1,
                  minHeight: 0,
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "stretch",
                  justifyContent: "stretch",
                }}
              >
          {/* Canvas Viewport - fills grid cell; format pills adjust preview zoom only */}
        <div className="cep-canvas-viewport-wrap relative min-h-0 flex-1 w-full">
              <button
                type="button"
                className="cep-canvas-nav cep-prev"
                disabled={activeCreativeIndexEarly <= 0}
                onClick={goPrevCreative}
                aria-label="Previous post"
              >
                ‹
              </button>
              <button
                type="button"
                className="cep-canvas-nav cep-next"
                disabled={
                  activeCreativeIndexEarly < 0 ||
                  activeCreativeIndexEarly >= campaignCreatives.length - 1
                }
                onClick={goNextCreative}
                aria-label="Next post"
              >
                ›
              </button>
            <CanvasViewport
              key={`${creative?.id ?? "cv"}-${cepPreviewFormat}`}
              canvasWidth={cepCanvasDimensions.width}
              canvasHeight={cepCanvasDimensions.height}
              zoom={zoom}
              onZoomChange={setZoom}
              minZoom={0.1}
              maxZoom={3}
              fitPadding={cepPreviewFormat === "1:1" ? 40 : cepPreviewFormat === "9:16" ? 100 : 56}
              onFitZoomCalculated={setFitZoom}
              panEnabled={false}
              flatFrame
              className="cep-canvas-viewport h-full"
            >
              {!isDraft && showAiHtmlMainPanel ? (
                aiHtmlPreviewSrcDoc.trim() === "" ? (
                  <div
                    className="flex h-full min-h-[200px] w-full items-center justify-center px-6 text-center text-[13px] leading-snug text-[var(--cep-text-2)]"
                    role="status"
                  >
                    {toggledCanonical ? (
                      <>Loading preview… If this stays empty, try reloading the page.</>
                    ) : (
                      <>
                        Preview couldn&apos;t be loaded. Try{" "}
                        <strong className="text-[var(--cep-text)]">Auto-fix</strong> or reload the page.
                      </>
                    )}
                  </div>
                ) : (
                <iframe
                  key={`${creative?.id ?? "ai-html"}-${cepPreviewFormat}`}
                  ref={aiHtmlIframeRef}
                  srcDoc={aiHtmlPreviewSrcDoc}
                  onLoad={() => {
                    iframeReady.current = true;
                    const iframe = aiHtmlIframeRef.current;
                    if (!iframe?.contentDocument) return;
                    syncAiHtmlIframeTextFields(iframe.contentDocument);
                    syncAiHtmlIframeTextColors(iframe.contentDocument);
                  }}
                  title="Creative preview"
                  sandbox={AI_HTML_IFRAME_SANDBOX}
                  style={{
                    width: `${cepCanvasDimensions.width}px`,
                    height: `${cepCanvasDimensions.height}px`,
                    border: 'none',
                  }}
                />
                )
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
                  className="w-[1080px]"
                  style={{ height: `${cepCanvasDimensions.height}px` }}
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
              <div className="pointer-events-none absolute right-4 top-4 z-30 flex items-center gap-2 rounded-full bg-card/90 px-3 py-1 text-xs text-muted-foreground shadow border border-border">
                <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                <Loader2 className="h-3 w-3 animate-spin text-accent" />
                Loading updates…
              </div>
            )}
          </div>
              </div>
              <div className="cep-canvas-bottom">
                <button
                  type="button"
                  className="cep-fix-btn"
                  disabled={fixLayoutBusy || !showAiHtmlMainPanel || isDraft || saving}
                  onClick={() => void handleFixLayout()}
                  aria-label="Auto-fix layout"
                >
                  {fixLayoutBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>✦ Auto-fix</>
                  )}
                </button>
                <div className="cep-fmt-row">
                  {(["4:5", "9:16"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className={`cep-fmt-pill ${cepPreviewFormat === fmt ? "cep-on" : ""}`}
                      onClick={() => setCepPreviewFormat(fmt)}
                      aria-pressed={cepPreviewFormat === fmt}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              className="cep-right-panel"
              style={{
                gridColumn: footerItems.length > 0 ? 3 : 2,
                minHeight: 0,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
            <EditorOverlayPanel
              embedded
              className="cep-rp-scroll cep-rp-stack w-full flex-1 min-h-0 overflow-y-auto opacity-100"
              onMouseEnter={() => {
                if (!sidebarPanelCollapsed) setSidebarPanelVisible(true);
              }}
            >
              <div className="cep-rp-accordion">
              <div className={`cep-sec ${cepSecOpen.brand ? "cep-open" : ""}`}>
                <div className="cep-sec-hdr">
                  <button
                    type="button"
                    className="cep-sec-hdr-toggle"
                    onClick={() => toggleCepSection("brand")}
                  >
                    <div className="cep-sec-left">
                      <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                      <span className="cep-sec-title">Logo & Brand</span>
                    </div>
                  </button>
                </div>
                <div className="cep-sec-body">
                  <div className="cep-sec-body-inner">
                  <div className="cep-sec-stack">
                    <div className="flex items-center gap-3">
                      <Popover
                        open={logoPickerOpen}
                        onOpenChange={(open) => {
                          setLogoPickerOpen(open);
                          if (open) void loadAvailableLogos();
                        }}
                      >
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className="group relative h-10 w-10 shrink-0 overflow-hidden rounded border border-[var(--cep-border)] bg-[var(--cep-input)] p-1"
                            title="Change logo"
                          >
                            {resolvedBrandLogoUrl ? (
                              <img
                                src={resolvedBrandLogoUrl}
                                alt="Brand logo"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-[var(--cep-text-2)]">
                                {fallbackInstagramHandle}
                              </div>
                            )}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                              <span className="text-[10px] font-semibold text-white">
                                {resolvedBrandLogoUrl ? "Change" : "Add"}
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
                                    className={`h-12 w-12 overflow-hidden rounded border bg-muted p-1 hover:border-primary ${
                                      resolvedBrandLogoUrl === url
                                        ? "border-primary ring-2 ring-primary/20"
                                        : "border-border"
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
                            <div className="space-y-2 border-t pt-2">
                              <Label className="text-xs">Upload new logo</Label>
                              <Input
                                type="file"
                                accept="image/*"
                                disabled={logoUploading}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleLogoUpload(file);
                                  e.target.value = "";
                                }}
                              />
                              {logoUploading && (
                                <p className="text-xs text-muted-foreground">Uploading…</p>
                              )}
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <p className="min-w-0 truncate text-sm font-semibold text-[var(--cep-text)]">
                        {brandSettings?.brand_name || currentWorkspace?.name || "Brand"}
                      </p>
                    </div>

                    <div className="cep-tog-row">
                      <span className="cep-tog-lbl">Show logo</span>
                      <Switch
                        id="show-logo"
                        checked={showLogo}
                        onCheckedChange={(v) => {
                          if (isDraft) void ensureDraftCreated();
                          setShowLogo(v);
                        }}
                      />
                    </div>
                    <div className="cep-tog-row">
                      <span className="cep-tog-lbl">Show Instagram handle</span>
                      <Switch
                        id="show-instagram-handle"
                        checked={showInstagramHandle}
                        onCheckedChange={(v) => {
                          if (isDraft) void ensureDraftCreated();
                          setShowInstagramHandle(v);
                        }}
                      />
                    </div>

                    <div>
                      <span className="cep-tog-lbl mb-1 block">Accent</span>
                      <div className="cep-ca-row">
                        <button
                          type="button"
                          title="Original"
                          className={`cep-ca-dot ${!useBrandColors ? "cep-on" : ""}`}
                          style={{
                            background: "linear-gradient(135deg, #EC4899 50%, #F9A8D4 50%)",
                          }}
                          onClick={() => {
                            setUseBrandColors(false);
                            setCtaBgColor(null);
                            if (usePublicRenderer) {
                              const fallback =
                                publicCampaign?.uiOptions?.shared?.primary?.[0] ?? "#111111";
                              setPublicPrimary(fallback);
                            }
                          }}
                        />
                        {brandSettings?.primary_colour && (
                          <button
                            type="button"
                            title="Primary"
                            className={`cep-ca-dot ${
                              useBrandColors && ctaBgColor === brandSettings.primary_colour ? "cep-on" : ""
                            }`}
                            style={{ backgroundColor: brandSettings.primary_colour }}
                            onClick={() => {
                              setUseBrandColors(true);
                              handleCtaBgColorChange(brandSettings.primary_colour);
                              if (usePublicRenderer) setPublicPrimary(brandSettings.primary_colour);
                            }}
                          />
                        )}
                        {brandSettings?.secondary_colour && (
                          <button
                            type="button"
                            title="Secondary"
                            className={`cep-ca-dot ${
                              useBrandColors && ctaBgColor === brandSettings.secondary_colour ? "cep-on" : ""
                            }`}
                            style={{ backgroundColor: brandSettings.secondary_colour }}
                            onClick={() => {
                              setUseBrandColors(true);
                              handleCtaBgColorChange(brandSettings.secondary_colour);
                              if (usePublicRenderer) setPublicPrimary(brandSettings.secondary_colour);
                            }}
                          />
                        )}
                        {uniqueBrandColors
                          .filter(
                            (color) =>
                              color !== brandSettings?.primary_colour &&
                              color !== brandSettings?.secondary_colour,
                          )
                          .map((color, index) => (
                            <button
                              key={`${color}-${index}`}
                              type="button"
                              title={`Color ${index + 1}`}
                              className={`cep-ca-dot ${
                                useBrandColors && ctaBgColor === color ? "cep-on" : ""
                              }`}
                              style={{ backgroundColor: color }}
                              onClick={() => {
                                setUseBrandColors(true);
                                handleCtaBgColorChange(color);
                                if (usePublicRenderer) setPublicPrimary(color);
                              }}
                            />
                          ))}
                        <label
                          className={`cep-ca-dot relative flex cursor-pointer items-center justify-center p-0 ${
                            useBrandColors &&
                            ctaBgColor &&
                            !uniqueBrandColors.includes(ctaBgColor) &&
                            ctaBgColor !== brandSettings?.primary_colour &&
                            ctaBgColor !== brandSettings?.secondary_colour
                              ? "cep-on"
                              : ""
                          }`}
                          title="Custom"
                          style={{
                            background:
                              ctaBgColor &&
                              !uniqueBrandColors.includes(ctaBgColor) &&
                              ctaBgColor !== brandSettings?.primary_colour &&
                              ctaBgColor !== brandSettings?.secondary_colour
                                ? ctaBgColor
                                : "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                          }}
                        >
                          <input
                            type="color"
                            value={ctaBgColor || "#EC4899"}
                            className="absolute h-0 w-0 opacity-0"
                            onChange={(e) => {
                              setUseBrandColors(true);
                              handleCtaBgColorChange(e.target.value);
                              if (usePublicRenderer) setPublicPrimary(e.target.value);
                            }}
                            aria-label="Custom accent colour"
                          />
                        </label>
                      </div>
                    </div>

                    {!creative?.ai_html && (
                      <div className="cep-sec-stack-tight space-y-2">
                        <span className="cep-tog-lbl">Logo position</span>
                        <div className="cep-logo-pos-grid">
                          {(
                            [
                              { id: "top-left", label: "Top Left" },
                              { id: "top-right", label: "Top Right" },
                              { id: "bottom-left", label: "Bottom Left" },
                              { id: "bottom-right", label: "Bottom Right" },
                            ] as const
                          ).map((option) => (
                            <Button
                              key={option.id}
                              type="button"
                              variant={logoPosition === option.id ? "secondary" : "outline"}
                              size="sm"
                              className="h-8 text-[10px]"
                              disabled={!showLogo}
                              onClick={() => handleLogoPositionChange(option.id as any)}
                            >
                              {option.label}
                            </Button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={!showLogo || logoSize <= 0.5}
                            onClick={() => handleLogoSizeChange(logoSize - 0.1)}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                          <div className="flex-1 text-center text-xs font-medium tabular-nums text-[var(--cep-text)]">
                            {Math.round(logoSize * 100)}%
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={!showLogo || logoSize >= 2.0}
                            onClick={() => handleLogoSizeChange(logoSize + 0.1)}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {!isDraft && showAiHtmlMainPanel && creativeId && (
                      <div className="cep-adv-block">
                        <p className="text-[10px] leading-snug text-[var(--cep-text-2)]">
                          Adjust how large your logo appears on the post.
                        </p>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="cep-tog-lbl">Logo size (canvas)</span>
                            <span className="text-[10px] tabular-nums text-[var(--cep-text-2)]">
                              {aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ??
                                DEFAULT_AI_HTML_LOGO_SCALE_PCT}
                              %
                            </span>
                          </div>
                          <Slider
                            min={50}
                            max={150}
                            step={1}
                            value={[
                              aiHtmlLogoPrefsByCreative[creativeId]?.scalePct ??
                                DEFAULT_AI_HTML_LOGO_SCALE_PCT,
                            ]}
                            onValueChange={(vals) => {
                              const scalePct = vals[0] ?? DEFAULT_AI_HTML_LOGO_SCALE_PCT;
                              setAiHtmlLogoPrefsByCreative((prev) => ({
                                ...prev,
                                [creativeId]: { scalePct },
                              }));
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              </div>

              <div className={`cep-sec ${cepSecOpen.image ? "cep-open" : ""}`}>
                <div className="cep-sec-hdr">
                  <button
                    type="button"
                    className="cep-sec-hdr-toggle"
                    onClick={() => toggleCepSection("image")}
                  >
                    <div className="cep-sec-left">
                      <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                      <span className="cep-sec-title">Image</span>
                    </div>
                  </button>
                </div>
                <div className="cep-sec-body">
                  <div className="cep-sec-body-inner">
                  <div className="cep-sec-stack">
                    {activeImageSlot && (
                      <p className="text-[11px] font-medium text-[var(--cep-text)]">
                        Selecting for:{" "}
                        {activeImageSlot === "image"
                          ? "Main Image"
                          : activeImageSlot === "image_1"
                            ? "Before Image"
                            : activeImageSlot === "image_2"
                              ? "After Image"
                              : activeImageSlot === "background"
                                ? "Background Image"
                                : activeImageSlot === "image_a"
                                  ? templateImageSlots.templateId === "before_after"
                                    ? "Before Image"
                                    : templateImageSlots.templateId.includes("stacked")
                                      ? "Top Image"
                                      : "Left Image"
                                  : activeImageSlot === "image_b"
                                    ? templateImageSlots.templateId === "before_after"
                                      ? "After Image"
                                      : templateImageSlots.templateId.includes("stacked")
                                        ? "Bottom Image"
                                        : "Right Image"
                                    : "Image"}
                      </p>
                    )}
                    {!usePublicRenderer && (templateImageSlots.hasImageA || templateImageSlots.hasImageB) && (
                      <div className="cep-sec-stack-tight">
                        <span className="cep-tog-lbl">Image slot</span>
                        <div className="flex flex-wrap gap-1">
                          {templateImageSlots.hasBackground && (
                            <Button
                              type="button"
                              variant={activeImageSlot === "background" ? "default" : "outline"}
                              size="sm"
                              className="h-7 text-[10px]"
                              onClick={() =>
                                setActiveImageSlot(activeImageSlot === "background" ? null : "background")
                              }
                            >
                              Background
                            </Button>
                          )}
                          {templateImageSlots.hasImageA && (
                            <Button
                              type="button"
                              variant={activeImageSlot === "image_a" ? "default" : "outline"}
                              size="sm"
                              className="h-7 text-[10px]"
                              onClick={() =>
                                setActiveImageSlot(activeImageSlot === "image_a" ? null : "image_a")
                              }
                            >
                              {templateImageSlots.templateId === "before_after"
                                ? "Before"
                                : templateImageSlots.templateId.includes("stacked")
                                  ? "Top"
                                  : "Left"}
                            </Button>
                          )}
                          {templateImageSlots.hasImageB && (
                            <Button
                              type="button"
                              variant={activeImageSlot === "image_b" ? "default" : "outline"}
                              size="sm"
                              className="h-7 text-[10px]"
                              onClick={() =>
                                setActiveImageSlot(activeImageSlot === "image_b" ? null : "image_b")
                              }
                            >
                              {templateImageSlots.templateId === "before_after"
                                ? "After"
                                : templateImageSlots.templateId.includes("stacked")
                                  ? "Bottom"
                                  : "Right"}
                            </Button>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="cep-sec-stack-tight">
                      <span className="cep-tog-lbl">Upload</span>
                      <input
                        ref={imageUploadInputRef}
                        type="file"
                        accept="image/*"
                        className="cep-hidden-file-input"
                        disabled={uploadsLoading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUserImageUpload(file);
                          e.target.value = "";
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 w-full gap-2 text-[11px]"
                        disabled={uploadsLoading}
                        onClick={() => imageUploadInputRef.current?.click()}
                      >
                        {uploadsLoading ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Uploading…
                          </>
                        ) : (
                          <>
                            <Upload className="h-3.5 w-3.5" />
                            Upload image
                          </>
                        )}
                      </Button>
                    </div>

                    {brandDnaImages.length > 0 && (
                      <div className="cep-sec-stack-tight">
                        <span className="cep-tog-lbl">Brand photos</span>
                        <div className="cep-thumb-grid max-h-56 overflow-y-auto">
                          {brandDnaImages.map((url) => (
                            <button
                              key={url}
                              type="button"
                              onClick={() => handleBackgroundImageSelect(url)}
                              className="cep-tg group relative overflow-hidden p-0"
                              title="Use brand photo"
                            >
                              <img src={url} alt="" className="h-full w-full object-cover" />
                              <div className="absolute inset-0 bg-primary/10 opacity-0 transition-opacity group-hover:opacity-100" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {creative && getSVGTemplate(creative.layout_type) && (
                      <div className="mt-1 flex flex-col gap-2 border-t border-[var(--cep-border-light)] pt-3">
                        <Button
                          type="button"
                          onClick={handleAIRewriteText}
                          disabled={generatingText}
                          variant="outline"
                          size="sm"
                          className="h-8 w-full gap-2 text-[11px]"
                        >
                          {generatingText ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              Rewrite text
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          onClick={handleAIGenerateImage}
                          disabled={generatingImage}
                          variant="outline"
                          size="sm"
                          className="h-8 w-full gap-2 text-[11px]"
                        >
                          {generatingImage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Wand2 className="h-3.5 w-3.5" />
                              Generate image
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              </div>

              <div className={`cep-sec ${cepSecOpen.text ? "cep-open" : ""}`}>
                <div className="cep-sec-hdr">
                  <button
                    type="button"
                    className="cep-sec-hdr-toggle"
                    onClick={() => toggleCepSection("text")}
                  >
                    <div className="cep-sec-left">
                      <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                      <span className="cep-sec-title">Text</span>
                    </div>
                  </button>
                </div>
                <div className="cep-sec-body">
                  <div className="cep-sec-body-inner">
                  {showTextIntroBlock && !usePublicRenderer && !svgTextTemplate && (
                  <div className="cep-text-block">
                    <div className="cep-text-block-hdr">
                      <span className="cep-field-lbl">{toggledIntroFieldLabel}</span>
                    </div>
                    <textarea
                      className="cep-rp-ta"
                      rows={2}
                      value={introText}
                      onChange={(e) => {
                        if (isDraft) void ensureDraftCreated();
                        setIntroText(e.target.value);
                      }}
                    />
                  </div>
                  )}
                  {showTextHeaderBlock && (
                  <div className="cep-text-block">
                    <div className="cep-text-block-hdr">
                      <span className="cep-field-lbl">Header</span>
                      <div className="cep-text-block-hdr-actions">
                        {usePublicRenderer && (
                          <>
                            <TextColorPicker
                              value={headerColor}
                              onChange={handleHeaderColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowHeaderAI(!showHeaderAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && svgTextTemplate && creative &&
                          svgTextTemplate.editableText.some((t) => t.bind === "header_text") && (
                          <>
                            <TextColorPicker
                              value={headerColor}
                              onChange={handleHeaderColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => void handleEnhanceText("header")}
                                disabled={aiLoading === "header"}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && !svgTextTemplate && (
                          <>
                            <TextColorPicker
                              value={headerColor}
                              onChange={handleHeaderColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowHeaderAI(!showHeaderAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        <Switch
                          id="show-header"
                          checked={showHeader}
                          aria-label={showHeader ? "Hide headline on creative" : "Show headline on creative"}
                          onCheckedChange={(v) => {
                            if (isDraft) void ensureDraftCreated();
                            setShowHeader(v);
                          }}
                        />
                      </div>
                    </div>
                    <div className="cep-sec-stack">
                    {usePublicRenderer && (
                      <>
                        {creative && showHeaderAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={headerAIPrompt}
                              onChange={(e) => setHeaderAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("header")}
                                disabled={aiLoading === "header"}
                              >
                                {aiLoading === "header" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowHeaderAI(false);
                                  setHeaderAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <textarea
                          className="cep-rp-ta"
                          rows={3}
                          value={headerText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setHeaderText(e.target.value);
                          }}
                        />
                        <div className="cep-chip-row">
                          {(publicCampaign?.uiOptions?.[publicIndustry || ""]?.headline?.[
                            publicTemplateId || ""
                          ] || []).map((opt: string) => (
                            <button
                              key={opt}
                              type="button"
                              className="cep-chip"
                              onClick={() => setHeaderText(normalizePresetText(opt))}
                            >
                              {opt.replace(/\\n/g, " ")}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {!usePublicRenderer && svgTextTemplate && creative ? (
                      svgTextTemplate.editableText.some((t) => t.bind === "header_text") ? (
                        svgTextTemplate.editableText.map((entry) => {
                          if (entry.bind !== "header_text") return null;
                          const rawVal = (creative as Record<string, unknown>)[entry.bind];
                          const textValue =
                            rawVal === undefined || rawVal === null
                              ? entry.defaultValue
                              : String(rawVal);
                          return (
                            <div key={entry.id} className="cep-sec-stack-tight">
                              <textarea
                                className="cep-rp-ta"
                                rows={3}
                                value={textValue}
                                onChange={(e) =>
                                  void persistCreativeTextBind(entry.bind, e.target.value)
                                }
                              />
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] text-[var(--cep-text-2)]">
                          No headline field in this template.
                        </p>
                      )
                    ) : !usePublicRenderer && !svgTextTemplate ? (
                      <>
                        {creative && showHeaderAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={headerAIPrompt}
                              onChange={(e) => setHeaderAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("header")}
                                disabled={aiLoading === "header"}
                              >
                                {aiLoading === "header" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowHeaderAI(false);
                                  setHeaderAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <textarea
                          className="cep-rp-ta"
                          rows={3}
                          value={headerText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setHeaderText(e.target.value);
                          }}
                        />
                      </>
                    ) : null}
                  </div>
                  </div>
                  )}
                  {showTextDescriptionBlock && (
                  <div className="cep-text-block">
                    <div className="cep-text-block-hdr">
                      <span className="cep-field-lbl">Description</span>
                      <div className="cep-text-block-hdr-actions">
                        {usePublicRenderer && (
                          <>
                            <TextColorPicker
                              value={descriptionColor}
                              onChange={handleDescriptionColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowDescriptionAI(!showDescriptionAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && svgTextTemplate && creative &&
                          svgTextTemplate.editableText.some((t) => t.bind === "description_text") && (
                          <>
                            <TextColorPicker
                              value={descriptionColor}
                              onChange={handleDescriptionColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => void handleEnhanceText("description")}
                                disabled={aiLoading === "description"}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && !svgTextTemplate && (
                          <>
                            <TextColorPicker
                              value={descriptionColor}
                              onChange={handleDescriptionColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowDescriptionAI(!showDescriptionAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        <Switch
                          id="show-description"
                          checked={showDescription}
                          aria-label={
                            showDescription ? "Hide subheading on creative" : "Show subheading on creative"
                          }
                          onCheckedChange={(v) => {
                            if (isDraft) void ensureDraftCreated();
                            setShowDescription(v);
                          }}
                        />
                      </div>
                    </div>
                    <div className="cep-sec-stack">
                    {usePublicRenderer && (
                      <>
                        {creative && showDescriptionAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={descriptionAIPrompt}
                              onChange={(e) => setDescriptionAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("description")}
                                disabled={aiLoading === "description"}
                              >
                                {aiLoading === "description" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowDescriptionAI(false);
                                  setDescriptionAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <textarea
                          className="cep-rp-ta"
                          rows={3}
                          value={descriptionText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setDescriptionText(e.target.value);
                          }}
                        />
                        <div className="cep-chip-row">
                          {(publicCampaign?.uiOptions?.[publicIndustry || ""]?.subheading?.[
                            publicTemplateId || ""
                          ] || []).map((opt: string) => (
                            <button
                              key={opt}
                              type="button"
                              className="cep-chip"
                              onClick={() => setDescriptionText(normalizePresetText(opt))}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {!usePublicRenderer && svgTextTemplate && creative ? (
                      svgTextTemplate.editableText.some((t) => t.bind === "description_text") ? (
                        svgTextTemplate.editableText.map((entry) => {
                          if (entry.bind !== "description_text") return null;
                          const rawVal = (creative as Record<string, unknown>)[entry.bind];
                          const textValue =
                            rawVal === undefined || rawVal === null
                              ? entry.defaultValue
                              : String(rawVal);
                          return (
                            <div key={entry.id} className="cep-sec-stack-tight">
                              <textarea
                                className="cep-rp-ta"
                                rows={3}
                                value={textValue}
                                onChange={(e) =>
                                  void persistCreativeTextBind(entry.bind, e.target.value)
                                }
                              />
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] text-[var(--cep-text-2)]">
                          No subheading field in this template.
                        </p>
                      )
                    ) : !usePublicRenderer && !svgTextTemplate ? (
                      <>
                        {creative && showDescriptionAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={descriptionAIPrompt}
                              onChange={(e) => setDescriptionAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("description")}
                                disabled={aiLoading === "description"}
                              >
                                {aiLoading === "description" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowDescriptionAI(false);
                                  setDescriptionAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <textarea
                          className="cep-rp-ta"
                          rows={3}
                          value={descriptionText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setDescriptionText(e.target.value);
                          }}
                        />
                      </>
                    ) : null}
                  </div>
                  </div>
                  )}
                  {showTextCtaBlock && (
                  <div className="cep-text-block">
                    <div className="cep-text-block-hdr">
                      <span className="cep-field-lbl">Call To Action</span>
                      <div className="cep-text-block-hdr-actions">
                        {usePublicRenderer && (
                          <>
                            <TextColorPicker
                              value={ctaTextColor}
                              onChange={handleCtaTextColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowCtaAI(!showCtaAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && svgTextTemplate && creative &&
                          svgTextTemplate.editableText.some(
                            (t) => t.bind === "cta_text" || t.bind === "cta_message",
                          ) && (
                          <>
                            <TextColorPicker
                              value={ctaTextColor}
                              onChange={handleCtaTextColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative &&
                              svgTextTemplate.editableText.some((t) => t.bind === "cta_text") && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => void handleEnhanceText("cta")}
                                disabled={aiLoading === "cta"}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        {!usePublicRenderer && !svgTextTemplate && (
                          <>
                            <TextColorPicker
                              value={ctaTextColor}
                              onChange={handleCtaTextColorChange}
                              brandColors={uniqueBrandColors}
                            />
                            {creative && (
                              <button
                                type="button"
                                className="cep-gen-btn"
                                onClick={() => setShowCtaAI(!showCtaAI)}
                              >
                                Generate
                              </button>
                            )}
                          </>
                        )}
                        <Switch
                          id="show-cta"
                          checked={showCta}
                          aria-label={showCta ? "Hide CTA on creative" : "Show CTA on creative"}
                          onCheckedChange={(v) => {
                            if (isDraft) void ensureDraftCreated();
                            setShowCta(v);
                          }}
                        />
                      </div>
                    </div>
                    <div className="cep-sec-stack">
                    {usePublicRenderer && (
                      <>
                        {creative && showCtaAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={ctaAIPrompt}
                              onChange={(e) => setCtaAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("cta")}
                                disabled={aiLoading === "cta"}
                              >
                                {aiLoading === "cta" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowCtaAI(false);
                                  setCtaAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <input
                          className="cep-rp-inp"
                          value={ctaText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setCtaText(e.target.value);
                          }}
                        />
                        <div className="cep-chip-row">
                          {(publicCampaign?.uiOptions?.[publicIndustry || ""]?.cta?.[
                            publicTemplateId || ""
                          ] || []).map((opt: string) => (
                            <button
                              key={opt}
                              type="button"
                              className="cep-chip"
                              onClick={() => setCtaText(normalizePresetText(opt))}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {!usePublicRenderer && svgTextTemplate && creative ? (
                      svgTextTemplate.editableText.some(
                        (t) => t.bind === "cta_text" || t.bind === "cta_message",
                      ) ? (
                        svgTextTemplate.editableText.map((entry) => {
                          if (entry.bind !== "cta_text" && entry.bind !== "cta_message") return null;
                          const rawVal = (creative as Record<string, unknown>)[entry.bind];
                          const textValue =
                            rawVal === undefined || rawVal === null
                              ? entry.defaultValue
                              : String(rawVal);
                          return (
                            <div key={entry.id} className="cep-sec-stack-tight">
                              <textarea
                                className="cep-rp-ta"
                                rows={2}
                                value={textValue}
                                onChange={(e) =>
                                  void persistCreativeTextBind(entry.bind, e.target.value)
                                }
                              />
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] text-[var(--cep-text-2)]">
                          No CTA fields in this template.
                        </p>
                      )
                    ) : !usePublicRenderer && !svgTextTemplate ? (
                      <>
                        {creative && showCtaAI && (
                          <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                            <Input
                              placeholder="Optional instructions…"
                              value={ctaAIPrompt}
                              onChange={(e) => setCtaAIPrompt(e.target.value)}
                              className="cep-rp-inp h-8 text-[11px]"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 flex-1 text-[11px]"
                                onClick={() => void handleEnhanceText("cta")}
                                disabled={aiLoading === "cta"}
                              >
                                {aiLoading === "cta" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Generate"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setShowCtaAI(false);
                                  setCtaAIPrompt("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                        <input
                          className="cep-rp-inp"
                          value={ctaText}
                          onChange={(e) => {
                            if (isDraft) void ensureDraftCreated();
                            setCtaText(e.target.value);
                          }}
                        />
                      </>
                    ) : null}
                  </div>
                  </div>
                  )}
                  {toggledTextExtrasPanel}
                  </div>
                </div>
              </div>

              {svgTextTemplate && creative && svgExtraEditableEntries.length > 0 && (
                <div className={`cep-sec ${cepSecOpen.svgExtra ? "cep-open" : ""}`}>
                  <div className="cep-sec-hdr">
                    <button
                      type="button"
                      className="cep-sec-hdr-toggle"
                      onClick={() => toggleCepSection("svgExtra")}
                    >
                      <div className="cep-sec-left">
                        <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                        <span className="cep-sec-title">Additional on-image text</span>
                      </div>
                    </button>
                  </div>
                  <div className="cep-sec-body">
                    <div className="cep-sec-body-inner">
                    <div className="cep-sec-stack">
                      {svgExtraEditableEntries.map((entry) => {
                        const rawVal = (creative as Record<string, unknown>)[entry.bind];
                        const textValue =
                          rawVal === undefined || rawVal === null
                            ? entry.defaultValue
                            : String(rawVal);
                        return (
                          <div
                            key={entry.id}
                            className="cep-sec-stack-tight border-b border-[var(--cep-border-light)] pb-3 last:border-0"
                          >
                            <div className="cep-sec-toolbar">
                              <span className="cep-tog-lbl">{entry.label}</span>
                              <TextColorPicker
                                value={sanitizeColor(
                                  layerTextColorsMap[entry.id] || "#374151",
                                  "#374151",
                                )}
                                onChange={(c) => void persistLayerStyleTextColorForElement(entry.id, c)}
                                brandColors={uniqueBrandColors}
                              />
                            </div>
                            <textarea
                              className="cep-rp-ta"
                              rows={2}
                              value={textValue}
                              onChange={(e) =>
                                void persistCreativeTextBind(entry.bind, e.target.value)
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                    </div>
                  </div>
                </div>
              )}

              {creative && (
                <div className={`cep-sec ${cepSecOpen.cap ? "cep-open" : ""}`}>
                  <div className="cep-sec-hdr">
                    <button
                      type="button"
                      className="cep-sec-hdr-toggle"
                      onClick={() => toggleCepSection("cap")}
                    >
                      <div className="cep-sec-left">
                        <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                        <span className="cep-sec-title">Caption (Instagram)</span>
                      </div>
                    </button>
                  </div>
                  <div className="cep-sec-body">
                    <div className="cep-sec-body-inner">
                    <div className="cep-sec-stack">
                      <div className="cep-sec-toolbar">
                        <button
                          type="button"
                          className="cep-gen-btn"
                          onClick={() => setShowSocialCopyAI(!showSocialCopyAI)}
                        >
                          Generate
                        </button>
                      </div>
                      {showSocialCopyAI && (
                        <div className="space-y-2 rounded-md border border-[var(--cep-border-light)] bg-[var(--cep-c3)] p-2">
                          <Input
                            placeholder="Optional instructions…"
                            value={socialCopyAIPrompt}
                            onChange={(e) => setSocialCopyAIPrompt(e.target.value)}
                            className="cep-rp-inp h-8 text-[11px]"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              className="h-7 flex-1 text-[11px]"
                              onClick={() => handleEnhanceText("social_copy")}
                              disabled={aiLoading === "social_copy"}
                            >
                              {aiLoading === "social_copy" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Generate"
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => {
                                setShowSocialCopyAI(false);
                                setSocialCopyAIPrompt("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                      <textarea
                        id="social-copy"
                        className="cep-rp-ta"
                        rows={4}
                        value={socialCopyText}
                        onChange={(e) => setSocialCopyText(e.target.value)}
                        placeholder="Write a caption for this creative…"
                      />
                      <div className="flex justify-between text-[10px] text-[var(--cep-text-2)]">
                        <span>{socialCopyText.length} characters</span>
                        <span>Saved per creative</span>
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              )}

              <div className={`cep-sec ${cepSecOpen.layout ? "cep-open" : ""}`}>
                <div className="cep-sec-hdr">
                  <button
                    type="button"
                    className="cep-sec-hdr-toggle"
                    onClick={() => toggleCepSection("layout")}
                  >
                    <div className="cep-sec-left">
                      <ChevronDown className="cep-chevron h-3.5 w-3.5 shrink-0" />
                      <span className="cep-sec-title">Layout</span>
                    </div>
                  </button>
                </div>
                <div className="cep-sec-body">
                  <div className="cep-sec-body-inner">
                  <div className="cep-sec-stack space-y-2">
                    {!isDraft && toggledCanonical && toggledLayoutSwitcherFields && toggledMarkers && (
                      <ToggledLayoutSwitcher
                        currentLayout={toggledMarkers.layout}
                        theme={TOGGLED_THEME_MAP[toggledMarkers.theme]}
                        fieldsByLayout={toggledLayoutSwitcherFields}
                        onSelect={(layout) => void handleToggledLayoutSelect(layout)}
                        busy={layoutSwitchBusy}
                        sectionOpen={cepSecOpen.layout}
                      />
                    )}
                    {!isDraft && creative && !creative.ai_html && !toggledCanonical && layoutVariantOptions.length > 0 && (
                      <div>
                        <p className="cep-tog-lbl mb-2">Switch structure (saved to this creative).</p>
                        <div className="cep-lv-row">
                          {layoutVariantOptions.map((lt) => (
                            <button
                              key={lt}
                              type="button"
                              className={`cep-lv ${creative.layout_type === lt ? "cep-on" : ""}`}
                              onClick={() => void handleLayoutVariantSelect(lt)}
                              title={lt}
                              aria-label={`Layout ${lt}`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              </div>
              </div>
            </EditorOverlayPanel>
            </div>
          </div>
        </div>
      </div>
      {false && totalCreatives > 0 && footerItems.length > 0 && (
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

      <ExportProgressPanel
        visible={exportJob !== null}
        current={exportJob?.current ?? 0}
        total={exportJob?.total ?? 0}
        status={exportJob?.status ?? "running"}
        phase={exportJob?.phase}
        message={exportJob?.message}
        onDismiss={() => setExportJob(null)}
      />

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        creatives={campaignCreatives.length > 0 ? campaignCreatives : creative ? [creative] : []}
        onStartExport={handleStartExport}
        exportInProgress={exportJob?.status === "running"}
      />
    </AppLayout>
  );
}
