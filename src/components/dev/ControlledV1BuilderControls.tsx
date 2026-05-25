import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ControlledV1Family = "editorial-minimal" | "bold-promo" | "cool-girl";
export type ControlledV1Template = "float" | "bottom-strip" | "announcement" | "duo";
export type ControlledV1Mode = "auto" | "manual";

/** Default template when switching family in manual mode. */
export const TEMPLATE_BY_FAMILY: Record<ControlledV1Family, ControlledV1Template> = {
  "editorial-minimal": "float",
  "bold-promo": "float",
  "cool-girl": "float",
};

export function forcedVibeKeywordsForFamily(family: ControlledV1Family): string {
  if (family === "cool-girl") {
    return "cool indie expressive fun feminine playful trendy aesthetic moody pink";
  }
  if (family === "editorial-minimal") {
    return "editorial minimal clean light airy luxury soft neutral muted elegant";
  }
  return "bold promo offer direct strong vibrant energetic promotional loud confident";
}

function normalizeVibeTokens(input: string | string[] | null | undefined): string[] {
  if (!input) return [];
  const values = Array.isArray(input) ? input : [input];
  const tokens = values
    .flatMap((value) => value.split(/[,\n|/]+/g))
    .flatMap((value) => value.toLowerCase().replace(/[^a-z0-9\- ]+/g, " ").split(/\s+/g))
    .map((token) => token.trim())
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

/** Mirrors `layoutFamilyFromBrandVibeSlug` in post-v1/selectors.ts (Brand DNA presets). */
function layoutFamilyFromBrandVibeSlug(slug: string | null | undefined): ControlledV1Family | null {
  const s = typeof slug === "string" ? slug.trim().toLowerCase() : "";
  if (!s) return null;
  if (s === "clean_minimal") return "editorial-minimal";
  if (s === "bold_striking") return "bold-promo";
  if (s === "soft_feminine") return "cool-girl";
  return null;
}

function selectFamilyFromVibeTokens(vibeKeywords: string[]): ControlledV1Family {
  const kw = vibeKeywords.map((k) => k.toLowerCase());

  const editorialKeywords = [
    "editorial",
    "minimal",
    "clean",
    "light",
    "airy",
    "luxury",
    "soft",
    "neutral",
    "muted",
    "elegant",
    "fine",
    "quiet",
    "understated",
  ];
  const coolGirlKeywords = [
    "cool",
    "indie",
    "expressive",
    "fun",
    "feminine",
    "playful",
    "trendy",
    "aesthetic",
    "moody",
    "pink",
    "mauve",
    "burgundy",
    "girly",
    "soft-glam",
    "vintage",
  ];
  const boldPromoKeywords = [
    "bold",
    "promo",
    "offer",
    "direct",
    "strong",
    "vibrant",
    "energetic",
    "promotional",
    "loud",
    "confident",
    "urban",
    "graphic",
  ];

  const score = (keywords: string[]) =>
    kw.filter((k) => keywords.some((kw2) => k.includes(kw2))).length;

  const scores: Record<ControlledV1Family, number> = {
    "editorial-minimal": score(editorialKeywords),
    "cool-girl": score(coolGirlKeywords),
    "bold-promo": score(boldPromoKeywords),
  };

  const top = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]!;
  return (top[1]! > 0 ? top[0]! : "bold-promo") as ControlledV1Family;
}

function selectTemplateForAuto(options: { campaignPresetId?: string | null }): ControlledV1Template {
  const preset =
    typeof options.campaignPresetId === "string" ? options.campaignPresetId.trim() : "";
  if (preset === "slow_week_filler") {
    return "bottom-strip";
  }
  return "float";
}

export function computeAutoSelection(options: {
  vibeInput: string | string[] | null | undefined;
  campaignPresetId?: string | null;
  /** `brand_settings.brand_vibe` slug — wins over keyword tokens when set. */
  brandVibeSlug?: string | null;
}): {
  family: ControlledV1Family;
  template: ControlledV1Template;
  vibeKeywords: string[];
} {
  const vibeKeywords = normalizeVibeTokens(options.vibeInput);
  const fromSlug = layoutFamilyFromBrandVibeSlug(options.brandVibeSlug);
  const family = fromSlug ?? selectFamilyFromVibeTokens(vibeKeywords);
  const template = selectTemplateForAuto({ campaignPresetId: options.campaignPresetId });

  return { family, template, vibeKeywords };
}

interface ControlledV1BuilderControlsProps {
  vibeInput: string | string[] | null | undefined;
  campaignPresetId?: string | null;
  /** Matches edge function: slug drives family before keyword scoring. */
  brandVibeSlug?: string | null;
  mode: ControlledV1Mode;
  manualFamily: ControlledV1Family;
  manualTemplate: ControlledV1Template;
  onModeChange: (mode: ControlledV1Mode) => void;
  onManualFamilyChange: (family: ControlledV1Family) => void;
  onManualTemplateChange: (template: ControlledV1Template) => void;
}

export function ControlledV1BuilderControls({
  vibeInput,
  campaignPresetId,
  brandVibeSlug,
  mode,
  manualFamily,
  manualTemplate,
  onModeChange,
  onManualFamilyChange,
  onManualTemplateChange,
}: ControlledV1BuilderControlsProps) {
  const auto = useMemo(
    () => computeAutoSelection({ vibeInput, campaignPresetId, brandVibeSlug }),
    [vibeInput, campaignPresetId, brandVibeSlug],
  );

  const effectiveFamily = mode === "manual" ? manualFamily : auto.family;
  const effectiveTemplate = mode === "manual" ? manualTemplate : auto.template;

  return (
    <div className="space-y-3 rounded-md border p-3">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        Controlled V1 Builder
      </p>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="space-y-1">
          <p className="text-muted-foreground">Selected family</p>
          <Badge variant="secondary" className="text-[11px]">
            {effectiveFamily}
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-muted-foreground">Selected template</p>
          <Badge variant="secondary" className="text-[11px]">
            {effectiveTemplate}
          </Badge>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">Recipe preset</p>
        <p className="text-xs font-medium">{campaignPresetId || "—"}</p>
      </div>

      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">Vibe keywords</p>
        <div className="flex flex-wrap gap-1">
          {auto.vibeKeywords.length > 0 ? (
            auto.vibeKeywords.map((keyword) => (
              <Badge key={keyword} variant="outline" className="text-[10px] font-normal">
                {keyword}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">none</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="controlled-v1-auto-selection" className="text-sm">
          Auto selection
        </Label>
        <Switch
          id="controlled-v1-auto-selection"
          checked={mode === "auto"}
          onCheckedChange={(checked) => onModeChange(checked ? "auto" : "manual")}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-sm">Manual family</Label>
        <Select
          value={manualFamily}
          disabled={mode === "auto"}
          onValueChange={(value) => {
            const family = value as ControlledV1Family;
            onManualFamilyChange(family);
            onManualTemplateChange(TEMPLATE_BY_FAMILY[family]);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select family" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="editorial-minimal">editorial-minimal</SelectItem>
            <SelectItem value="bold-promo">bold-promo</SelectItem>
            <SelectItem value="cool-girl">cool-girl</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-sm">Manual template</Label>
        <Select
          value={manualTemplate}
          disabled={mode === "auto"}
          onValueChange={(value) => {
            const template = value as ControlledV1Template;
            onManualTemplateChange(template);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select template" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="float">float</SelectItem>
            <SelectItem value="bottom-strip">bottom-strip</SelectItem>
            <SelectItem value="announcement">announcement</SelectItem>
            <SelectItem value="duo">duo</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
