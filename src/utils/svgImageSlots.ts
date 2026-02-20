/**
 * Utilities for locating Figma-exported image slots in SVGs and injecting <image> elements.
 *
 * Pure string in → string out. Does not mutate SVG files on disk.
 */

export type ImageBox = { x: number; y: number; width: number; height: number };

export type CropOffset = { offsetX: number; offsetY: number }; // -50 to 50 percentage

type SlotTarget =
  | { kind: 'id'; id: string; tagStart: number; tagEnd: number }
  | { kind: 'group'; insertAt: number }; // Insert immediately after <g ...>

const ATTRIBUTE_KEYS = ['aria-label', 'data-name', 'inkscape:label'];

function normalizeName(name: string): string {
  return name.replace(/[\s_-]+/g, '').toLowerCase();
}

function ensureXmlns(svg: string): string {
  if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) {
    svg = svg.replace(
      /<svg\b/,
      '<svg xmlns="http://www.w3.org/2000/svg"'
    );
  }
  if (/xlink:href/.test(svg) && !/xmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/.test(svg)) {
    svg = svg.replace(
      /<svg\b/,
      '<svg xmlns:xlink="http://www.w3.org/1999/xlink"'
    );
  }
  return svg;
}

/**
 * Convert crop offset (-50 to 50) to SVG preserveAspectRatio alignment value
 * This changes the focal point of the image without zooming
 * 
 * Drag direction mapping (intuitive pan behavior):
 * - Drag LEFT (negative offsetX) → show RIGHT side of image (xMax)
 * - Drag RIGHT (positive offsetX) → show LEFT side of image (xMin)
 * - Drag UP (negative offsetY) → show BOTTOM of image (YMax)
 * - Drag DOWN (positive offsetY) → show TOP of image (YMin)
 */
function offsetToAlignment(offset: CropOffset | undefined): string {
  if (!offset) return 'xMidYMid';
  
  // Invert the mapping so dragging feels like panning the image
  let xAlign: string;
  if (offset.offsetX <= -17) xAlign = 'xMax';      // Dragged left → show right
  else if (offset.offsetX >= 17) xAlign = 'xMin';  // Dragged right → show left
  else xAlign = 'xMid';
  
  let yAlign: string;
  if (offset.offsetY <= -17) yAlign = 'YMax';      // Dragged up → show bottom
  else if (offset.offsetY >= 17) yAlign = 'YMin';  // Dragged down → show top
  else yAlign = 'YMid';
  
  return `${xAlign}${yAlign}`;
}

function escapeAttributeValue(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildImageTag(id: string, box: ImageBox, href: string, preserveAspectRatio: string, offset?: CropOffset) {
  const escapedHref = escapeAttributeValue(href);
  
  // Use preserveAspectRatio alignment to change focal point without zooming
  // The image stays at its natural cover-fit size, only the visible area changes
  const alignment = offset ? offsetToAlignment(offset) : preserveAspectRatio.split(' ')[0];
  const finalPAR = `${alignment} slice`;
  
  return `<image id="${id}" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" preserveAspectRatio="${finalPAR}" href="${escapedHref}" xlink:href="${escapedHref}" crossorigin="anonymous" pointer-events="all" style="cursor:pointer"/>`;
}

/**
 * Find slot by id (case/spacing/underscore insensitive).
 */
function findById(svg: string, slotName: string): SlotTarget | null {
  const normSlot = normalizeName(slotName);
  const tagRegex = /<([a-zA-Z0-9:_-]+)([^>]*\sid="([^"]+)"[^>]*)>/g;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(svg)) !== null) {
    const [full, _tag, _attrs, id] = match;
    if (normalizeName(id) === normSlot) {
      return { kind: 'id', id, tagStart: match.index, tagEnd: match.index + full.length };
    }
  }
  return null;
}

/**
 * Find slot via <title> text; insert inside the parent <g>.
 */
function findByTitleParentGroup(svg: string, slotName: string): SlotTarget | null {
  const normSlot = normalizeName(slotName);
  const titleRegex = /<title[^>]*>([^<]+)<\/title>/gi;
  let match: RegExpExecArray | null;
  while ((match = titleRegex.exec(svg)) !== null) {
    const titleText = normalizeName(match[1] || '');
    if (titleText !== normSlot) continue;

    const titleIndex = match.index;
    const groupStart = svg.lastIndexOf('<g', titleIndex);
    if (groupStart === -1) continue;
    const openTagEnd = svg.indexOf('>', groupStart);
    if (openTagEnd === -1 || openTagEnd > titleIndex) continue;
    return { kind: 'group', insertAt: openTagEnd + 1 };
  }
  return null;
}

/**
 * Find slot by common attributes containing the slot name.
 */
function findByAttributes(svg: string, slotName: string): SlotTarget | null {
  const normSlot = normalizeName(slotName);
  const attrPattern = ATTRIBUTE_KEYS.map((k) => `${k}="([^"]+)"`).join('|');
  const tagRegex = new RegExp(`<([a-zA-Z0-9:_-]+)([^>]*(${attrPattern})[^>]*)>`, 'g');
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(svg)) !== null) {
    const full = match[0];
    const attrs = full;
    const attrValueMatch = attrs.match(new RegExp(attrPattern));
    const attrVal = attrValueMatch?.[1] || attrValueMatch?.[2] || attrValueMatch?.[3] || attrValueMatch?.[4];
    if (attrVal && normalizeName(attrVal) === normSlot) {
      return { kind: 'id', id: '', tagStart: match.index, tagEnd: match.index + full.length };
    }
  }
  return null;
}

/**
 * Inject or update an <image> for a given slot name using provided geometry.
 */
export function injectImageIntoSlot(params: {
  svg: string;
  slotName: string;
  box: ImageBox;
  href: string;
  preserveAspectRatio?: string;
  offset?: CropOffset;
}): string {
  const { svg: inputSvg, slotName, box, href, preserveAspectRatio = 'xMidYMid slice', offset } = params;
  let svg = ensureXmlns(inputSvg);

  const target =
    findById(svg, slotName) ||
    findByTitleParentGroup(svg, slotName) ||
    findByAttributes(svg, slotName);

  const imageTag = buildImageTag(slotName, box, href, preserveAspectRatio, offset);

  if (target) {
    if (target.kind === 'id') {
      // Replace the element that carried the id/attribute with the new <image>
      const before = svg.slice(0, target.tagStart);
      const after = svg.slice(target.tagEnd);
      svg = before + imageTag + after;
    } else if (target.kind === 'group') {
      // Insert inside the group so clipPath/mask applies
      svg = svg.slice(0, target.insertAt) + imageTag + svg.slice(target.insertAt);
    }
  } else {
    // Fallback: insert before closing </svg>
    const closeIdx = svg.lastIndexOf('</svg>');
    if (closeIdx !== -1) {
      svg = svg.slice(0, closeIdx) + imageTag + svg.slice(closeIdx);
    } else {
      svg += imageTag;
    }
  }

  return ensureXmlns(svg);
}

/**
 * Inject multiple named slots.
 */
export function injectImages(svg: string, slots: Array<{ slotName: string; box: ImageBox; href: string; preserveAspectRatio?: string; offset?: CropOffset }>): string {
  return slots.reduce(
    (acc, slot) =>
      injectImageIntoSlot({
        svg: acc,
        slotName: slot.slotName,
        box: slot.box,
        href: slot.href,
        preserveAspectRatio: slot.preserveAspectRatio,
        offset: slot.offset,
      }),
    svg,
  );
}

