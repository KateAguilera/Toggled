import { z } from "zod";

const areaSchema = z.object({
  x: z.number().int().min(1).max(12),
  y: z.number().int().min(1).max(12),
  w: z.number().int().min(1).max(12),
  h: z.number().int().min(1).max(12),
}).strict().superRefine((area, ctx) => {
  if (area.x + area.w - 1 > 12) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "area exceeds grid width" });
  }
  if (area.y + area.h - 1 > 12) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "area exceeds grid height" });
  }
});

const layerSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

const emphasisSchema = z.object({
  word: z.string().min(1).max(80).nullable(),
  style: z.enum(["none", "italic", "accent", "italic_accent"]),
}).strict();

const imageBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("image"),
  field: z.literal("image"),
  area: areaSchema,
  fit: z.enum(["cover", "contain"]),
  frame: z.enum(["none", "thin", "soft_card", "circle", "editorial_crop"]),
  treatment: z.enum(["normal", "full_bleed", "floating", "muted_overlay"]).optional(),
  layer: layerSchema,
}).strict();

const textBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("text"),
  field: z.enum(["title", "subtitle", "eyebrow", "cta"]),
  area: areaSchema,
  role: z.enum(["headline", "body", "label", "cta"]),
  align: z.enum(["left", "center", "right"]),
  scale: z.enum(["xs", "sm", "md", "lg", "xl"]),
  tone: z.enum(["text", "muted", "accent", "inverse"]),
  backdrop: z.enum(["none", "wash", "solid"]).optional(),
  emphasis: emphasisSchema.optional(),
  fontRole: z.enum(["display", "body", "label"]).optional(),
  layer: layerSchema,
}).strict();

const textStackBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("text_stack"),
  area: areaSchema,
  align: z.enum(["left", "center", "right"]),
  rhythm: z.enum(["tight", "editorial", "airy"]),
  items: z.array(z.enum(["eyebrow", "headline", "subtitle", "cta"])).min(2).max(4),
  headlineScale: z.enum(["xs", "sm", "md", "lg", "xl"]),
  bodyScale: z.enum(["xs", "sm", "md"]).optional(),
  tone: z.enum(["text", "muted", "accent", "inverse"]).optional(),
  headlineEmphasis: emphasisSchema.optional(),
  divider: z.enum(["none", "above_cta", "below_subtitle"]).optional(),
  ctaTreatment: z.enum(["integrated", "label", "none"]),
  layer: layerSchema,
}).strict();

const brandMarkBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("brand_mark"),
  field: z.literal("logo"),
  area: areaSchema,
  treatment: z.enum(["quiet", "normal", "prominent"]),
  layer: layerSchema,
}).strict();

const panelBlockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("panel"),
  area: areaSchema,
  tone: z.enum(["surface", "accent", "translucent", "caption_strip"]),
  radius: z.enum(["none", "soft", "rounded"]),
  layer: layerSchema,
}).strict();

const dividerBlockSchema = z.object({
  id: z.enum(["divider1", "divider2"]),
  type: z.literal("divider"),
  area: areaSchema,
  style: z.enum(["hairline", "short_rule", "vertical_rule"]),
  tone: z.enum(["muted", "accent"]),
  layer: layerSchema,
}).strict();

export const toggledLayoutSpecV1BlockSchema = z.discriminatedUnion("type", [
  imageBlockSchema,
  textBlockSchema,
  textStackBlockSchema,
  brandMarkBlockSchema,
  panelBlockSchema,
  dividerBlockSchema,
]);

export const toggledLayoutSpecV1Schema = z.object({
  version: z.literal(1),
  baseTemplate: z.literal("promo"),
  canvas: z.object({
    ratio: z.literal("4:5"),
    padding: z.enum(["none", "tight", "normal", "airy"]),
    background: z.enum(["brand_background", "brand_surface", "brand_accent"]),
    texture: z.enum(["none", "soft_paper", "subtle_grain"]).optional(),
    overlay: z.enum(["none", "top_fade", "bottom_fade", "soft_vignette"]).optional(),
  }).strict(),
  blocks: z.array(toggledLayoutSpecV1BlockSchema).min(1).max(10),
}).strict().superRefine((spec, ctx) => {
  const ids = new Set<string>();
  let hasImage = false;
  let hasHeadline = false;

  for (const block of spec.blocks) {
    if (ids.has(block.id)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate block id: ${block.id}` });
    }
    ids.add(block.id);

    if (block.type === "image" && block.field === "image") hasImage = true;
    if (block.type === "text" && block.field === "title" && block.role === "headline") hasHeadline = true;
    if (block.type === "text_stack" && block.items.includes("headline")) hasHeadline = true;
  }

  if (!hasImage) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "spec requires an image block" });
  }
  if (!hasHeadline) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "spec requires a headline title block" });
  }
});

export type ToggledLayoutSpecV1 = z.infer<typeof toggledLayoutSpecV1Schema>;
export type ToggledLayoutSpecV1Block = z.infer<typeof toggledLayoutSpecV1BlockSchema>;

export function parseToggledLayoutSpecV1(value: unknown): ToggledLayoutSpecV1 | null {
  const parsed = toggledLayoutSpecV1Schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
