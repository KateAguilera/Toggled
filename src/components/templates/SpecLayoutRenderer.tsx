import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TOGGLED_TEMPLATE_FALLBACK_IMAGE } from "@/lib/toggledPreviewProps";
import type { ToggledFieldsV1 } from "@/lib/toggledFields";
import type { ToggledLayoutSpecV1, ToggledLayoutSpecV1Block } from "@/lib/toggledLayoutSpec";
import type { Theme } from "@/types/theme";

type TextBlock = Extract<ToggledLayoutSpecV1Block, { type: "text" }>;
type TextStackBlock = Extract<ToggledLayoutSpecV1Block, { type: "text_stack" }>;
type StackItem = TextStackBlock["items"][number];

function areaStyle(area: ToggledLayoutSpecV1Block["area"], layer: ToggledLayoutSpecV1Block["layer"]): CSSProperties {
  return {
    position: "absolute",
    left: `${((area.x - 1) / 12) * 100}%`,
    top: `${((area.y - 1) / 12) * 100}%`,
    width: `${(area.w / 12) * 100}%`,
    height: `${(area.h / 12) * 100}%`,
    zIndex: layer * 10 + 10,
  };
}

function canvasBackground(theme: Theme, value: ToggledLayoutSpecV1["canvas"]["background"]): string {
  if (value === "brand_surface") return theme.surface;
  if (value === "brand_accent") return theme.accent;
  return theme.background;
}

function blockField(block: TextBlock): "headline" | "subheading" | "eyebrow" | "cta" {
  if (block.field === "title") return "headline";
  if (block.field === "subtitle") return "subheading";
  return block.field;
}

function fieldText(fields: ToggledFieldsV1, field: TextBlock["field"]): string {
  if (field === "title") return fields.showHeader === false ? "" : fields.title?.trim() ?? "";
  if (field === "subtitle") return fields.showDescription === false ? "" : fields.subtitle?.trim() ?? "";
  if (field === "eyebrow") return fields.showDescription === false ? "" : fields.eyebrow?.trim() ?? "";
  return fields.showCta === false ? "" : fields.cta?.trim() ?? "";
}

function stackItemField(item: StackItem): TextBlock["field"] {
  if (item === "headline") return "title";
  if (item === "subtitle") return "subtitle";
  return item;
}

function textTone(theme: Theme, tone: TextBlock["tone"]): string {
  if (tone === "muted") return theme.mutedText;
  if (tone === "accent") return theme.accent;
  if (tone === "inverse") return theme.background;
  return theme.text;
}

function textScaleClass(block: TextBlock): string {
  if (block.role === "headline") {
    return {
      xs: "text-[42px]",
      sm: "text-[58px]",
      md: "text-[76px]",
      lg: "text-[96px]",
      xl: "text-[124px]",
    }[block.scale];
  }
  if (block.role === "cta") {
    return {
      xs: "text-[18px]",
      sm: "text-[22px]",
      md: "text-[26px]",
      lg: "text-[30px]",
      xl: "text-[34px]",
    }[block.scale];
  }
  return {
    xs: "text-[18px]",
    sm: "text-[24px]",
    md: "text-[32px]",
    lg: "text-[42px]",
    xl: "text-[52px]",
  }[block.scale];
}

function textScalePx(block: TextBlock): number {
  if (block.role === "headline") {
    return {
      xs: 42,
      sm: 58,
      md: 76,
      lg: 96,
      xl: 124,
    }[block.scale];
  }
  if (block.role === "cta") {
    return {
      xs: 18,
      sm: 22,
      md: 26,
      lg: 30,
      xl: 34,
    }[block.scale];
  }
  return {
    xs: 18,
    sm: 24,
    md: 32,
    lg: 42,
    xl: 52,
  }[block.scale];
}

function resolvedFontRole(block: TextBlock): "display" | "body" | "label" {
  return block.fontRole ?? (
    block.role === "headline" ? "display" : block.role === "label" || block.role === "cta" ? "label" : "body"
  );
}

function fontRoleClass(theme: Theme, block: TextBlock): string {
  const role = resolvedFontRole(block);

  if (role === "display") return theme.headingClass ?? "font-light tracking-tight";
  if (role === "label") return "font-light uppercase tracking-[0.2em]";
  return theme.bodyClass ?? "font-light leading-relaxed";
}

function textClass(theme: Theme, block: TextBlock): string {
  const alignClass = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end",
  }[block.align];
  const roleClass = {
    headline: cn("font-medium", theme.textCase === "uppercase" && "uppercase"),
    body: "font-normal leading-tight",
    label: "font-medium uppercase tracking-[0.22em]",
    cta: theme.ctaStyle === "button"
      ? "font-medium uppercase tracking-[0.18em]"
      : "font-medium uppercase tracking-[0.22em]",
  }[block.role];

  const balanceClass = block.role === "headline" || block.role === "body" ? "[text-wrap:balance]" : "";

  return cn("flex min-h-0 flex-col justify-center overflow-visible", alignClass, balanceClass, fontRoleClass(theme, block), textScaleClass(block), roleClass);
}

function textStyle(theme: Theme, block: TextBlock): CSSProperties {
  const fontSize = textScalePx(block);
  const hasItalicEmphasis = block.emphasis?.style === "italic" || block.emphasis?.style === "italic_accent";
  const isDisplay = resolvedFontRole(block) === "display";
  const blockPadding = block.backdrop === "none" || !block.backdrop
    ? {
        paddingTop: block.role === "headline" ? Math.max(12, Math.round(fontSize * 0.14)) : Math.max(4, Math.round(fontSize * 0.12)),
        paddingRight: hasItalicEmphasis || isDisplay ? Math.max(12, Math.round(fontSize * 0.12)) : 0,
        paddingBottom: block.role === "headline" ? Math.max(14, Math.round(fontSize * 0.18)) : Math.max(6, Math.round(fontSize * 0.14)),
        paddingLeft: hasItalicEmphasis || isDisplay ? Math.max(8, Math.round(fontSize * 0.08)) : 0,
      }
    : { padding: 24 };

  const base: CSSProperties = {
    color: textTone(theme, block.tone),
    boxSizing: "border-box",
    lineHeight: block.role === "headline"
      ? (isDisplay ? 1.06 : 1.02)
      : block.role === "body"
        ? 1.18
        : 1.2,
    overflow: "visible",
    textWrap: block.role === "headline" || block.role === "body" ? "balance" : undefined,
    ...blockPadding,
  };

  if (block.role === "cta" && theme.ctaStyle === "button") {
    return {
      ...base,
      alignSelf: block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start",
      background: theme.ctaBackground,
      border: `2px solid ${theme.ctaBackground}`,
      borderRadius: theme.ctaRadiusClass === "rounded-full" ? 999 : theme.ctaRadiusClass === "rounded-none" ? 0 : 12,
      color: theme.ctaText,
      padding: "18px 30px",
    };
  }

  if (block.backdrop === "solid") {
    return { ...base, background: theme.surface, borderRadius: theme.radiusInner };
  }
  if (block.backdrop === "wash") {
    return { ...base, background: "rgba(255,255,255,0.82)", borderRadius: theme.radiusInner };
  }
  return base;
}

function renderEmphasizedText(theme: Theme, block: TextBlock, value: string): ReactNode {
  const emphasis = block.emphasis;
  const word = emphasis?.word?.trim();
  if (!word || !emphasis || emphasis.style === "none") return value;

  const index = value.toLocaleLowerCase().indexOf(word.toLocaleLowerCase());
  if (index < 0) return value;

  const before = value.slice(0, index);
  const match = value.slice(index, index + word.length);
  const after = value.slice(index + word.length);
  const style: CSSProperties = {
    color: emphasis.style === "accent" || emphasis.style === "italic_accent" ? theme.accent : undefined,
    fontStyle: emphasis.style === "italic" || emphasis.style === "italic_accent" ? "italic" : undefined,
  };

  if (!after.trim()) {
    const lastWordMatch = before.match(/^(.*?)(\S+)[\s\u00a0]*$/);
    if (lastWordMatch) {
      return (
        <>
          {lastWordMatch[1]}
          <span style={{ whiteSpace: "nowrap" }}>
            {lastWordMatch[2]}
            {"\u00a0"}
            <span data-spec-emphasis={emphasis.style} style={style}>
              {match}
            </span>
          </span>
          {after}
        </>
      );
    }
  }

  return (
    <>
      {before}
      <span data-spec-emphasis={emphasis.style} style={style}>
        {match}
      </span>
      {after}
    </>
  );
}

function balanceTextValue(block: TextBlock, value: string): string {
  if (block.role !== "headline" && block.role !== "body") return value;
  const normalized = value.trim().replace(/\s+/g, " ");
  const words = normalized.split(" ");
  const finalWord = words.at(-1);
  if (words.length < 3 || !finalWord || finalWord.length > 8) return normalized;

  const balancedWords = [...words];
  balancedWords.splice(words.length - 2, 2, `${words[words.length - 2]}\u00a0${finalWord}`);
  return balancedWords.join(" ");
}

function imageFrameStyle(theme: Theme, block: Extract<ToggledLayoutSpecV1Block, { type: "image" }>): CSSProperties {
  if (block.treatment === "floating") {
    return { overflow: "visible" };
  }
  if (block.treatment === "full_bleed") {
    return { overflow: "hidden" };
  }
  if (block.frame === "none") {
    return { overflow: "hidden" };
  }
  if (block.frame === "circle") {
    return {
      overflow: "hidden",
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 999,
    };
  }
  if (block.frame === "editorial_crop") {
    return {
      overflow: "hidden",
      background: theme.surface,
      borderTop: `1px solid ${theme.border}`,
      borderBottom: `1px solid ${theme.border}`,
      borderRadius: 0,
    };
  }
  if (block.frame === "thin") {
    return {
      overflow: "hidden",
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      padding: 10,
    };
  }
  return {
    overflow: "hidden",
    background: theme.surface,
    border: `1px solid ${theme.border}`,
    borderRadius: theme.radiusInner,
    padding: 14,
  };
}

function imageClass(block: Extract<ToggledLayoutSpecV1Block, { type: "image" }>): string {
  if (block.treatment === "floating") return "h-full w-full object-contain";
  return block.fit === "contain" ? "h-full w-full object-contain" : "h-full w-full object-cover";
}

function imageStyle(block: Extract<ToggledLayoutSpecV1Block, { type: "image" }>): CSSProperties {
  if (block.treatment === "floating") return { objectPosition: "center" };
  if (block.frame === "editorial_crop") return { objectPosition: "center 46%" };
  return {};
}

function panelStyle(theme: Theme, block: Extract<ToggledLayoutSpecV1Block, { type: "panel" }>): CSSProperties {
  const background = {
    surface: theme.surface,
    accent: theme.accent,
    translucent: "rgba(255,255,255,0.74)",
    caption_strip: "rgba(255,253,252,0.9)",
  }[block.tone];
  const borderRadius = {
    none: 0,
    soft: theme.radiusInner,
    rounded: theme.radiusCard,
  }[block.radius];
  const borderStyle = block.tone === "caption_strip"
    ? { borderTop: `1px solid ${theme.border}`, borderBottom: `1px solid ${theme.border}` }
    : block.tone === "translucent"
      ? { border: `1px solid ${theme.border}`, backdropFilter: "blur(8px)" }
      : {};
  return { background, borderRadius, ...borderStyle };
}

function dividerStyle(theme: Theme, block: Extract<ToggledLayoutSpecV1Block, { type: "divider" }>): CSSProperties {
  const color = block.tone === "accent" ? theme.accent : theme.border;
  const base: CSSProperties = {
    ...areaStyle(block.area, block.layer),
    display: "flex",
    alignItems: "center",
    justifyContent: block.style === "short_rule" ? "flex-start" : "center",
  };

  if (block.style === "vertical_rule") {
    return {
      ...base,
      width: 1,
      borderLeft: `1px solid ${color}`,
    };
  }

  return {
    ...base,
    borderTop: `1px solid ${color}`,
    width: block.style === "short_rule" ? `${Math.max(8, block.area.w * 5)}%` : base.width,
  };
}

function textureStyle(texture: NonNullable<ToggledLayoutSpecV1["canvas"]["texture"]> | undefined): CSSProperties | null {
  if (!texture || texture === "none") return null;
  if (texture === "soft_paper") {
    return {
      backgroundImage: "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.5) 0, rgba(255,255,255,0) 34%), linear-gradient(135deg, rgba(0,0,0,0.025) 0 1px, transparent 1px 8px)",
      opacity: 0.6,
    };
  }
  return {
    backgroundImage: "radial-gradient(circle, rgba(45,41,38,0.11) 0 0.6px, transparent 0.8px)",
    backgroundSize: "8px 8px",
    opacity: 0.16,
  };
}

function overlayStyle(theme: Theme, overlay: NonNullable<ToggledLayoutSpecV1["canvas"]["overlay"]> | undefined): CSSProperties | null {
  if (!overlay || overlay === "none") return null;
  if (overlay === "top_fade") {
    return { background: "linear-gradient(to bottom, rgba(0,0,0,0.32), rgba(0,0,0,0))" };
  }
  if (overlay === "bottom_fade") {
    return { background: "linear-gradient(to top, rgba(0,0,0,0.38), rgba(0,0,0,0))" };
  }
  return {
    background: `radial-gradient(circle at center, rgba(0,0,0,0) 38%, ${theme.text}1f 100%)`,
  };
}

function renderTextBlock(theme: Theme, fields: ToggledFieldsV1, block: TextBlock) {
  const value = balanceTextValue(block, fieldText(fields, block.field));
  const dataField = blockField(block);

  return (
    <div
      key={block.id}
      data-field={dataField}
      data-spec-block={block.id}
      className={textClass(theme, block)}
      style={{ ...areaStyle(block.area, block.layer), ...textStyle(theme, block) }}
    >
      {renderEmphasizedText(theme, block, value)}
    </div>
  );
}

function stackVirtualTextBlock(block: TextStackBlock, item: StackItem): TextBlock {
  const role = item === "headline" ? "headline" : item === "subtitle" ? "body" : item === "cta" ? "cta" : "label";
  return {
    id: `${block.id}-${item}`,
    type: "text",
    field: stackItemField(item),
    area: block.area,
    role,
    align: block.align,
    scale: item === "headline" ? block.headlineScale : item === "subtitle" ? block.bodyScale ?? "xs" : "xs",
    tone: item === "headline" ? block.tone ?? "text" : item === "cta" ? "accent" : "muted",
    emphasis: item === "headline" ? block.headlineEmphasis : undefined,
    fontRole: item === "headline" ? "display" : item === "eyebrow" || item === "cta" ? "label" : "body",
    layer: block.layer,
  };
}

function stackGap(block: TextStackBlock, afterItem: StackItem): number {
  const rhythm = block.rhythm;
  if (afterItem === "eyebrow") return rhythm === "tight" ? 18 : rhythm === "editorial" ? 28 : 38;
  if (afterItem === "headline") return rhythm === "tight" ? 22 : rhythm === "editorial" ? 34 : 48;
  if (afterItem === "subtitle") return block.ctaTreatment === "integrated"
    ? rhythm === "tight" ? 12 : rhythm === "editorial" ? 18 : 24
    : rhythm === "tight" ? 20 : rhythm === "editorial" ? 30 : 40;
  return 0;
}

function renderStackDivider(theme: Theme, block: TextStackBlock) {
  return (
    <div
      aria-hidden="true"
      data-spec-stack-divider={block.divider}
      style={{
        alignSelf: block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start",
        width: block.align === "center" ? 150 : 162,
        borderTop: `1px solid ${theme.border}`,
      }}
    />
  );
}

function renderTextStackBlock(theme: Theme, fields: ToggledFieldsV1, block: TextStackBlock) {
  const alignItems = block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start";
  const textAlign = block.align;
  const padding = block.rhythm === "tight" ? 28 : block.rhythm === "editorial" ? 42 : 58;
  const visibleItems = block.items.filter((item) => item !== "cta" || block.ctaTreatment !== "none");

  return (
    <div
      key={block.id}
      data-spec-block={block.id}
      data-spec-text-stack={block.rhythm}
      className="flex min-h-0 flex-col justify-center overflow-visible"
      style={{
        ...areaStyle(block.area, block.layer),
        alignItems,
        boxSizing: "border-box",
        color: textTone(theme, block.tone ?? "text"),
        padding,
        textAlign,
      }}
    >
      {visibleItems.map((item, index) => {
        const textBlock = stackVirtualTextBlock(block, item);
        const rawValue = fieldText(fields, textBlock.field);
        const value = item === "headline" || item === "subtitle" ? balanceTextValue(textBlock, rawValue) : rawValue;
        if (!value) return null;
        const dataField = item === "headline" ? "headline" : item === "subtitle" ? "subheading" : item;
        const isLast = index === visibleItems.length - 1;
        const showDivider = block.divider === "below_subtitle" && item === "subtitle"
          || block.divider === "above_cta" && visibleItems[index + 1] === "cta";

        return (
          <div key={item} className="flex min-h-0 flex-col" style={{ alignItems, marginBottom: isLast ? 0 : stackGap(block, item) }}>
            <div
              data-field={dataField}
              className={cn(
                fontRoleClass(theme, textBlock),
                textScaleClass(textBlock),
                item === "headline" && "font-medium [text-wrap:balance]",
                item === "eyebrow" && "font-medium uppercase tracking-[0.22em]",
                item === "subtitle" && "font-normal leading-tight [text-wrap:balance]",
                item === "cta" && "font-medium uppercase tracking-[0.22em]",
              )}
              style={{
                color: item === "cta" ? theme.accent : textTone(theme, textBlock.tone),
                lineHeight: item === "headline" ? 1.02 : item === "subtitle" ? 1.18 : 1.2,
                maxWidth: "100%",
                textWrap: item === "headline" || item === "subtitle" ? "balance" : undefined,
              }}
            >
              {item === "headline" ? renderEmphasizedText(theme, textBlock, value) : value}
            </div>
            {showDivider ? (
              <div style={{ marginTop: block.rhythm === "tight" ? 16 : 22 }}>
                {renderStackDivider(theme, block)}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function renderImageBlock(theme: Theme, fields: ToggledFieldsV1, block: Extract<ToggledLayoutSpecV1Block, { type: "image" }>) {
  const image = fields.image?.trim() || fields.images?.find((item) => item.trim()) || TOGGLED_TEMPLATE_FALLBACK_IMAGE;

  return (
    <div
      key={block.id}
      data-spec-block={block.id}
      data-brand-image-frame={block.frame}
      data-brand-image-treatment={block.treatment ?? "normal"}
      className="min-h-0"
      style={{ ...areaStyle(block.area, block.layer), ...imageFrameStyle(theme, block) }}
    >
      <img
        data-field="hero"
        src={image}
        alt=""
        className={imageClass(block)}
        style={imageStyle(block)}
      />
      {block.treatment === "muted_overlay" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "rgba(245,242,235,0.42)" }}
        />
      ) : null}
    </div>
  );
}

function renderBrandMarkBlock(theme: Theme, fields: ToggledFieldsV1, businessName: string, block: Extract<ToggledLayoutSpecV1Block, { type: "brand_mark" }>) {
  const logoUrl = fields.showLogo === false ? "" : fields.logoUrl?.trim() ?? "";
  const opacity = block.treatment === "prominent" ? 1 : block.treatment === "normal" ? 0.82 : 0.62;
  const maxHeight = block.treatment === "prominent" ? 116 : block.treatment === "normal" ? 86 : 62;

  return (
    <div
      key={block.id}
      data-spec-block={block.id}
      className="flex items-start justify-end overflow-hidden"
      style={{ ...areaStyle(block.area, block.layer), color: theme.text }}
    >
      {logoUrl ? (
        <img
          data-field="logo"
          src={logoUrl}
          alt={businessName.slice(0, 80)}
          className="max-h-full max-w-full object-contain"
          style={{ maxHeight, opacity }}
        />
      ) : (
        <span data-field="logo" className="text-[22px] font-medium" style={{ opacity }}>
          {businessName}
        </span>
      )}
    </div>
  );
}

export function SpecLayoutRenderer({
  theme,
  fields,
  spec,
  businessName,
}: {
  theme: Theme;
  fields: ToggledFieldsV1;
  spec: ToggledLayoutSpecV1;
  businessName: string;
}) {
  return (
    <div
      className="relative h-full min-h-0 w-full flex-1 overflow-hidden"
      data-layout-spec-version="1"
      data-layout-spec-template={spec.baseTemplate}
      data-layout-spec-texture={spec.canvas.texture ?? "none"}
      data-layout-spec-overlay={spec.canvas.overlay ?? "none"}
      style={{ background: canvasBackground(theme, spec.canvas.background), color: theme.text }}
    >
      {textureStyle(spec.canvas.texture) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 1, ...textureStyle(spec.canvas.texture)! }}
        />
      ) : null}
      {spec.blocks
        .slice()
        .sort((a, b) => a.layer - b.layer)
        .map((block) => {
          if (block.type === "image") return renderImageBlock(theme, fields, block);
          if (block.type === "text") return renderTextBlock(theme, fields, block);
          if (block.type === "text_stack") return renderTextStackBlock(theme, fields, block);
          if (block.type === "brand_mark") return renderBrandMarkBlock(theme, fields, businessName, block);
          if (block.type === "divider") {
            return <div key={block.id} data-spec-block={block.id} data-spec-divider={block.style} style={dividerStyle(theme, block)} />;
          }
          return (
            <div
              key={block.id}
              data-spec-block={block.id}
              data-spec-panel-tone={block.tone}
              style={{ ...areaStyle(block.area, block.layer), ...panelStyle(theme, block) }}
            />
          );
        })}
      {overlayStyle(theme, spec.canvas.overlay) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 15, ...overlayStyle(theme, spec.canvas.overlay)! }}
        />
      ) : null}
    </div>
  );
}
