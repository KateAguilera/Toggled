import { useEffect, useMemo, useState, useRef, CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { imageMappings, textMappings, type TemplateId, type FieldName } from '@/campaigns/newClientStarter/mappings';
import { injectImages } from '@/utils/svgImageSlots';
import { ENABLE_PUBLIC_SVG_IMAGE_INJECTION } from '@/config/featureFlags';
import { loadPublicTemplateSvg } from '@/campaigns/publicCampaigns';

const overlaySvgCache = new Map<string, string>();
const overlaySvgInflight = new Map<string, Promise<string>>();

async function loadOverlaySvg(url: string): Promise<string> {
  const cached = overlaySvgCache.get(url);
  if (cached) return cached;

  const inflight = overlaySvgInflight.get(url);
  if (inflight) return inflight;

  const request = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load overlay SVG (HTTP ${res.status})`);
      }
      const text = await res.text();
      overlaySvgCache.set(url, text);
      return text;
    })
    .finally(() => {
      overlaySvgInflight.delete(url);
    });

  overlaySvgInflight.set(url, request);
  return request;
}

function extractSvgContent(svg: string): string {
  const match = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (match?.[1]) return match[1].trim();
  return svg.trim();
}

function injectOverlay(svg: string, overlaySvg: string): string {
  const content = extractSvgContent(overlaySvg);
  if (!content) return svg;
  const overlayLayer = `<g data-overlay="valentines">${content}</g>`;
  if (/<\/svg>\s*$/i.test(svg)) {
    return svg.replace(/<\/svg>\s*$/i, `${overlayLayer}</svg>`);
  }
  return svg + overlayLayer;
}

type RenderFields = Record<string, string | undefined>;

function replaceTextById(svg: string, textId: string, value: string): string {
  // Replace the ENTIRE content of the text element with new tspans
  const textPattern = new RegExp(
    `(<text[^>]*id="${escapeRegExp(textId)}"[^>]*>)([\\s\\S]*?)(</text>)`,
    'i'
  );
  
  return svg.replace(textPattern, (match, openTag, innerContent, closeTag) => {
    // Check if we should force centering
    // IDs like Header, Heading, Subheader usually want centering for dynamic text
    const shouldCenter = /Head(er|ing)|Sub(header|heading)|Title/i.test(textId);
    
    // Extract attributes from the first tspan to reuse
    const tspanMatch = innerContent.match(/<tspan([^>]*)>/);
    let firstAttrs = '';
    let xVal = '0';
    let style = '';
    
    if (tspanMatch) {
      firstAttrs = tspanMatch[1];
      const xMatch = firstAttrs.match(/x="([^"]*)"/);
      if (xMatch) xVal = xMatch[1];
    }
    
    // Inject text-anchor="middle" into openTag if forcing center
    let modifiedOpenTag = openTag;
    if (shouldCenter) {
      xVal = '540'; // Center of 1080 canvas
      
      // Add or replace text-anchor
      if (modifiedOpenTag.includes('text-anchor=')) {
        modifiedOpenTag = modifiedOpenTag.replace(/text-anchor="[^"]*"/, 'text-anchor="middle"');
      } else {
        modifiedOpenTag = modifiedOpenTag.replace('<text', '<text text-anchor="middle"');
      }
      
      // Remove xml:space="preserve" which might interfere
      modifiedOpenTag = modifiedOpenTag.replace(/xml:space="preserve"/, '');
    }
    
    const lines = value.split('\n');
    const newContent = lines.map((line, i) => {
      // For centered text, we ignore original attributes that might set specific x/y
      // We just use x=540 and dy
      
      if (shouldCenter) {
        if (i === 0) {
          // Keep original Y from first tspan if possible, but force X
          // We need to extract Y from firstAttrs
          const yMatch = firstAttrs.match(/y="([^"]*)"/);
          const yAttr = yMatch ? `y="${yMatch[1]}"` : '';
          return `<tspan x="${xVal}" ${yAttr}>${escapeXml(line)}</tspan>`;
        } else {
          return `<tspan x="${xVal}" dy="1.2em">${escapeXml(line)}</tspan>`;
        }
      }
      
      // Default behavior (left-aligned or original alignment)
      if (i === 0) {
        return `<tspan${firstAttrs}>${escapeXml(line)}</tspan>`;
      } else {
        return `<tspan x="${xVal}" dy="1.2em">${escapeXml(line)}</tspan>`;
      }
    }).join('');
    
    return `${modifiedOpenTag}${newContent}${closeTag}`;
  });
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeXml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Don't escape &#10; entity - it's already an entity
    .replace(/&amp;#10;/g, '&#10;');
}

function injectPrimary(svg: string, primary: string): string {
  // Recolor any element whose id is exactly "Primary" (case-insensitive), regardless of tag.
  // If it uses a gradient fill, recolor all stops in that gradient.
  const primaryRegex = /<([a-zA-Z0-9]+)([^>]*?)\bid=["']Primary["']([^>]*?)>/gi;

  const gradientIds = new Set<string>();

  svg = svg.replace(primaryRegex, (match, tagName, attrs1, attrs2) => {
    const attrs = `${attrs1}${attrs2}`;
    const gradientMatch = attrs.match(/fill="url\(#([^)]+)\)"/i);
    if (gradientMatch?.[1]) {
      gradientIds.add(gradientMatch[1]);
      return match; // keep as-is; we'll recolor the gradient stops later
    }

    // Replace or add a solid fill
    if (/\sfill="[^"]*"/i.test(match)) {
      return match.replace(/\sfill="[^"]*"/i, ` fill="${primary}"`);
    }
    return match.replace(`<${tagName}`, `<${tagName} fill="${primary}"`);
  });

  if (gradientIds.size === 0) return svg;

  // Recolor all gradients referenced by Primary elements
  gradientIds.forEach((gid) => {
    const gradOpen = new RegExp(`<([a-zA-Z]+Gradient)\\b[^>]*\\bid="${escapeRegExp(gid)}"[^>]*>`, 'i');
    const gradClose = new RegExp(`</[a-zA-Z]+Gradient>`, 'i');
    const start = svg.search(gradOpen);
    if (start === -1) return;

    const sliceFrom = svg.slice(start);
    const closeIdx = sliceFrom.search(gradClose);
    if (closeIdx === -1) return;
    const end = start + closeIdx + sliceFrom.match(gradClose)![0].length;
    const gradBlock = svg.slice(start, end);

    const updated = gradBlock.replace(/<stop([^>]*)>/gi, (stopTag, attrs) => {
      if (/stop-color=/i.test(stopTag)) {
        return stopTag.replace(/stop-color="[^"]*"/i, `stop-color="${primary}"`);
      }
      const trimmedAttrs = attrs.replace(/\s*\/\s*$/, '');
      const selfClosing = /\/>\s*$/.test(stopTag);
      return selfClosing
        ? `<stop${trimmedAttrs} stop-color="${primary}" />`
        : `<stop${trimmedAttrs} stop-color="${primary}">`;
    });

    svg = svg.slice(0, start) + updated + svg.slice(end);
  });

  return svg;
}

function replaceImagePathWithImage(svg: string, svgId: string, href: string, box: { x: number; y: number; width: number; height: number }): string {
  const imageTag = `<image id="${svgId}" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" preserveAspectRatio="xMidYMid slice" href="${escapeXml(href)}" />`;
  
  // Find the index of id="svgId"
  const idStr = `id="${svgId}"`;
  const idIndex = svg.indexOf(idStr);
  
  if (idIndex === -1) {
    console.warn(`[PublicCampaignRenderer] ID "${svgId}" not found in SVG`);
    return svg;
  }
  
  // Find the start of the tag (<) before idIndex
  const tagStart = svg.lastIndexOf('<', idIndex);
  if (tagStart === -1) return svg;
  
  // Find the end of the tag (>) after idIndex
  const tagEnd = svg.indexOf('>', idIndex);
  if (tagEnd === -1) return svg;
  
  const tagContent = svg.substring(tagStart, tagEnd + 1);
  const tagNameMatch = tagContent.match(/^<(\w+)/);
  if (!tagNameMatch) return svg;
  const tagName = tagNameMatch[1];
  
  // If self-closing (ends with />)
  if (tagContent.trim().endsWith('/>')) {
    return svg.substring(0, tagStart) + imageTag + svg.substring(tagEnd + 1);
  }
  
  // If not self-closing, find the closing tag </tagName>
  const closingTag = `</${tagName}>`;
  const closingIndex = svg.indexOf(closingTag, tagEnd);
  
  // Ensure the closing tag is reasonably close (avoid skipping too far)
  if (closingIndex !== -1) {
    return svg.substring(0, tagStart) + imageTag + svg.substring(closingIndex + closingTag.length);
  }
  
  // Fallback: replace just the opening tag
  return svg.substring(0, tagStart) + imageTag + svg.substring(tagEnd + 1);
}

// Generate a stable unique prefix per component instance to namespace SVG IDs
function useIdPrefix() {
  const counterRef = useRef<number | null>(null);
  if (counterRef.current === null) {
    counterRef.current = Math.floor(Math.random() * 1_000_000);
  }
  return `svgns_${counterRef.current}`;
}

// Namespace all id definitions and their references (url(#...), href="#...") to avoid collisions across multiple inline SVGs.
function namespaceSvgIds(svg: string, prefix: string): string {
  // id="foo" -> id="prefix__foo"
  svg = svg.replace(/\bid="([^"]+)"/g, (_m, id) => `id="${prefix}__${id}"`);

  // url(#foo) -> url(#prefix__foo)
  svg = svg.replace(/url\(#([^)]+)\)/g, (_m, id) => `url(#${prefix}__${id})`);

  // href="#foo" or xlink:href="#foo" -> href="#prefix__foo"
  svg = svg.replace(/\b(href|xlink:href)="#([^"]+)"/g, (_m, attr, id) => `${attr}="#${prefix}__${id}"`);

  return svg;
}

export interface PublicCampaignRendererProps {
  className?: string;
  campaignId: string;
  templateId: TemplateId;
  templateFile: string; // relative within campaign (e.g. templates/post_1_offer.svg)
  primary: string;
  fields: RenderFields;
  overlayPack?: string | null;
  image?: string;
  image_1?: string;
  image_2?: string;
  imageCropOffsets?: Record<string, { offsetX: number; offsetY: number }>;
  positioningSlot?: 'image' | 'image_1' | 'image_2' | null;
  onPositionChange?: (slot: 'image' | 'image_1' | 'image_2', offset: { offsetX: number; offsetY: number }) => void;
  onRenderedSvg?: (svg: string) => void;
  onFieldClick?: (field: keyof typeof textMappings[TemplateId], svgId: string) => void;
  onImageClick?: (slot: 'image' | 'image_1' | 'image_2') => void;
  fieldColors?: Partial<Record<FieldName, string>>;
  brandLogoUrl?: string | null;
  showLogo?: boolean;
  logoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  logoSize?: number;
}

export function PublicCampaignRenderer({
  className,
  campaignId,
  templateId,
  templateFile,
  primary,
  fields,
  overlayPack,
  image,
  image_1,
  image_2,
  imageCropOffsets,
  positioningSlot,
  onPositionChange,
  onRenderedSvg,
  onFieldClick,
  onImageClick,
  fieldColors,
  brandLogoUrl,
  showLogo = false,
  logoPosition = 'bottom-right',
  logoSize = 1.0,
}: PublicCampaignRendererProps) {
  const [rawSvg, setRawSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isFetchingTemplate, setIsFetchingTemplate] = useState(false);
  const [loadedTemplateId, setLoadedTemplateId] = useState<TemplateId | null>(null);
  const [overlaySvg, setOverlaySvg] = useState<string>('');
  const idPrefix = useIdPrefix();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ pointerId: number; x: number; y: number; offsetX: number; offsetY: number } | null>(null);

  const url = useMemo(() => `/Campaigns/${campaignId}/${templateFile}`, [campaignId, templateFile]);
  const overlayUrl = useMemo(() => {
    if (overlayPack === 'valentines') return '/overlays/valentines/heart_corner.svg';
    return null;
  }, [overlayPack]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setIsFetchingTemplate(true);

    console.log('[PublicCampaignRenderer] Loading SVG from:', url);

    loadPublicTemplateSvg(url)
      .then((text) => {
        if (!cancelled) {
          console.log('[PublicCampaignRenderer] SVG loaded successfully, length:', text.length);
          setRawSvg(text);
          setLoadedTemplateId(templateId);
        }
      })
      .catch((e) => {
        console.error('[PublicCampaignRenderer] Failed to load SVG:', e);
        if (!cancelled) setError(e?.message || 'Failed to load template');
      })
      .finally(() => {
        if (!cancelled) setIsFetchingTemplate(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url, templateId]);

  useEffect(() => {
    let cancelled = false;
    if (!overlayUrl) {
      setOverlaySvg('');
      return () => {
        cancelled = true;
      };
    }
    loadOverlaySvg(overlayUrl)
      .then((text) => {
        if (!cancelled) setOverlaySvg(text);
      })
      .catch((e) => {
        console.error('[PublicCampaignRenderer] Failed to load overlay SVG:', e);
        if (!cancelled) setOverlaySvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [overlayUrl]);

  const displayTemplateId = loadedTemplateId ?? templateId;

  const processedWithoutImages = useMemo(() => {
    if (!rawSvg) return '';
    let svg = rawSvg;

    console.log('[PublicCampaignRenderer] Processing SVG for template:', displayTemplateId);

    // Ensure SVG has proper viewBox and remove fixed width/height for scaling
    // Extract viewBox if present, or create one from width/height
    const viewBoxMatch = svg.match(/viewBox="([^"]+)"/);
    const widthMatch = svg.match(/width="([^"]+)"/);
    const heightMatch = svg.match(/height="([^"]+)"/);
    
    // Only set viewBox if not present
    if (!viewBoxMatch && widthMatch && heightMatch) {
      const w = widthMatch[1];
      const h = heightMatch[1];
      svg = svg.replace('<svg', `<svg viewBox="0 0 ${w} ${h}"`);
    } else if (viewBoxMatch && !svg.includes('<svg ')) {
      // Sometimes viewBox is there but width/height are missing or implicit
      // We don't need to do anything if viewBox exists, as it defines the coordinate system
    }
    
    // Force the root SVG to be responsive
    // 1. Remove width/height attributes from the root <svg> tag ONLY
    svg = svg.replace(/(<svg[^>]*)\s+width="[^"]+"/g, '$1');
    svg = svg.replace(/(<svg[^>]*)\s+height="[^"]+"/g, '$1');
    
    // 2. Add width="100%" height="100%" preserveAspectRatio="xMidYMid meet" to root <svg>
    // This ensures it scales down inside the container while maintaining aspect ratio
    if (!svg.includes('preserveAspectRatio')) {
      svg = svg.replace('<svg', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet"');
    } else {
      svg = svg.replace('<svg', '<svg width="100%" height="100%"');
    }

    // Primary
    svg = injectPrimary(svg, primary);

    // Text
    const tmap = textMappings[displayTemplateId];
    Object.entries(fields).forEach(([key, val]) => {
      if (val === undefined || val === null) return;
      const target = (tmap as any)[key];
      if (!target) return;
      if (target.kind === 'single') {
        svg = replaceTextById(svg, target.svgId, val);
      } else if (target.kind === 'lines') {
        const lines = val.split('\n');
        target.svgIds.forEach((svgId: string, i: number) => {
          svg = replaceTextById(svg, svgId, lines[i] ?? '');
        });
      }
    });

    // Apply per-field text colors
    if (fieldColors) {
      Object.entries(fieldColors).forEach(([key, color]) => {
        if (!color) return;
        const target = (tmap as any)[key];
        if (!target) return;
        const ids = target.kind === 'single' ? [target.svgId] : target.svgIds;
        ids.forEach((svgId: string) => {
          svg = applyTextFill(svg, svgId, color);
        });
      });
    }

    return svg;
  }, [rawSvg, displayTemplateId, primary, fields, fieldColors]);

  const processed = useMemo(() => {
    if (!processedWithoutImages) return '';
    let svg = processedWithoutImages;
    const imap = imageMappings[displayTemplateId];

    if (ENABLE_PUBLIC_SVG_IMAGE_INJECTION) {
      const slots: { slotName: string; box: { x: number; y: number; width: number; height: number }; href: string; offset?: { offsetX: number; offsetY: number } }[] = [];
      const makeHref = (img?: string | null) => {
        if (!img) return null;
        // Absolute URLs (uploaded images from Supabase storage) - use as-is
        if (img.startsWith('http://') || img.startsWith('https://')) return img;
        // Absolute paths - use as-is
        if (img.startsWith('/')) return img;
        // Relative paths - prefix with campaign folder
        return `/Campaigns/${campaignId}/${img}`;
      };

      if (imap?.kind === 'single') {
        const href = makeHref(image);
        if (href) {
          slots.push({ slotName: imap.svgId || 'image', box: imap.box, href, offset: imageCropOffsets?.image });
        }
      } else if (imap?.kind === 'pair') {
        const href1 = makeHref(image_1);
        const href2 = makeHref(image_2);
        if (href1) {
          slots.push({ slotName: imap.left.svgId || 'image_1', box: imap.left.box, href: href1, offset: imageCropOffsets?.image_1 });
        }
        if (href2) {
          slots.push({ slotName: imap.right.svgId || 'image_2', box: imap.right.box, href: href2, offset: imageCropOffsets?.image_2 });
        }
      }

      if (slots.length > 0) {
        svg = injectImages(svg, slots);
      }
    } else {
      // Legacy/simple injection by direct id replacement.
      const makeLegacyHref = (img: string) => {
        if (img.startsWith('http://') || img.startsWith('https://')) return img;
        if (img.startsWith('/')) return img;
        return `/Campaigns/${campaignId}/${img}`;
      };
      if (imap?.kind === 'single' && image) {
        const href = makeLegacyHref(image);
        svg = replaceImagePathWithImage(svg, imap.svgId, href, imap.box);
      }
      if (imap?.kind === 'pair' && image_1 && image_2) {
        const href1 = makeLegacyHref(image_1);
        const href2 = makeLegacyHref(image_2);
        svg = replaceImagePathWithImage(svg, imap.left.svgId, href1, imap.left.box);
        svg = replaceImagePathWithImage(svg, imap.right.svgId, href2, imap.right.box);
      }
    }

    if (overlayPack === 'valentines' && overlaySvg) {
      svg = injectOverlay(svg, overlaySvg);
    }

    // Namespace at the very end to avoid breaking slot lookups during injection
    svg = namespaceSvgIds(svg, idPrefix);

    return svg;
  }, [processedWithoutImages, displayTemplateId, image, image_1, image_2, imageCropOffsets, campaignId, idPrefix, overlayPack, overlaySvg]);

  // Attach click handlers to text elements based on textMappings (public-only)
  useEffect(() => {
    if (!processed || !onFieldClick || !containerRef.current) return;
    const mapping = textMappings[displayTemplateId];
    if (!mapping) return;

    const cleanup: Array<() => void> = [];
    Object.entries(mapping).forEach(([fieldName, target]) => {
      if (!target) return;
      const ids: string[] = target.kind === 'single' ? [target.svgId] : target.svgIds;
      ids.forEach((svgId) => {
        // IDs are namespaced as `${idPrefix}__${svgId}`; try that first, then raw id as fallback
        const namespacedId = `${idPrefix}__${svgId}`;
        const candidates = [namespacedId, svgId];

        let el: SVGElement | null = null;
        for (const id of candidates) {
          const selector = `#${cssEscape(id)}`;
          try {
            el = containerRef.current?.querySelector<SVGElement>(selector) ?? null;
          } catch {
            el = null;
          }
          if (el) break;
        }

        if (!el) return;
        const handler = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();
          onFieldClick(fieldName as any, svgId);
        };
        el.style.cursor = 'text';
        el.addEventListener('click', handler);
        cleanup.push(() => el.removeEventListener('click', handler));
      });
    });

    return () => cleanup.forEach((fn) => fn());
  }, [processed, displayTemplateId, onFieldClick]);

  // Attach click handlers to image elements for slot selection
  useEffect(() => {
    // Don't attach slot-selection clicks while actively positioning (dragging) an image
    if (!processed || !onImageClick || !containerRef.current || positioningSlot) return;
    const imap = imageMappings[displayTemplateId];
    if (!imap) return;

    const cleanup: Array<() => void> = [];
    
    const attachClickHandler = (svgId: string, slot: 'image' | 'image_1' | 'image_2') => {
      const namespacedId = `${idPrefix}__${svgId}`;
      const candidates = [namespacedId, svgId];

      let el: Element | null = null;
      for (const id of candidates) {
        const selector = `#${cssEscape(id)}`;
        try {
          el = containerRef.current?.querySelector(selector) ?? null;
        } catch {
          el = null;
        }
        if (el) break;
      }

      if (!el) return;
      const handler = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        onImageClick(slot);
      };
      (el as HTMLElement).style.cursor = 'pointer';
      el.addEventListener('click', handler);
      cleanup.push(() => el!.removeEventListener('click', handler));
    };

    if (imap.kind === 'single') {
      attachClickHandler(imap.svgId || 'image', 'image');
    } else if (imap.kind === 'pair') {
      attachClickHandler(imap.left.svgId || 'image_1', 'image_1');
      attachClickHandler(imap.right.svgId || 'image_2', 'image_2');
    }

    return () => cleanup.forEach((fn) => fn());
  }, [processed, displayTemplateId, onImageClick, idPrefix, positioningSlot]);

  useEffect(() => {
    if (processed && onRenderedSvg) {
      onRenderedSvg(processed);
    }
  }, [processed, onRenderedSvg]);

  if (error && !processed) {
    return <div className={cn('p-3 text-sm text-red-600 bg-red-50 rounded', className)}>{error}</div>;
  }

  if (!processed) {
    return (
      <div className={cn('flex items-center justify-center p-3 text-sm text-muted-foreground', className)}>
        Loading...
      </div>
    );
  }

  const getLogoStyles = (): CSSProperties => {
    const baseSize = 150;
    const scaledSize = baseSize * logoSize;
    const offset = 30;

    const baseStyles: CSSProperties = {
      position: 'absolute',
      width: `${scaledSize}px`,
      height: 'auto',
      objectFit: 'contain',
      zIndex: 10,
      pointerEvents: 'none',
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

  // Handle drag events on the overlay
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    console.log('[PublicCampaignRenderer] handlePointerDown called', { positioningSlot, hasOnPositionChange: !!onPositionChange });
    if (!positioningSlot || !onPositionChange) {
      console.log('[PublicCampaignRenderer] handlePointerDown - early return, missing slot or callback');
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLDivElement).setPointerCapture(e.pointerId);
    
    const currentOffset = imageCropOffsets?.[positioningSlot] || { offsetX: 0, offsetY: 0 };
    dragStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      offsetX: currentOffset.offsetX,
      offsetY: currentOffset.offsetY,
    };
    console.log('[PublicCampaignRenderer] Drag started', { currentOffset, clientX: e.clientX, clientY: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !positioningSlot || !onPositionChange || !containerRef.current) return;
    if (e.pointerId !== dragStartRef.current.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const containerRect = containerRef.current.getBoundingClientRect();
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;

    // Convert pixel delta to percentage offset (-50 to 50 range)
    const percentX = (deltaX / containerRect.width) * 100;
    const percentY = (deltaY / containerRect.height) * 100;

    const newOffsetX = Math.max(-50, Math.min(50, dragStartRef.current.offsetX + percentX));
    const newOffsetY = Math.max(-50, Math.min(50, dragStartRef.current.offsetY + percentY));

    console.log('[PublicCampaignRenderer] Dragging', { deltaX, deltaY, newOffsetX, newOffsetY });
    onPositionChange(positioningSlot, { offsetX: newOffsetX, offsetY: newOffsetY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    console.log('[PublicCampaignRenderer] handlePointerUp called', { hasDragStart: !!dragStartRef.current });
    if (!dragStartRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLDivElement).releasePointerCapture(e.pointerId);
    dragStartRef.current = null;
    console.log('[PublicCampaignRenderer] Drag ended');
  };

  // Debug: Log when overlay should render
  console.log('[PublicCampaignRenderer] Render state:', { 
    positioningSlot, 
    hasOnPositionChange: !!onPositionChange,
    shouldShowOverlay: !!(positioningSlot && onPositionChange)
  });

  return (
    <div ref={containerRef} className={cn('relative w-full h-full', className)}>
      <div
        className="w-full h-full"
        dangerouslySetInnerHTML={{ __html: processed }}
      />

      {isFetchingTemplate && (
        <div className="absolute top-3 right-3 z-30 flex items-center gap-2 rounded-full bg-card/90 px-3 py-1 text-xs text-muted-foreground shadow">
          <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          Loading template...
        </div>
      )}

      {/* Transparent drag overlay when positioning */}
      {positioningSlot && onPositionChange && (
        <div
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ 
            zIndex: 20,
            touchAction: 'none',
            backgroundColor: 'rgba(59, 130, 246, 0.15)', // Semi-transparent blue to confirm overlay renders
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Visual feedback: border around the positioning area */}
          <div className="absolute inset-4 border-2 border-dashed border-primary rounded-lg pointer-events-none" />
        </div>
      )}

      {showLogo && brandLogoUrl && (
        <img
          src={brandLogoUrl}
          alt="Brand Logo"
          style={getLogoStyles()}
          onError={(e) => {
            console.error('[PublicCampaignRenderer] Failed to load logo:', brandLogoUrl);
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      )}
    </div>
  );
}

// Minimal escape for ID selectors
function cssEscape(id: string) {
  // Prefer native escape if available
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const native = (globalThis as any)?.CSS?.escape;
  if (typeof native === 'function') return native(id);
  // Fallback: escape anything non-alphanumeric, including spaces
  return id.replace(/[^a-zA-Z0-9_-]/g, (m) => `\\${m}`);
}

function applyTextFill(svg: string, textId: string, color: string): string {
  const openTagPattern = new RegExp(
    `(<text\\b[^>]*id="${escapeRegExp(textId)}"[^>]*)(>)`,
    'i',
  );

  return svg.replace(openTagPattern, (match, beforeClose, close) => {
    // If there's already a style attribute, append fill; otherwise add style.
    if (/\sstyle="[^"]*"/.test(beforeClose)) {
      return beforeClose.replace(/\sstyle="([^"]*)"/, (_m, styleVal) => {
        const next = `${styleVal}; fill: ${color};`;
        return ` style="${next}"`;
      }) + close;
    }
    return `${beforeClose} style="fill: ${color};"${close}`;
  });
}


