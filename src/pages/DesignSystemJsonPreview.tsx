import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { CreativeRenderer } from '@/components/CreativeRenderer/CreativeRenderer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  loadPublicCampaignDefinition,
  loadPublicTemplateJson,
  loadAllTemplateOverrides,
  getTemplateOverride,
  setTemplateOverrideCache,
  clearAllTemplateCaches,
} from '@/campaigns/publicCampaigns';
import { supabase } from '@/integrations/supabase/client';
import {
  applySnap,
  deleteNodeById,
  findNodeById,
  updateNodeById,
  type TemplateNode,
} from '@/utils/templateJsonEditor';
import type { PublicCampaignDefinition, PublicCampaignTemplate } from '@/types/publicCampaign';
import { Copy, Download, Image, Layers, Loader2, Redo2, Save, Square, Trash2, Type, Undo2 } from 'lucide-react';
import { FitToViewport } from '@/components/FitToViewport';

type RenderFields = Record<string, string | undefined>;

type JsonLayer = TemplateNode;

type OverlayVariant = {
  layers: JsonLayer[];
};

type PublicTemplateJson = {
  schemaVersion: 1;
  id: string;
  name: string;
  format: 'post' | 'story';
  size: string;
  canvasWidth: number;
  canvasHeight: number;
  templateVersion?: number;
  defaults?: {
    lockedLayout?: boolean;
    textEditable?: boolean;
  };
  vibe?: {
    id?: string;
    tokens?: Record<string, string>;
  };
  sampleFields?: Record<string, string>;
  layers: JsonLayer[];
  overlays?: {
    variants: Record<string, OverlayVariant>;
  };
};

const SAMPLE_IMAGES = {
  image: '/Campaigns/new-client-starter/assets/nails/images/nails_bg_01.jpg',
  image_1: '/Campaigns/new-client-starter/assets/nails/images/nails_bg_02.jpg',
  image_2: '/Campaigns/new-client-starter/assets/nails/images/nails_bg_03.jpg',
  image_3: '/Campaigns/new-client-starter/assets/nails/images/nails_bg_01.jpg',
};

const DEFAULT_FIELDS = {
  headline: 'NEW CLIENT ENERGY',
  subheading: '20% off your first visit',
  text_1: 'Acrylics • Gel • Nail Art',
  cta: 'BOOK NOW',
};

const MAX_HISTORY = 20;

const cloneTemplateJson = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const SAVE_KEY_PREFIX = 'ejp-design-preview-v4:';

function getSavedLayout(templateId: string): PublicTemplateJson | null {
  // First check DB override cache (populated by loadAllTemplateOverrides)
  const dbOverride = getTemplateOverride<PublicTemplateJson>(templateId);
  if (dbOverride) return dbOverride;
  // Fall back to localStorage
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${templateId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLayoutToLocalStorage(templateId: string, json: PublicTemplateJson) {
  try {
    localStorage.setItem(`${SAVE_KEY_PREFIX}${templateId}`, JSON.stringify(json));
  } catch {
    // quota exceeded — silently ignore
  }
}

/** Persist template JSON to Supabase and update the in-memory cache. */
async function saveLayoutToBackend(templateId: string, json: PublicTemplateJson): Promise<boolean> {
  try {
    const { error } = await (supabase as any)
      .from('template_layout_overrides')
      .upsert(
        {
          template_id: templateId,
          template_json: json,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'template_id' },
      );
    if (error) {
      console.error('[DesignSystemJsonPreview] Backend save failed:', error);
      return false;
    }
    // Update the in-memory override cache so other components see the change
    setTemplateOverrideCache(templateId, json);
    return true;
  } catch (e) {
    console.error('[DesignSystemJsonPreview] Backend save failed:', e);
    return false;
  }
}

/** Save to both localStorage (instant fallback) and backend (persistent). */
function saveLayout(templateId: string, json: PublicTemplateJson) {
  saveLayoutToLocalStorage(templateId, json);
  // Fire-and-forget backend save (don't block UI)
  saveLayoutToBackend(templateId, json);
}

function clearSavedLayout(templateId: string) {
  try {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${templateId}`);
  } catch {
    // ignore
  }
}

const buildImageProps = (template: PublicCampaignTemplate) => {
  if (template.fields?.includes('image_3')) {
    return {
      image: undefined,
      image_1: SAMPLE_IMAGES.image_1,
      image_2: SAMPLE_IMAGES.image_2,
      image_3: SAMPLE_IMAGES.image_3,
    };
  }
  if (template.fields?.includes('image_1')) {
    return {
      image: undefined,
      image_1: SAMPLE_IMAGES.image_1,
      image_2: SAMPLE_IMAGES.image_2,
      image_3: undefined,
    };
  }
  return {
    image: SAMPLE_IMAGES.image,
    image_1: undefined,
    image_2: undefined,
    image_3: undefined,
  };
};

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (full.length !== 6) return null;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return [r, g, b];
}

function applyTokensDeep(value: any, tokens: Record<string, string>): any {
  if (typeof value === 'string') {
    return value.replace(/\{\{\s*([a-zA-Z0-9_.:-]+)\s*\}\}/g, (_m, key) => {
      return tokens[key] ?? `{{${key}}}`;
    });
  }
  if (Array.isArray(value)) return value.map((v) => applyTokensDeep(v, tokens));
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    Object.entries(value).forEach(([k, v]) => {
      out[k] = applyTokensDeep(v, tokens);
    });
    return out;
  }
  return value;
}

function applyLayerDefaults(layer: JsonLayer, defaults?: PublicTemplateJson['defaults']): JsonLayer {
  const next = { ...layer };
  if (typeof next.lockedLayout === 'undefined' && defaults?.lockedLayout !== undefined) {
    next.lockedLayout = defaults.lockedLayout;
  }
  if (typeof next.editable === 'undefined') {
    next.editable = next.type === 'text' ? defaults?.textEditable ?? true : false;
  }
  return next;
}

const flattenLayerTree = (layers: JsonLayer[] = []): JsonLayer[] => {
  const flattened: JsonLayer[] = [];
  layers.forEach((layer) => {
    flattened.push(layer);
    if (Array.isArray(layer.children) && layer.children.length) {
      flattened.push(...flattenLayerTree(layer.children));
    }
  });
  return flattened;
};

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
};

export default function DesignSystemJsonPreview() {
  const { toast } = useToast();
  const [campaign, setCampaign] = useState<PublicCampaignDefinition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [templateJson, setTemplateJson] = useState<PublicTemplateJson | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [overlayVariant, setOverlayVariant] = useState<string>('none');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [gridSize, setGridSize] = useState(4);
  const [historyState, setHistoryState] = useState<{ stack: PublicTemplateJson[]; index: number }>({
    stack: [],
    index: -1,
  });
  const [previewScale, setPreviewScale] = useState(1);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    layerId: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    wasAlreadySelected: boolean;
  } | null>(null);

  const latestTemplateRef = useRef<PublicTemplateJson | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const editableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    // Bust all in-memory caches so we always pick up the latest files from disk
    clearAllTemplateCaches();
    // Load DB overrides first, then the campaign definition
    loadAllTemplateOverrides()
      .then(() => loadPublicCampaignDefinition('design-system'))
      .then((def) => {
        if (!cancelled) setCampaign(def);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || 'Failed to load design-system campaign.json');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const templates = useMemo(() => campaign?.templates ?? [], [campaign]);
  const availableTemplates = useMemo(() => templates.filter((template) => template.layoutFile && !(template as any).hidden), [templates]);
  const selectedTemplate = useMemo(
    () => availableTemplates.find((template) => template.id === selectedTemplateId) ?? availableTemplates[0],
    [availableTemplates, selectedTemplateId],
  );

  useEffect(() => {
    if (!selectedTemplateId && availableTemplates.length) {
      setSelectedTemplateId(availableTemplates[0].id);
    }
  }, [availableTemplates, selectedTemplateId]);

  useEffect(() => {
    if (!campaign || !selectedTemplate?.layoutFile) return;

    // Auto-save the CURRENT template before switching to the new one
    // so that edits are never lost.
    if (templateJson) {
      saveLayout(templateJson.id, templateJson);
    }

    let cancelled = false;
    const url = `/Campaigns/${campaign.id}/${selectedTemplate.layoutFile}`;
    setTemplateLoading(true);
    setTemplateError(null);
    loadPublicTemplateJson<PublicTemplateJson>(url)
      .then((json) => {
        if (cancelled) return;
        // Check DB override cache / localStorage for a saved version
        const saved = getSavedLayout(json.id);
        // Only discard a saved version when the on-disk file has been
        // intentionally redesigned (templateVersion bumped). User edits
        // (including layer deletions) are always preserved.
        const diskRedesigned = saved && (json.templateVersion ?? 1) !== (saved.templateVersion ?? 1);
        const fresh = cloneTemplateJson(diskRedesigned ? json : (saved ?? json));
        // sampleFields is preview metadata — always use the canonical version from the static file
        fresh.sampleFields = json.sampleFields;
        setTemplateJson(fresh);
        latestTemplateRef.current = fresh;
        setHistoryState({ stack: [cloneTemplateJson(fresh)], index: 0 });
        setSelectedId(null);
        setHoveredId(null);
        const variantKeys = Object.keys(fresh.overlays?.variants ?? {});
        if (variantKeys.includes('none')) {
          setOverlayVariant('none');
        } else if (variantKeys.length) {
          setOverlayVariant(variantKeys[0]);
        } else {
          setOverlayVariant('none');
        }
      })
      .catch((e) => {
        if (!cancelled) setTemplateError(e?.message || 'Failed to load template JSON');
      })
      .finally(() => {
        if (!cancelled) setTemplateLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [campaign, selectedTemplate]);

  useEffect(() => {
    if (templateJson) {
      latestTemplateRef.current = templateJson;
    }
  }, [templateJson]);

  const primary = campaign?.uiOptions?.shared?.primary?.[0] ?? '#111111';

  const overlayOptions = useMemo(() => {
    if (!templateJson?.overlays?.variants) return ['none'];
    const keys = Object.keys(templateJson.overlays.variants);
    return keys.includes('none') ? keys : ['none', ...keys];
  }, [templateJson]);

  const pushHistory = useCallback((snapshot: PublicTemplateJson) => {
    setHistoryState((prev) => {
      const trimmed = prev.stack.slice(0, prev.index + 1);
      const cloned = cloneTemplateJson(snapshot);
      const last = trimmed[trimmed.length - 1];
      if (last && JSON.stringify(last) === JSON.stringify(cloned)) {
        return prev;
      }
      let nextStack = [...trimmed, cloned];
      if (nextStack.length > MAX_HISTORY) {
        nextStack = nextStack.slice(nextStack.length - MAX_HISTORY);
      }
      return { stack: nextStack, index: nextStack.length - 1 };
    });
  }, []);

  const canUndo = historyState.index > 0;
  const canRedo = historyState.index >= 0 && historyState.index < historyState.stack.length - 1;

  const undo = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index <= 0) return prev;
      const nextIndex = prev.index - 1;
      const snapshot = prev.stack[nextIndex];
      setTemplateJson(cloneTemplateJson(snapshot));
      return { ...prev, index: nextIndex };
    });
  }, []);

  const redo = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index < 0 || prev.index >= prev.stack.length - 1) return prev;
      const nextIndex = prev.index + 1;
      const snapshot = prev.stack[nextIndex];
      setTemplateJson(cloneTemplateJson(snapshot));
      return { ...prev, index: nextIndex };
    });
  }, []);

  const scheduleNudgeCommit = useCallback(() => {
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = window.setTimeout(() => {
      if (latestTemplateRef.current) pushHistory(latestTemplateRef.current);
      nudgeTimerRef.current = null;
    }, 300);
  }, [pushHistory]);

  const commitHistory = useCallback(() => {
    if (latestTemplateRef.current) pushHistory(latestTemplateRef.current);
  }, [pushHistory]);

  const updateSelectedLayer = useCallback(
    (patch: Partial<JsonLayer>, commit = false) => {
      if (!selectedId) return;
      setTemplateJson((prev) => {
        if (!prev) return prev;
        const next = updateNodeById(prev, selectedId, patch);
        if (commit) {
          pushHistory(next);
        }
        return next;
      });
    },
    [selectedId, pushHistory],
  );

  const deleteSelectedLayer = useCallback(() => {
    if (!selectedId || !templateJson) return;
    const next = deleteNodeById(templateJson, selectedId);
    setTemplateJson(next);
    pushHistory(next);
    setSelectedId(null);
  }, [selectedId, templateJson, pushHistory]);

  const selectedLayer = useMemo(
    () => (templateJson && selectedId ? findNodeById(templateJson, selectedId) : null),
    [templateJson, selectedId],
  );

  const { image, image_1, image_2, image_3 } = selectedTemplate ? buildImageProps(selectedTemplate) : {};

  const effectiveFields = useMemo<RenderFields>(
    () => ({
      headline: templateJson?.sampleFields?.headline ?? DEFAULT_FIELDS.headline,
      subheading: templateJson?.sampleFields?.subheading ?? DEFAULT_FIELDS.subheading,
      cta: templateJson?.sampleFields?.cta ?? DEFAULT_FIELDS.cta,
      text_1: templateJson?.sampleFields?.text_1 ?? DEFAULT_FIELDS.text_1,
    }),
    [templateJson],
  );

  const creative = useMemo(
    () => ({
      id: 'public-preview',
      layout_type: `public:${campaign?.id ?? 'design-system'}:${selectedTemplate?.id ?? 'unknown'}`,
      background_image_url: image ?? null,
      header_text: effectiveFields.headline ?? '',
      description_text: effectiveFields.subheading ?? '',
      cta_text: effectiveFields.cta ?? '',
      content_text: effectiveFields.text_1 ?? '',
      show_header: true,
      show_description: true,
      show_cta: true,
      show_logo: false,
      brand_logo_url: null,
      cta_bg_color: primary,
      header_color: null,
      description_color: null,
      cta_text_color: null,
      header_font_size: null,
      description_font_size: null,
      cta_font_size: null,
      font_family: null,
      overlay_pack: 'none',
      background_variants: {
        image_1: image_1 ?? null,
        image_2: image_2 ?? null,
        image_3: image_3 ?? null,
      },
    }),
    [campaign?.id, selectedTemplate?.id, image, image_1, image_2, image_3, effectiveFields, primary],
  );

  const resolvedTemplate = useMemo(() => {
    if (!templateJson) return null;
    const rgb = hexToRgbTuple(primary);
    const primaryRgb = rgb ? `${rgb[0]},${rgb[1]},${rgb[2]}` : '0,0,0';
    const tokens: Record<string, string> = {
      primary,
      primaryRgb,
      ...(templateJson.vibe?.tokens ?? {}),
    };
    const baseLayers = applyTokensDeep(
      templateJson.layers.map((layer) => applyLayerDefaults(layer, templateJson.defaults)),
      tokens,
    );
    const overlayLayers =
      overlayVariant && templateJson.overlays?.variants?.[overlayVariant]
        ? applyTokensDeep(
            templateJson.overlays.variants[overlayVariant].layers.map((layer) =>
              applyLayerDefaults(layer, templateJson.defaults),
            ),
            tokens,
          )
        : [];
    return {
      id: templateJson.id,
      name: templateJson.name,
      aspectRatio: templateJson.size as any,
      description: '',
      canvasWidth: templateJson.canvasWidth,
      canvasHeight: templateJson.canvasHeight,
      templateVersion: 'v1' as const,
      layers: [...baseLayers, ...overlayLayers],
    };
  }, [templateJson, primary, overlayVariant]);

  const handleScaleChange = useCallback((s: number) => {
    setPreviewScale(s);
  }, []);

  const handleDownloadJson = useCallback(() => {
    if (!templateJson) return;
    const blob = new Blob([JSON.stringify(templateJson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${templateJson.id ?? 'template'}.template.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'JSON downloaded' });
  }, [templateJson, toast]);

  const handleCopyJson = useCallback(async () => {
    if (!templateJson) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(templateJson, null, 2));
      toast({ title: 'Copied JSON to clipboard' });
    } catch (err) {
      toast({ title: 'Failed to copy JSON', description: String(err) });
    }
  }, [templateJson, toast]);

  const [backendSaving, setBackendSaving] = useState(false);

  const handleSaveLayout = useCallback(async () => {
    if (!templateJson) return;
    // Save to localStorage instantly
    saveLayoutToLocalStorage(templateJson.id, templateJson);
    // Save to backend
    setBackendSaving(true);
    const success = await saveLayoutToBackend(templateJson.id, templateJson);
    setBackendSaving(false);
    if (success) {
      toast({ title: 'Layout saved', description: 'Your edits are saved to the backend.' });
    } else {
      toast({
        title: 'Saved locally',
        description: 'Saved to browser but backend save failed. Try again.',
        variant: 'destructive',
      });
    }
  }, [templateJson, toast]);

  const handleClearSaved = useCallback(async () => {
    if (!templateJson) return;
    clearSavedLayout(templateJson.id);
    // Also remove from backend
    try {
      await (supabase as any)
        .from('template_layout_overrides')
        .delete()
        .eq('template_id', templateJson.id);
      setTemplateOverrideCache(templateJson.id, null as any);
    } catch {
      // ignore
    }

    // Re-fetch the template from the static file so the latest version loads
    if (campaign && selectedTemplate?.layoutFile) {
      const url = `/Campaigns/${campaign.id}/${selectedTemplate.layoutFile}`;
      try {
        const json = await loadPublicTemplateJson<PublicTemplateJson>(url);
        const fresh = cloneTemplateJson(json);
        setTemplateJson(fresh);
        latestTemplateRef.current = fresh;
        setHistoryState({ stack: [cloneTemplateJson(fresh)], index: 0 });
      } catch {
        // ignore
      }
    }

    toast({ title: 'Saved layout cleared' });
  }, [templateJson, campaign, selectedTemplate, toast]);

  const resolveBind = useCallback(
    (bind: string | undefined): any => {
      if (!bind) return null;
      const parts = bind.split('.');
      const root = parts[0];
      const path = parts.slice(1);
      const getByPath = (obj: any, keys: string[]) => keys.reduce((acc, key) => (acc == null ? null : acc[key]), obj);
      if (root === 'creative') {
        return path.length ? getByPath(creative as any, path) : null;
      }
      if (root === 'brand') {
        if (path[0] === 'logo_url') {
          return creative.brand_logo_url;
        }
        return null;
      }
      return null;
    },
    [creative],
  );

  const shouldShowLayer = useCallback(
    (layer: JsonLayer): boolean => {
      if (!layer.showIfBind) return true;
      const value = resolveBind(layer.showIfBind);
      return Boolean(value);
    },
    [resolveBind],
  );

  const visibleLayers = useMemo(() => {
    const layers = resolvedTemplate?.layers ?? [];
    return layers.filter((layer) => shouldShowLayer(layer));
  }, [resolvedTemplate, shouldShowLayer]);

  const flattenedLayers = useMemo(() => flattenLayerTree(visibleLayers), [visibleLayers]);

  const resolvedLayerById = useMemo(() => {
    const map = new Map<string, JsonLayer>();
    flattenedLayers.forEach((layer) => map.set(layer.id, layer));
    return map;
  }, [flattenedLayers]);

  const hitTestOrder = useMemo(() => {
    return flattenedLayers
      .map((layer, index) => ({ layer, index }))
      .sort((a, b) => {
        const aZ = a.layer.zIndex ?? 0;
        const bZ = b.layer.zIndex ?? 0;
        if (aZ !== bZ) return aZ - bZ;
        return a.index - b.index;
      });
  }, [flattenedLayers]);

  // Clear inline editing when selection changes
  useEffect(() => {
    if (editingTextId && editingTextId !== selectedId) {
      setEditingTextId(null);
    }
  }, [selectedId, editingTextId]);

  useEffect(() => {
    if (!selectedId) return;
    if (!resolvedLayerById.has(selectedId)) {
      setSelectedId(null);
    }
  }, [selectedId, resolvedLayerById]);

  useEffect(() => {
    if (!hoveredId) return;
    if (!resolvedLayerById.has(hoveredId)) {
      setHoveredId(null);
    }
  }, [hoveredId, resolvedLayerById]);

  const getLayerAtPoint = useCallback(
    (x: number, y: number) => {
      for (let i = hitTestOrder.length - 1; i >= 0; i -= 1) {
        const layer = hitTestOrder[i].layer;
        const width = layer.width ?? 0;
        const height = layer.height ?? 0;
        const posX = layer.x ?? 0;
        const posY = layer.y ?? 0;
        if (width <= 0 || height <= 0) continue;
        if (x >= posX && x <= posX + width && y >= posY && y <= posY + height) {
          return layer;
        }
      }
      return null;
    },
    [hitTestOrder],
  );

  const getCanvasPoint = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!canvasRef.current || previewScale === 0) return null;
      const rect = canvasRef.current.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / previewScale,
        y: (e.clientY - rect.top) / previewScale,
      };
    },
    [previewScale],
  );

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      // If we're in inline-edit mode, let the contentEditable handle events
      if (editingTextId) return;
      const point = getCanvasPoint(e);
      if (!point) return;
      const hit = getLayerAtPoint(point.x, point.y);
      const alreadySelected = hit?.id === selectedId && hit?.type === 'text';
      setSelectedId(hit?.id ?? null);
      if (!hit || hit.locked) return;
      e.preventDefault();
      canvasRef.current?.setPointerCapture?.(e.pointerId);
      setDragState({
        layerId: hit.id,
        startX: point.x,
        startY: point.y,
        originX: hit.x ?? 0,
        originY: hit.y ?? 0,
        moved: false,
        wasAlreadySelected: !!alreadySelected,
      });
    },
    [getCanvasPoint, getLayerAtPoint, editingTextId, selectedId],
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canvasRef.current || previewScale === 0) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const point = {
        x: (e.clientX - rect.left) / previewScale,
        y: (e.clientY - rect.top) / previewScale,
      };
      const hit = getLayerAtPoint(point.x, point.y);
      if (hit && hit.type === 'text') {
        e.preventDefault();
        e.stopPropagation();
        setEditingTextId(hit.id);
        // Focus the contentEditable after render
        requestAnimationFrame(() => {
          if (editableRef.current) {
            editableRef.current.focus();
            // Select all text for easy replacement
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(editableRef.current);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }
        });
      }
    },
    [previewScale, getLayerAtPoint],
  );

  const commitInlineEdit = useCallback(() => {
    if (!editingTextId || !editableRef.current) {
      setEditingTextId(null);
      return;
    }
    const newText = editableRef.current.innerText ?? '';
    updateSelectedLayer({ staticText: newText }, true);
    setEditingTextId(null);
  }, [editingTextId, updateSelectedLayer]);

  const cancelInlineEdit = useCallback(() => {
    setEditingTextId(null);
  }, []);

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const point = getCanvasPoint(e);
      if (!point) return;

      if (dragState) {
        e.preventDefault();
        const deltaX = point.x - dragState.startX;
        const deltaY = point.y - dragState.startY;
        const rawX = dragState.originX + deltaX;
        const rawY = dragState.originY + deltaY;
        const nextX = snapEnabled ? applySnap(rawX, gridSize) : Math.round(rawX);
        const nextY = snapEnabled ? applySnap(rawY, gridSize) : Math.round(rawY);
        setTemplateJson((prev) => {
          if (!prev) return prev;
          return updateNodeById(prev, dragState.layerId, { x: nextX, y: nextY });
        });
        setDragState((prev) => (prev ? { ...prev, moved: true } : prev));
        return;
      }

      const hit = getLayerAtPoint(point.x, point.y);
      setHoveredId(hit?.id ?? null);
    },
    [dragState, getCanvasPoint, getLayerAtPoint, gridSize, snapEnabled],
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!dragState) return;
      canvasRef.current?.releasePointerCapture?.(e.pointerId);
      if (dragState.moved && latestTemplateRef.current) {
        pushHistory(latestTemplateRef.current);
      }
      // Click (no drag) on an already-selected text layer → enter inline edit
      if (!dragState.moved && dragState.wasAlreadySelected) {
        setEditingTextId(dragState.layerId);
        requestAnimationFrame(() => {
          if (editableRef.current) {
            editableRef.current.focus();
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(editableRef.current);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }
        });
      }
      setDragState(null);
    },
    [dragState, pushHistory],
  );

  const handlePointerLeave = useCallback(() => {
    if (!dragState) {
      setHoveredId(null);
    }
  }, [dragState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedId || !templateJson) return;
      if (isTypingTarget(e.target)) return;

      const isUndo = (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z';
      const isRedo =
        (e.metaKey || e.ctrlKey) && ((e.shiftKey && e.key.toLowerCase() === 'z') || e.key.toLowerCase() === 'y');

      if (isUndo) {
        e.preventDefault();
        undo();
        return;
      }

      if (isRedo) {
        e.preventDefault();
        redo();
        return;
      }

      const nudge = (dx: number, dy: number) => {
        setTemplateJson((prev) => {
          if (!prev) return prev;
          const node = findNodeById(prev, selectedId);
          if (!node || node.locked) return prev;
          const nextX = (node.x ?? 0) + dx;
          const nextY = (node.y ?? 0) + dy;
          const snappedX = snapEnabled ? applySnap(nextX, gridSize) : nextX;
          const snappedY = snapEnabled ? applySnap(nextY, gridSize) : nextY;
          return updateNodeById(prev, selectedId, { x: snappedX, y: snappedY });
        });
        scheduleNudgeCommit();
      };

      const step = e.shiftKey ? 10 : 1;
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          nudge(0, -step);
          break;
        case 'ArrowDown':
          e.preventDefault();
          nudge(0, step);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          nudge(-step, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          nudge(step, 0);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedId, templateJson, gridSize, snapEnabled, scheduleNudgeCommit, undo, redo]);

  if (loading) {
    return (
      <AppLayout header={null}>
        <div className="flex h-[100dvh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (error || !campaign) {
    return (
      <AppLayout header={null}>
        <div className="flex h-[100dvh] items-center justify-center text-sm text-destructive">
          {error || 'Design system campaign not found.'}
        </div>
      </AppLayout>
    );
  }

  const hoveredLayer = hoveredId && hoveredId !== selectedId ? resolvedLayerById.get(hoveredId) : null;
  const selectedLayerOutline = selectedId ? resolvedLayerById.get(selectedId) : null;

  return (
    <AppLayout header={null}>
      <div className="flex h-[100dvh] overflow-hidden">
          {/* ---- Left column: Tabbed editor panel ---- */}
          <div className="w-[300px] shrink-0 border-r bg-card overflow-y-auto">
            <Tabs defaultValue="edit" className="h-full flex flex-col">
              <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-10 px-2 shrink-0">
                <TabsTrigger value="edit" className="text-xs data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                  Edit
                </TabsTrigger>
                <TabsTrigger value="template" className="text-xs data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                  Template
                </TabsTrigger>
                <TabsTrigger value="tools" className="text-xs data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                  Tools
                </TabsTrigger>
                <TabsTrigger value="layers" className="text-xs data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                  Layers
                </TabsTrigger>
              </TabsList>

              {/* -- Edit (Inspector) tab -- */}
              <TabsContent value="edit" className="flex-1 overflow-y-auto p-4 mt-0">
                {!selectedLayer && (
                  <div className="text-xs text-muted-foreground pt-4">Click a layer in the preview to edit.</div>
                )}

                {selectedLayer && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium">{selectedLayer.id}</div>
                        <div className="text-xs text-muted-foreground">{selectedLayer.type ?? 'layer'}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(selectedLayer.id);
                              toast({ title: 'Copied layer ID' });
                            } catch (err) {
                              toast({ title: 'Failed to copy ID', description: String(err) });
                            }
                          }}
                          title="Copy layer ID"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button type="button" variant="outline" size="sm" className="h-7 w-7 p-0" title="Delete layer">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete layer?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove the layer from the in-memory JSON. You can undo after deletion.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={deleteSelectedLayer}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">x</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.x ?? 0}
                          onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) })}
                          onBlur={commitHistory}
                          disabled={Boolean(selectedLayer.locked)}
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">y</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.y ?? 0}
                          onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) })}
                          onBlur={commitHistory}
                          disabled={Boolean(selectedLayer.locked)}
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">width</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.width ?? 0}
                          onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">height</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.height ?? 0}
                          onChange={(e) => updateSelectedLayer({ height: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-md border px-3 py-2">
                      <div>
                        <div className="text-xs font-medium">Lock element</div>
                        <div className="text-[10px] text-muted-foreground">Prevents nudging or moving.</div>
                      </div>
                      <Switch
                        checked={Boolean(selectedLayer.locked)}
                        onCheckedChange={(value) => updateSelectedLayer({ locked: value }, true)}
                      />
                    </div>

                    {/* -- General: opacity & rotation (all layers) -- */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">opacity</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          min={0}
                          max={1}
                          step={0.05}
                          value={selectedLayer.opacity ?? 1}
                          onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">rotation (°)</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.rotation ?? 0}
                          onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">zIndex</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.zIndex ?? 0}
                          onChange={(e) => updateSelectedLayer({ zIndex: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">borderRadius</Label>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={selectedLayer.borderRadius ?? 0}
                          onChange={(e) => updateSelectedLayer({ borderRadius: Number(e.target.value) })}
                          onBlur={commitHistory}
                        />
                      </div>
                    </div>

                    {selectedLayer.type === 'text' && (
                      <div className="space-y-2">
                        {/* -- Font size & line height -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">font_size</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.fontSize ?? 0}
                              onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">line_height</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              step="0.1"
                              value={selectedLayer.lineHeight ?? 0}
                              onChange={(e) => updateSelectedLayer({ lineHeight: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                        </div>

                        {/* -- Font weight & style -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">font_weight</Label>
                            <Select
                              value={String(selectedLayer.fontWeight ?? '400')}
                              onValueChange={(value) => updateSelectedLayer({ fontWeight: Number(value) }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="100">100 Thin</SelectItem>
                                <SelectItem value="200">200 Extra Light</SelectItem>
                                <SelectItem value="300">300 Light</SelectItem>
                                <SelectItem value="400">400 Regular</SelectItem>
                                <SelectItem value="500">500 Medium</SelectItem>
                                <SelectItem value="600">600 Semibold</SelectItem>
                                <SelectItem value="700">700 Bold</SelectItem>
                                <SelectItem value="800">800 Extra Bold</SelectItem>
                                <SelectItem value="900">900 Black</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">font_family</Label>
                            <Select
                              value={selectedLayer.fontFamily ?? 'Inter'}
                              onValueChange={(value) => updateSelectedLayer({ fontFamily: value }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Inter">Inter</SelectItem>
                                <SelectItem value="Plus Jakarta Sans">Plus Jakarta Sans</SelectItem>
                                <SelectItem value="Playfair Display">Playfair Display</SelectItem>
                                <SelectItem value="Space Grotesk">Space Grotesk</SelectItem>
                                <SelectItem value="Bebas Neue">Bebas Neue</SelectItem>
                                <SelectItem value="DM Serif Display">DM Serif Display</SelectItem>
                                <SelectItem value="Sora">Sora</SelectItem>
                                <SelectItem value="Outfit">Outfit</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* -- Text align & transform -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">align</Label>
                            <Select
                              value={selectedLayer.textAlign ?? 'left'}
                              onValueChange={(value) => updateSelectedLayer({ textAlign: value }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">left</SelectItem>
                                <SelectItem value="center">center</SelectItem>
                                <SelectItem value="right">right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">transform</Label>
                            <Select
                              value={selectedLayer.textTransform ?? 'none'}
                              onValueChange={(value) => updateSelectedLayer({ textTransform: value === 'none' ? undefined : value }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">none</SelectItem>
                                <SelectItem value="uppercase">UPPERCASE</SelectItem>
                                <SelectItem value="lowercase">lowercase</SelectItem>
                                <SelectItem value="capitalize">Capitalize</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* -- Vertical align & colour -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">v_align</Label>
                            <Select
                              value={selectedLayer.verticalAlign ?? 'top'}
                              onValueChange={(value) => updateSelectedLayer({ verticalAlign: value }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="top">top</SelectItem>
                                <SelectItem value="center">center</SelectItem>
                                <SelectItem value="bottom">bottom</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">colour</Label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                className="h-8 w-8 shrink-0 cursor-pointer rounded border border-border p-0.5"
                                value={selectedLayer.textColor?.startsWith('#') ? selectedLayer.textColor : '#ffffff'}
                                onChange={(e) => updateSelectedLayer({ textColor: e.target.value })}
                                onBlur={commitHistory}
                              />
                              <Input
                                type="text"
                                className="h-8 text-xs"
                                value={selectedLayer.textColor ?? ''}
                                onChange={(e) => updateSelectedLayer({ textColor: e.target.value })}
                                onBlur={commitHistory}
                              />
                            </div>
                          </div>
                        </div>

                        {/* -- Letter spacing & max width -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">letter_spacing</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              step="0.5"
                              value={selectedLayer.letterSpacing ?? 0}
                              onChange={(e) => updateSelectedLayer({ letterSpacing: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">max_width</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.maxWidth ?? ''}
                              onChange={(e) => updateSelectedLayer({ maxWidth: e.target.value ? Number(e.target.value) : undefined })}
                              onBlur={commitHistory}
                              placeholder="auto"
                            />
                          </div>
                        </div>

                        {/* -- Padding -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">padding_x</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.paddingX ?? 0}
                              onChange={(e) => updateSelectedLayer({ paddingX: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">padding_y</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.paddingY ?? 0}
                              onChange={(e) => updateSelectedLayer({ paddingY: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                        </div>

                        {/* -- Auto-fit font size range -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">min_font_size</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.minFontSize ?? ''}
                              onChange={(e) => updateSelectedLayer({ minFontSize: e.target.value ? Number(e.target.value) : undefined })}
                              onBlur={commitHistory}
                              placeholder="auto"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">max_font_size</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.maxFontSize ?? ''}
                              onChange={(e) => updateSelectedLayer({ maxFontSize: e.target.value ? Number(e.target.value) : undefined })}
                              onBlur={commitHistory}
                              placeholder="auto"
                            />
                          </div>
                        </div>

                        {/* -- Text bindings -- */}
                        <div>
                          <Label className="text-xs text-muted-foreground">text_key (bind)</Label>
                          <Input
                            type="text"
                            className="h-8 text-xs"
                            value={selectedLayer.bind ?? ''}
                            onChange={(e) => updateSelectedLayer({ bind: e.target.value })}
                            onBlur={commitHistory}
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">static text</Label>
                          <Input
                            type="text"
                            className="h-8 text-xs"
                            value={selectedLayer.staticText ?? ''}
                            onChange={(e) => updateSelectedLayer({ staticText: e.target.value })}
                            onBlur={commitHistory}
                          />
                        </div>

                        {/* -- Wrapping & truncation -- */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">maxLines</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.maxLines ?? ''}
                              onChange={(e) => updateSelectedLayer({ maxLines: e.target.value ? Number(e.target.value) : undefined })}
                              onBlur={commitHistory}
                              placeholder="none"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">maxChars</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.maxChars ?? ''}
                              onChange={(e) => updateSelectedLayer({ maxChars: e.target.value ? Number(e.target.value) : undefined })}
                              onBlur={commitHistory}
                              placeholder="none"
                            />
                          </div>
                        </div>

                        {/* -- Toggles: italic, truncate, no text shadow -- */}
                        <div className="flex items-center justify-between rounded-md border px-3 py-2">
                          <div className="text-xs font-medium">Italic</div>
                          <Switch
                            checked={selectedLayer.fontStyle === 'italic'}
                            onCheckedChange={(value) => updateSelectedLayer({ fontStyle: value ? 'italic' : undefined }, true)}
                          />
                        </div>
                        <div className="flex items-center justify-between rounded-md border px-3 py-2">
                          <div className="text-xs font-medium">Truncate</div>
                          <Switch
                            checked={Boolean(selectedLayer.truncate)}
                            onCheckedChange={(value) => updateSelectedLayer({ truncate: value || undefined }, true)}
                          />
                        </div>
                        <div className="flex items-center justify-between rounded-md border px-3 py-2">
                          <div>
                            <div className="text-xs font-medium">No text shadow</div>
                            <div className="text-[10px] text-muted-foreground">Remove default drop shadow.</div>
                          </div>
                          <Switch
                            checked={Boolean(selectedLayer.noTextShadow)}
                            onCheckedChange={(value) => updateSelectedLayer({ noTextShadow: value || undefined }, true)}
                          />
                        </div>
                      </div>
                    )}

                    {(selectedLayer.type === 'image' || selectedLayer.type === 'logo' || selectedLayer.type === 'svg') && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">fit</Label>
                            <Select
                              value={selectedLayer.objectFit ?? 'cover'}
                              onValueChange={(value) => updateSelectedLayer({ objectFit: value }, true)}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="cover">cover</SelectItem>
                                <SelectItem value="contain">contain</SelectItem>
                                <SelectItem value="fill">fill</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">radius</Label>
                            <Input
                              type="number"
                              className="h-8 text-xs"
                              value={selectedLayer.borderRadius ?? 0}
                              onChange={(e) => updateSelectedLayer({ borderRadius: Number(e.target.value) })}
                              onBlur={commitHistory}
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">src_key (bind)</Label>
                          <Input
                            type="text"
                            className="h-8 text-xs"
                            value={selectedLayer.bind ?? ''}
                            onChange={(e) => updateSelectedLayer({ bind: e.target.value })}
                            onBlur={commitHistory}
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">static image url</Label>
                          <Input
                            type="text"
                            className="h-8 text-xs"
                            value={selectedLayer.staticImageUrl ?? ''}
                            onChange={(e) => updateSelectedLayer({ staticImageUrl: e.target.value })}
                            onBlur={commitHistory}
                          />
                        </div>
                      </div>
                    )}

                    {(selectedLayer.type === 'shape' || selectedLayer.type === 'rect') && (
                      <div className="space-y-2">
                        <div>
                          <Label className="text-xs text-muted-foreground">fill</Label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              className="h-8 w-8 shrink-0 cursor-pointer rounded border border-border p-0.5"
                              value={selectedLayer.backgroundColor?.startsWith('#') ? selectedLayer.backgroundColor : '#ffffff'}
                              onChange={(e) => updateSelectedLayer({ backgroundColor: e.target.value })}
                              onBlur={commitHistory}
                            />
                            <Input
                              type="text"
                              className="h-8 text-xs"
                              value={selectedLayer.backgroundColor ?? ''}
                              onChange={(e) => updateSelectedLayer({ backgroundColor: e.target.value })}
                              onBlur={commitHistory}
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">radius</Label>
                          <Input
                            type="number"
                            className="h-8 text-xs"
                            value={selectedLayer.borderRadius ?? 0}
                            onChange={(e) => updateSelectedLayer({ borderRadius: Number(e.target.value) })}
                            onBlur={commitHistory}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* -- Template tab -- */}
              <TabsContent value="template" className="flex-1 overflow-y-auto p-4 mt-0">
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Template</Label>
                    <Select value={selectedTemplate?.id ?? ''} onValueChange={setSelectedTemplateId}>
                      <SelectTrigger className="mt-1 h-8 text-xs">
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTemplates.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Overlay variant</Label>
                    <Select value={overlayVariant} onValueChange={setOverlayVariant}>
                      <SelectTrigger className="mt-1 h-8 text-xs">
                        <SelectValue placeholder="Overlay" />
                      </SelectTrigger>
                      <SelectContent>
                        {overlayOptions.map((variant) => (
                          <SelectItem key={variant} value={variant}>
                            {variant}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>

              {/* -- Tools tab -- */}
              <TabsContent value="tools" className="flex-1 overflow-y-auto p-4 mt-0">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Switch checked={snapEnabled} onCheckedChange={setSnapEnabled} />
                    <Label className="text-xs text-muted-foreground">Snap to grid</Label>
                    <Select value={String(gridSize)} onValueChange={(value) => setGridSize(Number(value))}>
                      <SelectTrigger className="h-7 w-[60px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="4">4px</SelectItem>
                        <SelectItem value="8">8px</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="outline" className="h-7 w-7 p-0" disabled={!canUndo} onClick={undo} title="Undo">
                      <Undo2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-7 w-7 p-0" disabled={!canRedo} onClick={redo} title="Redo">
                      <Redo2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="default" className="flex-1 h-8 text-xs" onClick={handleSaveLayout} disabled={!templateJson || backendSaving}>
                      {backendSaving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1" />}
                      {backendSaving ? 'Saving…' : 'Save Layout'}
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={handleClearSaved} disabled={!templateJson}>
                      Clear Saved
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={handleDownloadJson} disabled={!templateJson}>
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download JSON
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={handleCopyJson} disabled={!templateJson}>
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      Copy JSON
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* -- Layers tab -- */}
              <TabsContent value="layers" className="flex-1 overflow-y-auto mt-0">
                {flattenedLayers.length === 0 && (
                  <div className="text-xs text-muted-foreground p-4">No layers loaded.</div>
                )}
                <div className="flex flex-col">
                  {flattenedLayers.map((layer) => {
                    const isSelected = selectedId === layer.id;
                    const isHovered = hoveredId === layer.id;
                    const IconComponent =
                      layer.type === 'text' ? Type
                      : layer.type === 'image' || layer.type === 'logo' || layer.type === 'svg' ? Image
                      : layer.type === 'shape' || layer.type === 'rect' ? Square
                      : Layers;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        className={`flex items-center gap-2 px-3 py-1.5 text-left text-xs w-full transition-colors ${
                          isSelected
                            ? 'bg-primary/10 text-primary'
                            : isHovered
                              ? 'bg-muted'
                              : 'hover:bg-muted/50'
                        }`}
                        onClick={() => setSelectedId(layer.id)}
                        onMouseEnter={() => setHoveredId(layer.id)}
                        onMouseLeave={() => setHoveredId(null)}
                      >
                        <IconComponent className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate flex-1">{layer.id}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{layer.type ?? 'layer'}</span>
                      </button>
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* ---- Right column: Contained preview ---- */}
          <div className="flex-1 min-w-0 min-h-0 relative overflow-hidden bg-muted/30">
            {templateLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-20">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
            {templateError && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-destructive">
                {templateError}
              </div>
            )}
            {resolvedTemplate && (
              <FitToViewport
                width={resolvedTemplate.canvasWidth}
                height={resolvedTemplate.canvasHeight}
                onScaleChange={handleScaleChange}
              >
                <div
                  ref={canvasRef}
                  className="relative"
                  style={{
                    width: resolvedTemplate.canvasWidth,
                    height: resolvedTemplate.canvasHeight,
                  }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerLeave}
                  onDoubleClick={handleDoubleClick}
                >
                  <CreativeRenderer creative={creative as any} template={resolvedTemplate as any} editable={false} />

                  {/* Inline text editing overlay */}
                  {editingTextId && (() => {
                    const editLayer = resolvedLayerById.get(editingTextId);
                    if (!editLayer || editLayer.type !== 'text') return null;
                    const fontFamily = editLayer.fontFamily || creative.font_family || 'Inter';
                    // Show staticText if set, otherwise resolve the binding to give a starting value
                    const currentText = editLayer.staticText || resolveBind(editLayer.bind) || '';
                    return (
                      <div
                        ref={editableRef}
                        contentEditable
                        suppressContentEditableWarning
                        style={{
                          position: 'absolute',
                          left: editLayer.x ?? 0,
                          top: editLayer.y ?? 0,
                          width: editLayer.width ?? 100,
                          height: editLayer.height ?? 50,
                          fontSize: editLayer.fontSize ?? 16,
                          fontWeight: editLayer.fontWeight ?? 400,
                          fontStyle: editLayer.fontStyle ?? 'normal',
                          fontFamily,
                          lineHeight: editLayer.lineHeight && editLayer.lineHeight > 10
                            ? `${editLayer.lineHeight}px`
                            : (editLayer.lineHeight || 1.2),
                          letterSpacing: editLayer.letterSpacing ? `${editLayer.letterSpacing}px` : undefined,
                          textAlign: (editLayer.textAlign as React.CSSProperties['textAlign']) ?? 'left',
                          textTransform: (editLayer.textTransform as React.CSSProperties['textTransform']) ?? undefined,
                          color: editLayer.textColor ?? '#101828',
                          padding: editLayer.paddingX || editLayer.paddingY
                            ? `${editLayer.paddingY || 0}px ${editLayer.paddingX || 0}px`
                            : '0',
                          display: 'flex',
                          alignItems: editLayer.verticalAlign === 'center' ? 'center'
                            : editLayer.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start',
                          background: 'rgba(255,255,255,0.08)',
                          outline: '2px solid rgba(37, 99, 235, 0.9)',
                          outlineOffset: '-1px',
                          zIndex: 10002,
                          overflow: 'hidden',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word',
                          whiteSpace: 'pre-wrap',
                          cursor: 'text',
                          boxSizing: 'border-box',
                        }}
                        onBlur={commitInlineEdit}
                        onKeyDown={(e) => {
                          // Enter (without Shift) commits
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            commitInlineEdit();
                          }
                          // Escape cancels
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            cancelInlineEdit();
                          }
                          // Stop propagation so keyboard shortcuts (nudge etc.) don't fire
                          e.stopPropagation();
                        }}
                        dangerouslySetInnerHTML={{ __html: currentText.replace(/\n/g, '<br>') }}
                      />
                    );
                  })()}

                  {hoveredLayer && (
                    <div
                      style={{
                        position: 'absolute',
                        left: hoveredLayer.x ?? 0,
                        top: hoveredLayer.y ?? 0,
                        width: hoveredLayer.width ?? 0,
                        height: hoveredLayer.height ?? 0,
                        border: '1px solid rgba(59, 130, 246, 0.6)',
                        pointerEvents: 'none',
                        zIndex: 9999,
                      }}
                    />
                  )}

                  {selectedLayerOutline && (
                    <>
                      <div
                        style={{
                          position: 'absolute',
                          left: selectedLayerOutline.x ?? 0,
                          top: selectedLayerOutline.y ?? 0,
                          width: selectedLayerOutline.width ?? 0,
                          height: selectedLayerOutline.height ?? 0,
                          border: '2px solid rgba(37, 99, 235, 0.9)',
                          pointerEvents: 'none',
                          zIndex: 10000,
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          left: selectedLayerOutline.x ?? 0,
                          top: Math.max(0, (selectedLayerOutline.y ?? 0) - 24),
                          background: 'rgba(37, 99, 235, 0.95)',
                          color: 'white',
                          fontSize: 11,
                          padding: '2px 6px',
                          borderRadius: 4,
                          pointerEvents: 'none',
                          zIndex: 10001,
                          maxWidth: 220,
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                        }}
                      >
                        {selectedLayerOutline.id} · {selectedLayerOutline.type ?? 'layer'}
                        {selectedLayerOutline.type === 'text' && !editingTextId && ' · click again to edit'}
                      </div>
                    </>
                  )}
                </div>
              </FitToViewport>
            )}
          </div>
        </div>
    </AppLayout>
  );
}
