import type { SlotName } from "./slots";

export type VibeTag = "clean" | "luxury" | "girly";

export type RendererType = "svgTemplate" | "layerTemplate" | "publicTemplate";

export interface RendererRef {
  type: RendererType;
  templateId: string;
}

export interface LayoutMeta {
  id: string;
  title: string;
  renderer: RendererRef;
  vibeTags?: VibeTag[];
  slotNames?: SlotName[];
}

export interface PostTypeMeta {
  id: string;
  title: string;
  allowedLayoutIds: string[];
  requiredFields?: string[];
}

export interface CampaignMeta {
  id: string;
  title: string;
  description?: string;
  postTypeSequence: string[];
  overlayPack?: string;
}

export type SlotValues = Partial<Record<SlotName, string>>;

