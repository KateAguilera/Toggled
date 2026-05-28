/**
 * SVG Template Renderer
 * 
 * Renders SVG templates by:
 * 1. Injecting brand colors into CSS variables
 * 2. Replacing text content by element ID
 * 3. Replacing image hrefs by element ID
 * 
 * This uses simple string replacement for MVP.
 * Future: Will be loaded into Fabric.js for drag-and-drop editing.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Palette } from 'lucide-react';
import { SVGTemplate } from '@/config/svgTemplates';
import { sanitizeColor, getTextColorForBackground } from '@/lib/utils';
import { sanitizeSvgHtml } from '@/lib/svg-purify-config';
import { parseLayerStyleOverrides } from '@/lib/layerStyleOverrides';

interface Creative {
  id: string;
  layout_type: string;
  background_image_url: string | null;
  image_a_url?: string | null;
  image_b_url?: string | null;
  header_text: string | null;
  description_text: string | null;
  cta_text: string | null;
  content_text?: string | null;
  airdrop_ignore_color?: string | null;
  airdrop_accept_color?: string | null;
  show_header: boolean;
  show_description: boolean;
  show_cta: boolean;
  show_logo: boolean;
  brand_logo_url: string | null;
  header_color: string | null;
  description_color: string | null;
  cta_text_color: string | null;
  cta_bg_color: string | null;
  header_font_size: number | null;
  description_font_size: number | null;
  cta_font_size: number | null;
  font_family: string | null;
}

interface SVGTemplateRendererProps {
  template: SVGTemplate;
  creative: Creative;
  brandLogoUrl?: string | null;
  className?: string;
  onRendered?: (svgString: string) => void;
  editable?: boolean;
  onTextEdit?: (textId: string, newValue: string) => void;
  onTextColorChange?: (textId: string, color: string) => void;
  onTextAIRewrite?: (textId: string, currentValue: string) => Promise<string>;
  brandColors?: string[];
  showLogo?: boolean;
  logoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  logoSize?: number;
}

/**
 * Inject brand colors into SVG CSS
 */
function injectBrandColors(
  svgString: string,
  template: SVGTemplate,
  creative: Creative
): string {
  let result = svgString;

  // Build CSS variable replacements
  const colorReplacements: Record<string, string> = {};
  
  template.colorVariables.forEach(({ variable, bind, fallback }) => {
    // If bind is 'none', always use fallback (fixed design color)
    if (bind === 'none') {
      colorReplacements[variable] = fallback;
      return;
    }

    const creativeValue = (creative as Record<string, unknown>)[bind];
    const colorStr = typeof creativeValue === 'string' ? creativeValue.trim() : '';
    colorReplacements[variable] = sanitizeColor(colorStr || fallback, fallback);
  });

  // Replace the :root CSS block with brand colors
  const cssVariableBlock = Object.entries(colorReplacements)
    .map(([variable, value]) => `        ${variable}: ${value};`)
    .join('\n');

  // Find and replace the :root block
  const rootPattern = /:root\s*\{[^}]*\}/s;
  if (rootPattern.test(result)) {
    result = result.replace(
      rootPattern,
      `:root {\n${cssVariableBlock}\n      }`
    );
  } else {
    if (import.meta.env.DEV) {
      console.warn('[SVGTemplateRenderer] No :root block found in SVG');
    }
  }

  return result;
}

/**
 * Escape text for safe insertion into SVG/XML content.
 * Prevents XSS by encoding characters that could break out of text nodes.
 */
function escapeXmlText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Replace text content in SVG by element ID
 * Handles both direct text content and <tspan> children (Figma format)
 * Also supports simple placeholder replacement like {{HEADLINE_PLACEHOLDER}}
 *
 * All user-supplied values are XML-escaped before injection to prevent XSS
 * when the resulting SVG is rendered via dangerouslySetInnerHTML.
 */
function replaceTextContent(
  svgString: string,
  template: SVGTemplate,
  creative: Creative
): string {
  let result = svgString;

  template.editableText.forEach(({ id, bind, defaultValue }) => {
    const rawValue = (creative as Record<string, unknown>)[bind];
    const value = rawValue === undefined || rawValue === null ? defaultValue : String(rawValue);
    if (value === undefined || value === null) return;

    const safeValue = escapeXmlText(value);

    // Method 1: Simple placeholder replacement (e.g., {{HEADLINE_PLACEHOLDER}})
    // This is the easiest approach for custom templates
    const placeholderPattern = `{{${id.toUpperCase().replace(/-/g, '_')}_PLACEHOLDER}}`;
    if (result.includes(placeholderPattern)) {
      result = result.replace(new RegExp(placeholderPattern, 'g'), safeValue);
      return;
    }

    // Method 2: ID-based regex replacement (legacy templates)
    // Pattern 1: Text with <tspan> (Figma format)
    // <text id="..." ...><tspan x="..." y="...">OLD TEXT</tspan></text>
    const tspanPattern = new RegExp(
      `(<text[^>]*id="${id}"[^>]*>\\s*<tspan[^>]*>)([^<]*)(</tspan>\\s*</text>)`,
      'gs'
    );

    if (tspanPattern.test(result)) {
      result = result.replace(tspanPattern, (match, opening, oldText, closing) => {
        return `${opening}${safeValue}${closing}`;
      });
    } else {
      // Pattern 2: Direct text content
      // <text id="..." ...>OLD TEXT</text>
      const textPattern = new RegExp(
        `(<text[^>]*id="${id}"[^>]*>)([^<]*)(</text>)`,
        'gs'
      );

      result = result.replace(textPattern, (match, opening, oldText, closing) => {
        return `${opening}${safeValue}${closing}`;
      });
    }
  });

  return result;
}

/**
 * Apply per-text color overrides (e.g. header/subheader) by injecting inline style fill.
 * Inline styles take precedence over presentation attributes/classes in SVG.
 */
function applyTextColorOverrides(
  svgString: string,
  template: SVGTemplate,
  creative: Creative
): string {
  let result = svgString;
  const hasImageBackground =
    (typeof creative.background_image_url === 'string' && creative.background_image_url.trim() !== '') ||
    (typeof creative.image_a_url === 'string' && creative.image_a_url.trim() !== '') ||
    (typeof creative.image_b_url === 'string' && creative.image_b_url.trim() !== '');

  const getColorForBind = (bind: string): string | null => {
    if (bind === 'header_text') {
      const raw = creative.header_color || null;
      if (!raw) return null;
      return getTextColorForBackground(raw, hasImageBackground ? 'image' : 'solid');
    }
    if (bind === 'description_text') {
      const raw = creative.description_color || null;
      if (!raw) return null;
      return getTextColorForBackground(raw, hasImageBackground ? 'image' : 'solid');
    }
    if (bind === 'cta_text' || bind === 'cta_message') {
      return hasImageBackground ? '#ffffff' : (creative.cta_text_color || null);
    }
    return null;
  };

  const { textColors: layerTextColors } = parseLayerStyleOverrides(
    (creative as { layer_style_overrides?: unknown }).layer_style_overrides,
  );

  const headerShadowStyle = ' filter: drop-shadow(0 1px 4px rgba(0,0,0,0.6));';
  const descriptionShadowStyle = ' filter: drop-shadow(0 1px 6px rgba(0,0,0,0.85));';

  template.editableText.forEach(({ id, bind }) => {
    const overrideFromLayer = layerTextColors?.[id];
    // Special-case AirDrop action labels so they can be independently colored.
    const color =
      overrideFromLayer && overrideFromLayer.trim()
        ? overrideFromLayer
        : id === 'airdrop-ignore'
          ? creative.airdrop_ignore_color || null
          : id === 'airdrop-accept'
            ? creative.airdrop_accept_color || null
            : getColorForBind(bind);
    if (!color || color.trim() === '') return;
    const safeColor = sanitizeColor(color);
    const needsHeaderShadow = hasImageBackground && bind === 'header_text';
    const needsDescriptionShadow = hasImageBackground && bind === 'description_text';
    const needsCtaShadow = hasImageBackground && (bind === 'cta_text' || bind === 'cta_message');
    const extraStyle = needsDescriptionShadow
      ? descriptionShadowStyle
      : needsHeaderShadow || needsCtaShadow
        ? headerShadowStyle
        : '';

    const openTagPattern = new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*)(>)`, 'g');
    result = result.replace(openTagPattern, (match, beforeClose, close) => {
      // If there's already a style attribute, append fill; otherwise add style.
      if (/\sstyle="[^"]*"/.test(beforeClose)) {
        return beforeClose.replace(/\sstyle="([^"]*)"/, (_m, styleVal) => {
          const next = `${styleVal}; fill: ${safeColor};${extraStyle}`;
          return ` style="${next}"`;
        }) + close;
      }
      return `${beforeClose} style="fill: ${safeColor};${extraStyle}"${close}`;
    });
  });

  return result;
}

/**
 * Replace image hrefs in SVG by element ID or placeholder
 * Uses template-specific default image when creative.background_image_url is empty
 */
/**
 * Escape a string for safe use inside an XML/SVG attribute value.
 * Prevents attribute breakout and injection.
 */
function escapeXmlAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Validate that a URL is safe for use in an SVG image href.
 * Blocks javascript:, data: (except known image types), and other dangerous protocols.
 */
function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:')) return false;
  if (trimmed.startsWith('vbscript:')) return false;
  // Allow data: only for known image MIME types
  if (trimmed.startsWith('data:') && !trimmed.startsWith('data:image/')) return false;
  return true;
}

function replaceImageHrefs(
  svgString: string,
  template: SVGTemplate,
  creative: Creative
): string {
  let result = svgString;

  template.editableImages.forEach(({ id, bind }) => {
    const creativeValue = (creative as Record<string, unknown>)[bind];
    const cvStr = typeof creativeValue === 'string' ? creativeValue.trim() : '';
    // Use creative value if provided, otherwise use template-specific default (or empty string)
    const value = cvStr || template.defaultImageUrl || '';

    if (!isSafeImageUrl(value)) return;
    const safeValue = escapeXmlAttr(value);

    // Method 1: Simple placeholder replacement (e.g., {{IMAGE_PLACEHOLDER}})
    const placeholderPattern = '{{IMAGE_PLACEHOLDER}}';
    if (result.includes(placeholderPattern)) {
      result = result.replace(new RegExp(placeholderPattern, 'g'), safeValue);
      return;
    }

    // Method 2: ID-based regex replacement (legacy templates)
    if (!value) return;

    // Find image element with this ID and replace href
    // Pattern: <image id="t3-img-a" ... href="OLD_URL" />
    const imagePattern = new RegExp(
      `(<image[^>]*id="${id}"[^>]*href=")([^"]*)(")`,
      'g'
    );

    result = result.replace(imagePattern, (match, opening, oldUrl, closing) => {
      return `${opening}${safeValue}${closing}`;
    });

    // Also support xlink:href
    const xlinkPattern = new RegExp(
      `(<image[^>]*id="${id}"[^>]*xlink:href=")([^"]*)(")`,
      'g'
    );

    result = result.replace(xlinkPattern, (match, opening, oldUrl, closing) => {
      return `${opening}${safeValue}${closing}`;
    });
  });

  return result;
}

/**
 * When background is an image, inject a semi-transparent scrim rect behind the text area
 * so headline/description stay readable. Scrim is inserted before the earliest of ALL
 * editable text (header, description, CTA) so it sits behind every text layer.
 */
function injectScrimForImageBackground(
  svgString: string,
  template: SVGTemplate,
  creative: Creative
): string {
  const hasImageBackground =
    (typeof creative.background_image_url === 'string' && creative.background_image_url.trim() !== '') ||
    (typeof creative.image_a_url === 'string' && creative.image_a_url.trim() !== '') ||
    (typeof creative.image_b_url === 'string' && creative.image_b_url.trim() !== '');
  if (!hasImageBackground) return svgString;

  const textIds = template.editableText.map((t) => t.id);
  if (textIds.length === 0) return svgString;

  let earliest = svgString.length;
  for (const id of textIds) {
    const pattern = new RegExp(`<text\\b[^>]*\\bid="${id}"`, 'i');
    const match = svgString.match(pattern);
    if (match && match.index !== undefined) earliest = Math.min(earliest, match.index);
  }
  if (earliest === svgString.length) return svgString;

  const scrimRect =
    '<rect x="0" y="15%" width="100%" height="70%" fill="rgba(0,0,0,0.45)" style="pointer-events:none"/>';
  return svgString.slice(0, earliest) + scrimRect + svgString.slice(earliest);
}

/**
 * Process SVG template with creative data
 */
export function processTemplate(
  template: SVGTemplate,
  creative: Creative
): string {
  let svg = template.svg;

  // 1. Inject brand colors
  svg = injectBrandColors(svg, template, creative);

  // 2. Replace text content
  svg = replaceTextContent(svg, template, creative);

  // 3. Apply per-text color overrides (header/subheader)
  svg = applyTextColorOverrides(svg, template, creative);

  // 4. Replace image hrefs
  svg = replaceImageHrefs(svg, template, creative);

  // 5. Scrim behind text when background is image
  svg = injectScrimForImageBackground(svg, template, creative);

  return svg;
}

/**
 * SVG Template Renderer Component with Inline Editing
 */
export function SVGTemplateRenderer({
  template,
  creative,
  brandLogoUrl,
  className = '',
  onRendered,
  editable = false,
  onTextEdit,
  onTextColorChange,
  onTextAIRewrite,
  brandColors = [],
  showLogo = false,
  logoPosition = 'bottom-right',
  logoSize = 1.0,
}: SVGTemplateRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const [processedSVG, setProcessedSVG] = useState<string>('');
  const [editingField, setEditingField] = useState<{
    id: string;
    label: string;
    value: string;
    anchor: { clientX: number; clientY: number };
  } | null>(null);

  useEffect(() => {
    const svg = processTemplate(template, creative);
    setProcessedSVG(svg);
    onRendered?.(svg);
    
    if (import.meta.env.DEV) {
      console.log('[SVGTemplateRenderer] Rendered template:', template.id);
      console.log('[SVGTemplateRenderer] Creative colors:', {
        cta_bg_color: creative.cta_bg_color,
        header_color: creative.header_color,
        cta_text_color: creative.cta_text_color,
      });
    }
  }, [template, creative, onRendered]);

  useEffect(() => {
    if (!editable || !svgRef.current) return;

    // Make text elements clickable
    const svgElement = svgRef.current.querySelector('svg');
    if (!svgElement) return;

    const handleTextClick = (e: MouseEvent) => {
      const target = e.target as SVGElement;
      const textElement = target.closest('text');
      
      if (!textElement) return;
      
      const textId = textElement.getAttribute('id');
      if (!textId) return;

      // Find the corresponding editable text config
      const textConfig = template.editableText.find(t => t.id === textId);
      if (!textConfig) return;

      e.stopPropagation();
      
      // Get current text value
      const tspan = textElement.querySelector('tspan');
      const currentValue = tspan?.textContent || textElement.textContent || '';

      // Anchor editor to the click point in viewport coordinates.
      setEditingField({
        id: textConfig.id,
        label: textConfig.label,
        value: currentValue,
        anchor: { clientX: e.clientX, clientY: e.clientY },
      });
    };

    // Add click listeners to all editable text elements
    template.editableText.forEach(({ id }) => {
      const textElement = svgElement.querySelector(`text[id="${id}"]`);
      if (textElement) {
        (textElement as SVGTextElement).style.cursor = 'pointer';
        (textElement as SVGTextElement).style.opacity = '0.8';
        textElement.addEventListener('click', handleTextClick as any);
        
        // Add hover effect
        textElement.addEventListener('mouseenter', () => {
          (textElement as SVGTextElement).style.opacity = '1';
        });
        textElement.addEventListener('mouseleave', () => {
          (textElement as SVGTextElement).style.opacity = '0.8';
        });
      }
    });

    return () => {
      // Cleanup listeners
      template.editableText.forEach(({ id }) => {
        const textElement = svgElement.querySelector(`text[id="${id}"]`);
        if (textElement) {
          textElement.removeEventListener('click', handleTextClick as any);
        }
      });
    };
  }, [editable, template, processedSVG]);

  const handleSaveEdit = (newValue: string) => {
    if (editingField && onTextEdit) {
      onTextEdit(editingField.id, newValue);
    }
    setEditingField(null);
  };

  const handleCancelEdit = () => {
    setEditingField(null);
  };

  // Calculate logo position styles based on logoPosition prop
  const getLogoStyles = (): React.CSSProperties => {
    const baseSize = 150; // Base logo size in pixels (increased for 1080x1350 canvas)
    const scaledSize = baseSize * logoSize;
    const offset = 30; // Offset from edges in pixels

    const baseStyles: React.CSSProperties = {
      position: 'absolute',
      width: `${scaledSize}px`,
      height: 'auto',
      objectFit: 'contain',
      zIndex: 10,
      pointerEvents: 'none', // Don't interfere with text editing
    };

    switch (logoPosition) {
      case 'top-left':
        return { ...baseStyles, top: `${offset}px`, left: `${offset}px` };
      case 'top-right':
        return { ...baseStyles, top: `${offset}px`, right: `${offset}px` };
      case 'bottom-left':
        return { ...baseStyles, bottom: `${offset}px`, left: `${offset}px` };
      case 'bottom-right':
        return { ...baseStyles, bottom: `${offset}px`, right: `${offset}px` };
      case 'center':
        return {
          ...baseStyles,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        };
      default:
        return { ...baseStyles, bottom: `${offset}px`, right: `${offset}px` };
    }
  };

  return (
    <div
      ref={containerRef}
      className={`svg-template-container ${className}`}
      style={{
        width: '100%',
        maxWidth: '1080px',
        aspectRatio: '4 / 5', // Maintains 4:5 ratio (1080:1350)
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        ref={svgRef}
        dangerouslySetInnerHTML={{ __html: sanitizeSvgHtml(processedSVG) }}
        style={{
          width: '100%',
          height: '100%',
        }}
      />
      
      {/* Logo Overlay */}
      {showLogo && brandLogoUrl && (
        <img
          src={brandLogoUrl}
          alt="Brand Logo"
          style={getLogoStyles()}
          onError={(e) => {
            console.error('[SVGTemplateRenderer] Failed to load logo:', brandLogoUrl);
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
      
      {/* Inline Text Editor */}
      {editable && editingField && (
        <InlineTextEditor
          textId={editingField.id}
          label={editingField.label}
          value={editingField.value}
          anchor={editingField.anchor}
          onSave={handleSaveEdit}
          onCancel={handleCancelEdit}
          brandColors={brandColors}
          onColorChange={(color) => onTextColorChange?.(editingField.id, color)}
          onAIRewrite={onTextAIRewrite}
        />
      )}
    </div>
  );
}

/**
 * Inline Text Editor Component
 */
interface InlineTextEditorProps {
  textId: string;
  label: string;
  value: string;
  anchor: { clientX: number; clientY: number };
  onSave: (value: string) => void;
  onCancel: () => void;
  brandColors?: string[];
  onColorChange?: (color: string) => void;
  onAIRewrite?: (textId: string, currentValue: string) => Promise<string>;
}

function InlineTextEditor({
  textId,
  label,
  value,
  anchor,
  onSave,
  onCancel,
  brandColors = [],
  onColorChange,
  onAIRewrite,
}: InlineTextEditorProps) {
  const [editValue, setEditValue] = useState(value);
  const [isGenerating, setIsGenerating] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>(() => ({
    left: anchor.clientX,
    top: anchor.clientY - 8,
  }));
  const [ready, setReady] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  } | null>(null);
  const uniqueBrandColors = useMemo(
    () => Array.from(new Set((brandColors || []).filter(Boolean))),
    [brandColors],
  );

  useEffect(() => {
    // Focus input on mount
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // Close on Escape and on outside click.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    const handlePointerDown = (e: PointerEvent) => {
      const el = popoverRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [onCancel]);

  // Drag handling (kept simple, clamped to viewport).
  useEffect(() => {
    if (!dragging) return;

    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    const margin = 8;

    const handleMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;

      const nextLeft = e.clientX - drag.offsetX;
      const nextTop = e.clientY - drag.offsetY;

      setPosition({
        left: clamp(nextLeft, margin, viewportW - drag.width - margin),
        top: clamp(nextTop, margin, viewportH - drag.height - margin),
      });
    };

    const handleUp = () => {
      setDragging(false);
      dragRef.current = null;
    };

    // Prevent text selection while dragging.
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp, { once: true });
    window.addEventListener('pointercancel', handleUp, { once: true });

    return () => {
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handleMove);
    };
  }, [dragging]);

  // Initial placement: just above the click; clamp into viewport.
  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const place = () => {
      const rect = el.getBoundingClientRect();
      const margin = 8;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;

      // Prefer above click; fall back below if not enough space.
      const preferredTop = anchor.clientY - rect.height - margin;
      const belowTop = anchor.clientY + margin;
      const top = preferredTop >= margin ? preferredTop : belowTop;

      const left = anchor.clientX;

      const clampedLeft = clamp(left, margin, viewportW - rect.width - margin);
      const clampedTop = clamp(top, margin, viewportH - rect.height - margin);

      setPosition({ left: clampedLeft, top: clampedTop });
      setReady(true);
    };

    // Allow one paint so we can measure real size.
    requestAnimationFrame(place);
  }, [anchor.clientX, anchor.clientY]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSave(editValue);
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleAIGenerate = async () => {
    if (!onAIRewrite) return;
    setIsGenerating(true);
    try {
      const next = await onAIRewrite(textId, editValue);
      if (typeof next === 'string' && next.trim()) {
        setEditValue(next.trim());
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const node = (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        left: `${position.left}px`,
        top: `${position.top}px`,
        zIndex: 2000,
        minWidth: '300px',
        opacity: ready ? 1 : 0,
        pointerEvents: ready ? 'auto' : 'none',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bg-card rounded-lg shadow-2xl border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <div
            className="flex items-center gap-2"
            style={{ cursor: dragging ? 'grabbing' : 'grab' }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              const el = popoverRef.current;
              if (!el) return;
              const rect = el.getBoundingClientRect();
              dragRef.current = {
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top,
                width: rect.width,
                height: rect.height,
              };
              setDragging(true);
              e.preventDefault();
              e.stopPropagation();
            }}
            title="Drag"
          >
            <span className="text-xs font-semibold text-foreground">{label}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowColors((v) => !v)}
              className="flex items-center justify-center w-7 h-7 rounded border border-border hover:bg-muted"
              title="Text color"
            >
              <Palette className="w-4 h-4 text-foreground" />
            </button>
            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={isGenerating}
              title="Enhance text"
              className="flex items-center gap-1 px-2 py-1 text-xs bg-accent/20 text-foreground rounded hover:bg-accent/30 disabled:opacity-50"
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM10 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 15zM10 7a3 3 0 100 6 3 3 0 000-6zM15.657 5.404a.75.75 0 10-1.06-1.06l-1.061 1.06a.75.75 0 001.06 1.06l1.06-1.06zM6.464 14.596a.75.75 0 10-1.06-1.06l-1.06 1.06a.75.75 0 001.06 1.06l1.06-1.06zM18 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 0118 10zM5 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 015 10zM14.596 15.657a.75.75 0 001.06-1.06l-1.06-1.061a.75.75 0 10-1.06 1.06l1.06 1.06zM5.404 6.464a.75.75 0 001.06-1.06l-1.06-1.06a.75.75 0 10-1.06 1.06l1.06 1.06z" />
              </svg>
              {isGenerating ? 'Generating…' : 'Enhance'}
            </button>
          </div>
        </div>

        {showColors && (
          <div className="mb-2 p-2 bg-muted border border-border rounded-md space-y-2">
            {uniqueBrandColors.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {uniqueBrandColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="w-6 h-6 rounded-full border border-border"
                    style={{ backgroundColor: c }}
                    title={c}
                    onClick={() => onColorChange?.(c)}
                  />
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="w-10 h-8 p-0 border-0 bg-transparent cursor-pointer"
                onChange={(e) => onColorChange?.(e.target.value)}
                title="Custom color"
              />
              <input
                type="text"
                className="flex-1 h-8 px-2 border border-border rounded text-xs font-mono bg-background"
                placeholder="#000000"
                onChange={(e) => onColorChange?.(e.target.value)}
              />
            </div>
          </div>
        )}
        
        <textarea
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-accent text-sm resize-none bg-background"
          rows={3}
          style={{ minWidth: '300px' }}
        />
        
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-muted-foreground">Enter to save, Esc to cancel</span>
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              className="px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              onClick={() => onSave(editValue)}
              className="px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Render in a portal so it isn't clipped/scaled by the preview container.
  return createPortal(node, document.body);
}

/**
 * Download SVG as PNG
 */
export async function downloadSVGAsPNG(
  svgString: string,
  filename: string = 'creative.png',
  scale: number = 2
): Promise<void> {
  const inlineSvgImages = async (
    svg: string,
  ): Promise<{ svg: string; hadFailures: boolean; failedUrls: string[] }> => {
    const failedUrls: string[] = [];
    const ensureRootNamespaces = (input: string, needsXlink: boolean) => {
      let output = input;
      if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(output)) {
        output = output.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      if (needsXlink && !/xmlns:xlink=/.test(output)) {
        output = output.replace(/<svg\b/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
      }
      return output;
    };

    const transparentPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
    const blobToDataUrl = (blob: Blob): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image blob'));
        reader.readAsDataURL(blob);
      });
    const escapeAttributeValue = (value: string) =>
      value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const imageUrlToDataUrl = (url: string): Promise<string> =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = image.naturalWidth || image.width;
          canvas.height = image.naturalHeight || image.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to create canvas context'));
            return;
          }
          ctx.drawImage(image, 0, 0);
          try {
            resolve(canvas.toDataURL('image/png'));
          } catch (error) {
            reject(error instanceof Error ? error : new Error('Failed to convert image to data URL'));
          }
        };
        image.onerror = () => reject(new Error('Failed to load image for inlining'));
        image.src = url;
      });

    const inlineByTag = async (tag: string): Promise<{ tag: string; hadFailure: boolean; usedXlink: boolean }> => {
      const hrefMatch = tag.match(/\b(?:href|xlink:href)="([^"]+)"/i);
      if (!hrefMatch?.[1] || hrefMatch[1].startsWith('data:')) {
        return { tag, hadFailure: false, usedXlink: /\bxlink:href=/.test(tag) };
      }

      const originalHref = hrefMatch[1];
      let resolvedUrl = originalHref;
      try {
        resolvedUrl = new URL(originalHref, window.location.origin).toString();
      } catch {
        failedUrls.push(originalHref);
        const updated = tag.replace(/\b(?:href|xlink:href)="[^"]*"/gi, (attr) => {
          return attr.startsWith('xlink:')
            ? `xlink:href="${transparentPng}"`
            : `href="${transparentPng}"`;
        });
        return { tag: updated, hadFailure: true, usedXlink: true };
      }

      try {
        const response = await fetch(resolvedUrl, { mode: 'cors', credentials: 'same-origin' });
        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.startsWith('image/')) {
            const blob = await response.blob();
            const dataUrl = escapeAttributeValue(await blobToDataUrl(blob));
            let updated = tag.replace(/\bhref="[^"]*"/i, `href="${dataUrl}"`);
            if (/\bxlink:href=/.test(updated)) {
              updated = updated.replace(/\bxlink:href="[^"]*"/i, `xlink:href="${dataUrl}"`);
            } else {
              updated = updated.replace(/<image\b/, `<image xlink:href="${dataUrl}"`);
            }
            return { tag: updated, hadFailure: false, usedXlink: true };
          }
          failedUrls.push(resolvedUrl);
        }
        if (!response.ok) {
          failedUrls.push(resolvedUrl);
        }
      } catch {
        // Ignore and try image fallback
      }

      try {
        const dataUrl = escapeAttributeValue(await imageUrlToDataUrl(resolvedUrl));
        let updated = tag.replace(/\bhref="[^"]*"/i, `href="${dataUrl}"`);
        if (/\bxlink:href=/.test(updated)) {
          updated = updated.replace(/\bxlink:href="[^"]*"/i, `xlink:href="${dataUrl}"`);
        } else {
          updated = updated.replace(/<image\b/, `<image xlink:href="${dataUrl}"`);
        }
        return { tag: updated, hadFailure: false, usedXlink: true };
      } catch {
        failedUrls.push(resolvedUrl);
        const updated = tag.replace(/\b(?:href|xlink:href)="[^"]*"/gi, (attr) => {
          return attr.startsWith('xlink:')
            ? `xlink:href="${transparentPng}"`
            : `href="${transparentPng}"`;
        });
        return { tag: updated, hadFailure: true, usedXlink: true };
      }
    };

    const inlineImagesByRegex = async (
      input: string,
    ): Promise<{ svg: string; hadFailures: boolean; failedUrls: string[] }> => {
      const imageTags = input.match(/<image\b[^>]*>/gi) || [];
      if (imageTags.length === 0) return { svg: input, hadFailures: false, failedUrls };

      let output = input;
      let hadFailures = false;
      let usedXlink = false;
      for (const tag of imageTags) {
        const result = await inlineByTag(tag);
        output = output.replace(tag, result.tag);
        hadFailures = hadFailures || result.hadFailure;
        usedXlink = usedXlink || result.usedXlink;
      }

      output = ensureRootNamespaces(output, usedXlink);
      if (failedUrls.length > 0) {
        if (import.meta.env.DEV) {
          console.warn('[downloadSVGAsPNG] Failed to inline images:', failedUrls);
        }
      }
      return { svg: output, hadFailures, failedUrls };
    };

    return inlineImagesByRegex(svg);
  };

  const repairSvg = (input: string) =>
    input.replace(/<stop([^>]*?)\/\s+(?=[^>]*>)/gi, '<stop$1 ');

  const normalizeSvg = (input: string): { svg: string; error?: string } => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(repairSvg(input), 'image/svg+xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) {
      return { svg: input, error: parseError.textContent?.trim() || 'SVG parse error' };
    }
    // Remove attributes that can trip up SVG->Image conversion in some browsers.
    doc.querySelectorAll('image[crossorigin]').forEach((node) => node.removeAttribute('crossorigin'));
    const serializer = new XMLSerializer();
    return { svg: serializer.serializeToString(doc.documentElement) };
  };

  let svgForExport = svgString;
  let inlineWarning: string | null = null;
  try {
    const inlined = await inlineSvgImages(svgString);
    svgForExport = inlined.svg;
    if (inlined.hadFailures) {
      const failedPreview = inlined.failedUrls.slice(0, 2).join(', ');
      inlineWarning =
        `Some images could not be inlined` +
        (failedPreview ? `: ${failedPreview}` : '') +
        (inlined.failedUrls.length > 2 ? '…' : '.');
    }
  } catch {
    inlineWarning = 'Failed to inline images.';
    svgForExport = svgString;
  }

  const normalized = normalizeSvg(svgForExport);
  svgForExport = normalized.svg;
  if (normalized.error && !inlineWarning) {
    inlineWarning = normalized.error;
  }

  return new Promise((resolve, reject) => {
    const parseSvgDimensions = (svg: string): { width: number; height: number } | null => {
      const viewBoxMatch = svg.match(/viewBox="([^"]+)"/i);
      if (viewBoxMatch?.[1]) {
        const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length >= 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
          return { width: parts[2], height: parts[3] };
        }
      }

      const widthMatch = svg.match(/\bwidth="([^"]+)"/i);
      const heightMatch = svg.match(/\bheight="([^"]+)"/i);
      if (widthMatch?.[1] && heightMatch?.[1]) {
        const width = parseFloat(widthMatch[1]);
        const height = parseFloat(heightMatch[1]);
        if (Number.isFinite(width) && Number.isFinite(height)) {
          return { width, height };
        }
      }

      return null;
    };

    // Create an image from SVG
    const img = new Image();
    const blob = new Blob([svgForExport], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const encodedUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgForExport)}`;
    let triedEncodedFallback = false;

    img.onload = () => {
      const parsed = parseSvgDimensions(svgForExport);
      const exportWidth = parsed?.width || img.naturalWidth || img.width;
      const exportHeight = parsed?.height || img.naturalHeight || img.height;
      if (!exportWidth || !exportHeight) {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to determine SVG dimensions for export'));
        return;
      }

      // Create canvas
      const canvas = document.createElement('canvas');
      const canvasWidth = Math.round(exportWidth * scale);
      const canvasHeight = Math.round(exportHeight * scale);
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      // Draw SVG to canvas
      ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);

      // Convert to PNG and download
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create blob'));
          return;
        }

        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();

        // Cleanup
        URL.revokeObjectURL(url);
        URL.revokeObjectURL(link.href);
        resolve();
      }, 'image/png');
    };

    img.onerror = () => {
      if (!triedEncodedFallback) {
        triedEncodedFallback = true;
        img.src = encodedUrl;
        return;
      }
      URL.revokeObjectURL(url);
      const suffix = inlineWarning ? ` ${inlineWarning}` : '';
      reject(new Error(`Failed to load SVG as image.${suffix}`));
    };

    img.src = url;
  });
}

