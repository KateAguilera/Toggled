import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const LAYOUT_FAMILIES = ["editorial-minimal", "cool-girl", "bold-promo"] as const;
const LAYOUT_TEMPLATES = ["float", "bottom-strip", "announcement", "duo"] as const;

export type LayoutFamily = (typeof LAYOUT_FAMILIES)[number];
export type LayoutTemplate = (typeof LAYOUT_TEMPLATES)[number];

export type SlotKey = `${LayoutFamily}:${LayoutTemplate}`;

type SlotState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; html: string }
  | { status: "error"; message: string };

const VIBE_PRESETS: Record<string, string> = {
  "editorial-minimal": "clean minimal elegant luxury understated editorial",
  "cool-girl": "soft feminine playful aesthetic trendy moody cool",
  "bold-promo": "bold promotional energetic vibrant confident graphic urban",
};

const DEFAULT_PRIMARY = "#EC4899";
const DEFAULT_SECONDARY = "#FBCFE8";
const DEFAULT_FONT = "DM Sans";
const DEFAULT_VIBE_KEY: keyof typeof VIBE_PRESETS = "cool-girl";
const DEFAULT_BUSINESS = "Pink Palette Nail Studio";

/** Default stock image (portrait ~4:5) for hero slots when “Hero preview image” is on. */
const DEFAULT_HERO_PREVIEW_URL =
  "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1080&h=1350&q=80";

function buildSlots(): { family: LayoutFamily; template: LayoutTemplate; key: SlotKey }[] {
  return LAYOUT_FAMILIES.flatMap((family) =>
    LAYOUT_TEMPLATES.map((template) => ({ family, template, key: `${family}:${template}` as SlotKey })),
  );
}

const SLOTS = buildSlots();

const CONCURRENCY = 4;

/** Viewport box for each preview (full art is 1080×1350; scale fits inside this box). */
const PREVIEW_WIDTH_PX = 200;
const PREVIEW_HEIGHT_PX = Math.round((PREVIEW_WIDTH_PX * 1350) / 1080);
const PREVIEW_SCALE = PREVIEW_WIDTH_PX / 1080;

type Controls = {
  primary: string;
  secondary: string;
  font: string;
  vibeKey: keyof typeof VIBE_PRESETS;
  businessName: string;
  /** When true, requests include `preview_photo_url` so V1 templates fill the hero photo slot. */
  useHeroPreviewImage: boolean;
  /** Used when `useHeroPreviewImage`; if empty after trim, `DEFAULT_HERO_PREVIEW_URL` is sent. */
  heroPreviewImageUrl: string;
};

function controlsToBrandProfile(c: Controls) {
  return {
    name: c.businessName.trim() || DEFAULT_BUSINESS,
    primary_color: c.primary,
    secondary_color: c.secondary,
    accent_color: c.primary,
    font_preference: c.font,
    brand_vibe: VIBE_PRESETS[c.vibeKey] ?? VIBE_PRESETS[DEFAULT_VIBE_KEY],
    tone: "friendly",
  };
}

function controlsToCampaignData(c: Controls) {
  const name = c.businessName.trim() || DEFAULT_BUSINESS;
  return {
    campaign_name: `${name} — preview`,
    campaign_type: "admin_preview",
    headline: "Book your glow-up",
    subheading: "Soft gel, nail art, and quiet luxury in one visit.",
    cta_text: "Book now",
  };
}

export function AdminTemplatesTab() {
  const [controls, setControls] = useState<Controls>({
    primary: DEFAULT_PRIMARY,
    secondary: DEFAULT_SECONDARY,
    font: DEFAULT_FONT,
    vibeKey: DEFAULT_VIBE_KEY,
    businessName: DEFAULT_BUSINESS,
    useHeroPreviewImage: false,
    heroPreviewImageUrl: DEFAULT_HERO_PREVIEW_URL,
  });

  const [slots, setSlots] = useState<Record<SlotKey, SlotState>>(() =>
    Object.fromEntries(SLOTS.map((s) => [s.key, { status: "loading" } as SlotState])) as Record<
      SlotKey,
      SlotState
    >,
  );

  const [modal, setModal] = useState<{ title: string; html: string } | null>(null);
  const runIdRef = useRef(0);

  const renderOne = useCallback(
    async (slot: (typeof SLOTS)[number], controlsSnapshot: Controls, runId: number) => {
      const brandProfile = controlsToBrandProfile(controlsSnapshot);
      const campaignData = controlsToCampaignData(controlsSnapshot);

      const heroUrlForPreview =
        controlsSnapshot.useHeroPreviewImage
          ? (controlsSnapshot.heroPreviewImageUrl.trim() || DEFAULT_HERO_PREVIEW_URL)
          : "";

      const body: Record<string, unknown> = {
        brandProfile,
        campaignData,
        postNumber: 1,
        totalPosts: 1,
        layout_family: slot.family,
        layout_template: slot.template,
        layout_type: `${slot.family} ${slot.template} admin preview`,
        creative_direction: "Bright, minimal product-forward layout for social feed.",
        ...(heroUrlForPreview ? { preview_photo_url: heroUrlForPreview } : {}),
      };

      const { data, error } = await supabase.functions.invoke<{ success?: boolean; html?: string; error?: string }>(
        "generate-creative-ai",
        { body },
      );

      if (runId !== runIdRef.current) return;

      if (error) {
        setSlots((prev) => ({
          ...prev,
          [slot.key]: { status: "error", message: error.message || "Request failed" },
        }));
        return;
      }

      if (!data?.success || typeof data.html !== "string") {
        setSlots((prev) => ({
          ...prev,
          [slot.key]: {
            status: "error",
            message: typeof data?.error === "string" ? data.error : "No HTML in response",
          },
        }));
        return;
      }

      setSlots((prev) => ({
        ...prev,
        [slot.key]: { status: "ok", html: data.html },
      }));
    },
    [],
  );

  const runAll = useCallback(
    (controlsSnapshot: Controls) => {
      const runId = ++runIdRef.current;
      setSlots(
        Object.fromEntries(SLOTS.map((s) => [s.key, { status: "loading" } as SlotState])) as Record<
          SlotKey,
          SlotState
        >,
      );

      const cursor = { i: 0 };
      const nextIndex = () => {
        if (cursor.i >= SLOTS.length) return null;
        const idx = cursor.i;
        cursor.i += 1;
        return idx;
      };

      const worker = async () => {
        while (true) {
          const idx = nextIndex();
          if (idx === null) break;
          const slot = SLOTS[idx]!;
          await renderOne(slot, controlsSnapshot, runId);
        }
      };

      void Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    },
    [renderOne],
  );

  useEffect(() => {
    runAll(controls);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load with default controls only
  }, []);

  const handleRerenderAll = () => {
    runAll(controls);
  };

  const handleRetry = (key: SlotKey) => {
    const slot = SLOTS.find((s) => s.key === key);
    if (!slot) return;
    setSlots((prev) => ({ ...prev, [key]: { status: "loading" } }));
    const runId = runIdRef.current;
    void renderOne(slot, controls, runId);
  };

  const card = (slot: (typeof SLOTS)[number]) => {
    const state = slots[slot.key];
    return (
      <button
        type="button"
        key={slot.key}
        className="group flex w-full max-w-[220px] mx-auto flex-col gap-2 text-left rounded-lg border border-border bg-card p-2 hover:border-primary/40 transition-colors disabled:opacity-60"
        onClick={() => {
          if (state?.status === "ok") {
            setModal({
              title: `${slot.family} / ${slot.template}`,
              html: state.html,
            });
          }
        }}
        disabled={state?.status !== "ok"}
      >
        <div
          className="relative mx-auto overflow-hidden rounded-md bg-muted shrink-0"
          style={{ width: PREVIEW_WIDTH_PX, height: PREVIEW_HEIGHT_PX }}
        >
          <div
            className="origin-top-left bg-white"
            style={{
              width: 1080,
              height: 1350,
              transform: `scale(${PREVIEW_SCALE})`,
            }}
          >
            {state?.status === "loading" && (
              <div className="flex h-full w-full items-center justify-center bg-muted/80">
                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
              </div>
            )}
            {state?.status === "error" && (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-destructive/5 p-4 text-center">
                <AlertCircle className="h-8 w-8 text-destructive" />
                <p className="text-xs text-destructive line-clamp-3">{state.message}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRetry(slot.key);
                  }}
                >
                  Retry
                </Button>
              </div>
            )}
            {state?.status === "ok" && (
              <iframe
                title={`Preview ${slot.key}`}
                className="pointer-events-none h-[1350px] w-[1080px] border-0"
                sandbox="allow-same-origin"
                srcDoc={state.html}
              />
            )}
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground font-medium">
          {slot.family}
          <span className="text-border"> · </span>
          {slot.template}
        </p>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 md:p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Looking for the six toggled. feed layouts?</h2>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl leading-relaxed">
            This tab calls the <span className="font-mono text-xs">generate-creative-ai</span> edge function (V1 HTML families: editorial-minimal,
            cool-girl, bold-promo). The Hero / Split / Typography / Moodboard / Promo / Quote layouts you ship in the product are{" "}
            <strong className="text-foreground font-medium">React components</strong> on the{" "}
            <span className="font-medium text-foreground">toggled. layouts</span> admin tab (and in-app{" "}
            <span className="font-mono text-xs">/feed-preview</span>).
          </p>
        </div>
        <Button type="button" variant="default" size="sm" asChild>
          <Link to="/admin?tab=feed-preview">Open toggled. layouts (6 React templates)</Link>
        </Button>
      </div>

      <div>
        <h2 className="text-lg font-semibold tracking-tight mb-1">AI creative previews (V1)</h2>
        <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
          Live HTML from the edge function — useful for QA of V1 families, not the in-app toggled. template deck.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card/50 p-4 flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="admin-primary">Primary</Label>
          <div className="flex gap-2">
            <Input
              id="admin-primary"
              type="color"
              className="h-9 w-14 cursor-pointer p-1"
              value={controls.primary}
              onChange={(e) => setControls((c) => ({ ...c, primary: e.target.value }))}
            />
            <Input
              className="w-28 font-mono text-xs"
              value={controls.primary}
              onChange={(e) => setControls((c) => ({ ...c, primary: e.target.value }))}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-secondary">Secondary</Label>
          <div className="flex gap-2">
            <Input
              id="admin-secondary"
              type="color"
              className="h-9 w-14 cursor-pointer p-1"
              value={controls.secondary}
              onChange={(e) => setControls((c) => ({ ...c, secondary: e.target.value }))}
            />
            <Input
              className="w-28 font-mono text-xs"
              value={controls.secondary}
              onChange={(e) => setControls((c) => ({ ...c, secondary: e.target.value }))}
            />
          </div>
        </div>
        <div className="space-y-2 min-w-[160px]">
          <Label>Font</Label>
          <Select value={controls.font} onValueChange={(font) => setControls((c) => ({ ...c, font }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["DM Sans", "Inter", "Playfair Display", "Montserrat", "Lora", "Space Grotesk"].map((f) => (
                <SelectItem key={f} value={f}>
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 min-w-[200px]">
          <Label>Vibe preset</Label>
          <Select
            value={controls.vibeKey}
            onValueChange={(v) =>
              setControls((c) => ({ ...c, vibeKey: v as keyof typeof VIBE_PRESETS }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="editorial-minimal">Editorial minimal</SelectItem>
              <SelectItem value="cool-girl">Cool girl</SelectItem>
              <SelectItem value="bold-promo">Bold promo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 flex-1 min-w-[200px]">
          <Label htmlFor="admin-business">Business name</Label>
          <Input
            id="admin-business"
            value={controls.businessName}
            onChange={(e) => setControls((c) => ({ ...c, businessName: e.target.value }))}
            placeholder="Brand name"
          />
        </div>
        <div className="flex flex-col gap-2 border-l border-border pl-4 min-w-[220px]">
          <div className="flex items-center gap-3">
            <Switch
              id="admin-hero-preview"
              checked={controls.useHeroPreviewImage}
              onCheckedChange={(checked) => setControls((c) => ({ ...c, useHeroPreviewImage: checked }))}
            />
            <Label htmlFor="admin-hero-preview" className="cursor-pointer text-sm font-normal leading-snug">
              Hero preview image
            </Label>
          </div>
          <p className="text-xs text-muted-foreground max-w-xs">
            Fills template hero slots (same as workspace recipe photos). Use Re-render all after changing the URL.
          </p>
          {controls.useHeroPreviewImage && (
            <div className="space-y-1">
              <Label htmlFor="admin-hero-url" className="text-xs">
                Image URL (https)
              </Label>
              <Input
                id="admin-hero-url"
                className="font-mono text-xs h-8"
                value={controls.heroPreviewImageUrl}
                onChange={(e) => setControls((c) => ({ ...c, heroPreviewImageUrl: e.target.value }))}
                placeholder={DEFAULT_HERO_PREVIEW_URL}
              />
            </div>
          )}
        </div>
        <Button type="button" onClick={handleRerenderAll} className="shrink-0">
          <RefreshCw className="h-4 w-4 mr-2" />
          Re-render all
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {LAYOUT_FAMILIES.map((family) => (
          <div key={family} className="space-y-4 min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground border-b border-border pb-2">
              {family}
            </h2>
            <div className="flex flex-col gap-6">
              {LAYOUT_TEMPLATES.map((template) => {
                const slot = SLOTS.find((s) => s.family === family && s.template === template)!;
                return card(slot);
              })}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={modal !== null} onOpenChange={(open) => !open && setModal(null)}>
        <DialogContent className="max-w-5xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle className="font-mono text-sm">{modal?.title}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 bg-muted p-4 overflow-auto flex items-start justify-center">
            {modal && (
              <iframe
                title="Full preview"
                className="w-[1080px] max-w-full border-0 bg-white shadow-lg"
                style={{ height: "1350px", maxHeight: "calc(90vh - 6rem)" }}
                sandbox="allow-same-origin"
                srcDoc={modal.html}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
