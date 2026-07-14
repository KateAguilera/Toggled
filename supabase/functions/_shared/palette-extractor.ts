// Quarantined 2026-06-30: reference-image extraction was removed from default onboarding.
// Deterministic palette extraction is retained intact for website assets and a future inspiration step.
type ImageScriptImage = {
  width: number;
  height: number;
  getPixelAt: (x: number, y: number) => number;
};

type ImageScriptModule = {
  Image: {
    decode: (bytes: Uint8Array | ArrayBuffer) => Promise<ImageScriptImage>;
    colorToRGBA: (color: number) => [number, number, number, number];
  };
};

export type RgbaPixel = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type ExtractedBrandPalette = {
  background: string;
  surface: string;
  ink: string;
  accent: string;
  neutrals: string[];
  diagnostics: {
    sampledPixels: number;
    bucketCount: number;
    backgroundLightness: 'light' | 'dark';
    backgroundLightnessConfidence: 'high' | 'low';
    backgroundLightnessReason: string;
    accentConfidence: 'high' | 'medium' | 'low';
    accentReason: string;
  };
};

type Hsl = {
  h: number;
  s: number;
  l: number;
};

type ColorBucket = {
  key: string;
  r: number;
  g: number;
  b: number;
  count: number;
  imagePresence: number;
  hex: string;
  hsl: Hsl;
  chroma: number;
};

const DEFAULT_BACKGROUND = '#F7F1EA';
const DEFAULT_SURFACE = '#FFFDFC';
const DEFAULT_INK = '#2A2320';
const DEFAULT_NEUTRALS = ['#7A6D65', '#E8DCD3', '#F5C88A'];

// Surface is a secondary background/panel tone, so it must stay in the same
// lightness family as the dominant background rather than jumping to the ink end.
const SURFACE_LIGHTNESS_NEIGHBOR_MAX_DELTA = 0.18;

// Accent-only skin exclusion. Beauty work photos often contain hands/faces in every image,
// so skin can pass cross-image consistency and incorrectly beat the actual brand palette.
// Keep these named constants easy to tune if a real nude/peach brand colour is over-filtered.
const SKIN_HUE_MIN = 0;
const SKIN_HUE_MAX = 52;
const SKIN_SATURATION_MIN = 0.16;
const SKIN_SATURATION_MAX = 1;
const SKIN_LIGHTNESS_MIN = 0.08;
const SKIN_LIGHTNESS_MAX = 0.93;
const SKIN_RED_SHADOW_HUE_MIN = 340;
const SKIN_RED_SHADOW_HUE_MAX = 360;
const SKIN_RED_SHADOW_CHROMA_MAX = 90;

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function componentToHex(value: number): string {
  return clampChannel(value).toString(16).padStart(2, '0').toUpperCase();
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) return { h: 0, s: 0, l };

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;

  return { h: (h * 60 + 360) % 360, s, l };
}

function relativeLuminance(bucket: Pick<ColorBucket, 'r' | 'g' | 'b'>): number {
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(bucket.r) + 0.7152 * channel(bucket.g) + 0.0722 * channel(bucket.b);
}

function isNearWhite(bucket: ColorBucket): boolean {
  return bucket.hsl.l >= 0.94;
}

function isNearBlack(bucket: ColorBucket): boolean {
  return bucket.hsl.l <= 0.08;
}

function isNeutral(bucket: ColorBucket): boolean {
  return bucket.hsl.s <= 0.18 || bucket.chroma <= 28;
}

function isLikelySkinTone(bucket: ColorBucket): boolean {
  const isOrangeSkinBand =
    bucket.hsl.h >= SKIN_HUE_MIN &&
    bucket.hsl.h <= SKIN_HUE_MAX &&
    bucket.hsl.s >= SKIN_SATURATION_MIN &&
    bucket.hsl.s <= SKIN_SATURATION_MAX &&
    bucket.hsl.l >= SKIN_LIGHTNESS_MIN &&
    bucket.hsl.l <= SKIN_LIGHTNESS_MAX;
  const isRedSkinShadow =
    bucket.hsl.h >= SKIN_RED_SHADOW_HUE_MIN &&
    bucket.hsl.h <= SKIN_RED_SHADOW_HUE_MAX &&
    bucket.chroma <= SKIN_RED_SHADOW_CHROMA_MAX &&
    bucket.hsl.s >= SKIN_SATURATION_MIN &&
    bucket.hsl.l >= SKIN_LIGHTNESS_MIN &&
    bucket.hsl.l <= SKIN_LIGHTNESS_MAX;
  return isOrangeSkinBand || isRedSkinShadow;
}

function colorDistance(a: Pick<ColorBucket, 'r' | 'g' | 'b'>, b: Pick<ColorBucket, 'r' | 'g' | 'b'>): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function bucketPixelSets(pixelSets: RgbaPixel[][], bucketSize: number): ColorBucket[] {
  const grouped = new Map<string, { r: number; g: number; b: number; count: number; imageIndexes: Set<number> }>();

  pixelSets.forEach((pixels, imageIndex) => {
    for (const pixel of pixels) {
      if (pixel.a < 180) continue;
      const r = Math.round(pixel.r / bucketSize) * bucketSize;
      const g = Math.round(pixel.g / bucketSize) * bucketSize;
      const b = Math.round(pixel.b / bucketSize) * bucketSize;
      const key = `${r},${g},${b}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.r += pixel.r;
        existing.g += pixel.g;
        existing.b += pixel.b;
        existing.count += 1;
        existing.imageIndexes.add(imageIndex);
      } else {
        grouped.set(key, { r: pixel.r, g: pixel.g, b: pixel.b, count: 1, imageIndexes: new Set([imageIndex]) });
      }
    }
  });

  return [...grouped.entries()]
    .map(([key, entry]) => {
      const r = entry.r / entry.count;
      const g = entry.g / entry.count;
      const b = entry.b / entry.count;
      const hsl = rgbToHsl(r, g, b);
      return {
        key,
        r,
        g,
        b,
        count: entry.count,
        imagePresence: entry.imageIndexes.size,
        hex: rgbToHex(r, g, b),
        hsl,
        chroma: Math.max(r, g, b) - Math.min(r, g, b),
      };
    })
    .sort((a, b) => b.count - a.count);
}

function distinctByDistance(buckets: ColorBucket[], minDistance: number): ColorBucket[] {
  const selected: ColorBucket[] = [];
  for (const bucket of buckets) {
    if (selected.every((entry) => colorDistance(entry, bucket) >= minDistance)) {
      selected.push(bucket);
    }
  }
  return selected;
}

function pickInk(background: ColorBucket | undefined, buckets: ColorBucket[]): string {
  if (!background) return DEFAULT_INK;
  const backgroundLum = relativeLuminance(background);
  const neutralBuckets = buckets.filter((bucket) => isNeutral(bucket));
  const ordered = [...neutralBuckets].sort((a, b) =>
    backgroundLum > 0.5 ? relativeLuminance(a) - relativeLuminance(b) : relativeLuminance(b) - relativeLuminance(a)
  );
  const candidate = ordered.find((bucket) => colorDistance(bucket, background) > 96);
  if (candidate) return candidate.hex;
  return backgroundLum > 0.5 ? '#111111' : '#FFFFFF';
}

function pickSurface(background: ColorBucket | undefined, neutralBuckets: ColorBucket[]): ColorBucket | undefined {
  if (!background) return neutralBuckets[0];
  const backgroundIsLight = background.hsl.l >= 0.5;
  const nearSurface = neutralBuckets.find((bucket) =>
    bucket.hex !== background.hex &&
    (backgroundIsLight ? bucket.hsl.l >= 0.5 : bucket.hsl.l < 0.5) &&
    Math.abs(bucket.hsl.l - background.hsl.l) <= SURFACE_LIGHTNESS_NEIGHBOR_MAX_DELTA
  );
  return nearSurface ?? background;
}

type AccentPick = {
  hex: string;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
};

type BackgroundLightness = 'light' | 'dark';

type BackgroundPick = {
  bucket: ColorBucket | undefined;
  lightness: BackgroundLightness;
  confidence: 'high' | 'low';
  reason: string;
};

function getBackgroundLightness(bucket: ColorBucket): BackgroundLightness {
  return bucket.hsl.l >= 0.5 ? 'light' : 'dark';
}

function pickImageBackground(pixels: RgbaPixel[], bucketSize: number): ColorBucket | undefined {
  return distinctByDistance(
    bucketPixelSets([pixels], bucketSize).filter((bucket) => isNeutral(bucket)),
    28,
  )[0];
}

function pickBackgroundByImageConsensus(
  pixelSets: RgbaPixel[][],
  bucketSize: number,
  neutralBuckets: ColorBucket[],
): BackgroundPick {
  const imageBackgrounds = pixelSets
    .map((pixels) => pickImageBackground(pixels, bucketSize))
    .filter((bucket): bucket is ColorBucket => Boolean(bucket));

  if (imageBackgrounds.length === 0) {
    const fallbackBucket = neutralBuckets[0];
    return {
      bucket: fallbackBucket,
      lightness: fallbackBucket ? getBackgroundLightness(fallbackBucket) : 'light',
      confidence: 'low',
      reason: 'no_image_backgrounds_using_pooled_neutral',
    };
  }

  const counts = imageBackgrounds.reduce(
    (acc, bucket) => {
      acc[getBackgroundLightness(bucket)] += 1;
      return acc;
    },
    { light: 0, dark: 0 },
  );
  const total = imageBackgrounds.length;
  const winningLightness =
    counts.light > total / 2 ? 'light' :
    counts.dark > total / 2 ? 'dark' :
    undefined;

  if (!winningLightness) {
    const fallbackBucket = neutralBuckets[0] ?? imageBackgrounds[0];
    return {
      bucket: fallbackBucket,
      lightness: getBackgroundLightness(fallbackBucket),
      confidence: 'low',
      reason: `no_image_lightness_majority_light_${counts.light}_dark_${counts.dark}_using_pooled_neutral`,
    };
  }

  const winningImageBackgrounds = imageBackgrounds
    .filter((bucket) => getBackgroundLightness(bucket) === winningLightness)
    .sort((a, b) => b.count - a.count);
  return {
    bucket: winningImageBackgrounds[0] ?? neutralBuckets.find((bucket) => getBackgroundLightness(bucket) === winningLightness),
    lightness: winningLightness,
    confidence: 'high',
    reason: `image_lightness_majority_${winningLightness}_${counts[winningLightness]}_of_${total}`,
  };
}

function darkestNeutralHex(buckets: ColorBucket[]): string {
  return [...buckets]
    .filter((bucket) => isNeutral(bucket) && !isNearWhite(bucket))
    .sort((a, b) => relativeLuminance(a) - relativeLuminance(b))[0]?.hex ?? DEFAULT_INK;
}

function scoreAccentCandidates(
  candidates: ColorBucket[],
  background: ColorBucket | undefined,
): ColorBucket | undefined {
  // Accent is intentionally selected by chroma/saturation/distinctiveness, not by frequency.
  // Users' photos are often products on white or neutral backgrounds; the most common colour
  // is usually the background, while the brand accent is a smaller but more saturated signal.
  return candidates
    .map((bucket) => ({
      bucket,
      score:
        bucket.chroma * 2 +
        bucket.hsl.s * 100 +
        (background ? Math.min(120, colorDistance(bucket, background)) * 0.35 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.bucket.count - a.bucket.count)[0]?.bucket;
}

function pickAccent(
  buckets: ColorBucket[],
  totalPixels: number,
  background: ColorBucket | undefined,
  imageCount: number,
): AccentPick {
  const minAccentPixels = Math.max(2, Math.ceil(totalPixels * 0.0005));
  const minImagePresence = imageCount >= 3 ? 2 : 1;
  const eligibleBuckets = buckets.filter((bucket) =>
    bucket.count >= minAccentPixels &&
    bucket.imagePresence >= minImagePresence &&
    !isNearWhite(bucket) &&
    !isNearBlack(bucket) &&
    !isLikelySkinTone(bucket)
  );
  const strongCandidates = eligibleBuckets.filter((bucket) =>
    !isNeutral(bucket) &&
    bucket.hsl.s >= 0.28 &&
    bucket.chroma >= 45
  );

  const strongAccent = scoreAccentCandidates(strongCandidates, background);
  if (strongAccent) {
    return {
      hex: strongAccent.hex,
      confidence: 'high',
      reason: 'strong_high_chroma_saturation_distinctiveness',
    };
  }

  const mildCandidates = eligibleBuckets.filter((bucket) =>
    !isNeutral(bucket) &&
    bucket.hsl.s >= 0.16 &&
    bucket.chroma >= 24
  );
  const mildAccent = scoreAccentCandidates(mildCandidates, background);
  if (mildAccent) {
    return {
      hex: mildAccent.hex,
      confidence: 'medium',
      reason: 'mild_medium_muted_saturation_distinctiveness',
    };
  }

  return {
    hex: darkestNeutralHex(buckets),
    confidence: 'low',
    reason: 'neutral_low_derived_from_darkest_neutral',
  };
}

export function extractBrandPaletteFromPixels(
  pixels: RgbaPixel[],
  options: { bucketSize?: number } = {},
): ExtractedBrandPalette {
  return extractBrandPaletteFromPixelSets([pixels], options);
}

export function extractBrandPaletteFromPixelSets(
  pixelSets: RgbaPixel[][],
  options: { bucketSize?: number } = {},
): ExtractedBrandPalette {
  const bucketSize = options.bucketSize ?? 16;
  const buckets = bucketPixelSets(pixelSets, bucketSize);
  const totalPixels = pixelSets.reduce(
    (sum, pixels) => sum + pixels.filter((pixel) => pixel.a >= 180).length,
    0,
  );
  if (buckets.length === 0 || totalPixels === 0) {
    return {
      background: DEFAULT_BACKGROUND,
      surface: DEFAULT_SURFACE,
      ink: DEFAULT_INK,
      accent: DEFAULT_INK,
      neutrals: DEFAULT_NEUTRALS,
      diagnostics: {
        sampledPixels: 0,
        bucketCount: 0,
        backgroundLightness: 'light',
        backgroundLightnessConfidence: 'low',
        backgroundLightnessReason: 'no_pixels',
        accentConfidence: 'low',
        accentReason: 'neutral_low_no_pixels',
      },
    };
  }

  const neutralBuckets = distinctByDistance(
    buckets.filter((bucket) => isNeutral(bucket)),
    28,
  );
  const backgroundPick = pickBackgroundByImageConsensus(pixelSets, bucketSize, neutralBuckets);
  const backgroundBucket = backgroundPick.bucket;
  const surfaceBucket = pickSurface(backgroundBucket, neutralBuckets);
  const accent = pickAccent(buckets, totalPixels, backgroundBucket, pixelSets.length);
  const neutralHexes = distinctByDistance(neutralBuckets, 24)
    .map((bucket) => bucket.hex)
    .filter((hex) => hex !== backgroundBucket?.hex && hex !== surfaceBucket?.hex)
    .slice(0, 3);

  return {
    background: backgroundBucket?.hex ?? DEFAULT_BACKGROUND,
    surface: surfaceBucket?.hex ?? DEFAULT_SURFACE,
    ink: pickInk(backgroundBucket, buckets),
    accent: accent.hex,
    neutrals: [
      ...neutralHexes,
      DEFAULT_NEUTRALS[0],
      DEFAULT_NEUTRALS[1],
      DEFAULT_NEUTRALS[2],
    ].slice(0, 3),
    diagnostics: {
      sampledPixels: totalPixels,
      bucketCount: buckets.length,
      backgroundLightness: backgroundPick.lightness,
      backgroundLightnessConfidence: backgroundPick.confidence,
      backgroundLightnessReason: backgroundPick.reason,
      accentConfidence: accent.confidence,
      accentReason: accent.reason,
    },
  };
}

export async function decodeImageBytesToPixels(
  bytes: Uint8Array | ArrayBuffer,
  options: { maxSampledPixels?: number } = {},
): Promise<{ width: number; height: number; pixels: RgbaPixel[] }> {
  const { Image } = await import('https://deno.land/x/imagescript@1.3.0/mod.ts') as ImageScriptModule;
  const image = await Image.decode(bytes);
  const maxSampledPixels = options.maxSampledPixels ?? 12000;
  const stride = Math.max(1, Math.ceil(Math.sqrt((image.width * image.height) / maxSampledPixels)));
  const pixels: RgbaPixel[] = [];

  for (let y = 1; y <= image.height; y += stride) {
    for (let x = 1; x <= image.width; x += stride) {
      const [r, g, b, a] = Image.colorToRGBA(image.getPixelAt(x, y));
      pixels.push({ r, g, b, a });
    }
  }

  return { width: image.width, height: image.height, pixels };
}

export async function extractBrandPaletteFromImageUrl(
  imageUrl: string,
  options: { maxBytes?: number; maxSampledPixels?: number } = {},
): Promise<ExtractedBrandPalette> {
  return extractBrandPaletteFromImageUrls([imageUrl], options);
}

export async function extractBrandPaletteFromImageUrls(
  imageUrls: string[],
  options: { maxBytes?: number; maxSampledPixels?: number } = {},
): Promise<ExtractedBrandPalette> {
  const pixelSets: RgbaPixel[][] = [];
  for (const imageUrl of imageUrls) {
    pixelSets.push(await fetchImagePixels(imageUrl, options));
  }
  return extractBrandPaletteFromPixelSets(pixelSets);
}

async function fetchImagePixels(
  imageUrl: string,
  options: { maxBytes?: number; maxSampledPixels?: number } = {},
): Promise<RgbaPixel[]> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image for palette extraction: ${response.status} ${response.statusText}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const maxBytes = options.maxBytes ?? 8 * 1024 * 1024;
  if (bytes.byteLength > maxBytes) {
    throw new Error(`Image is too large for palette extraction: ${bytes.byteLength} bytes`);
  }
  const decoded = await decodeImageBytesToPixels(bytes, {
    maxSampledPixels: options.maxSampledPixels,
  });
  return decoded.pixels;
}
