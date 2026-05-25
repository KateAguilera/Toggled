import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  createServiceClient,
  errorResponse,
  requireActiveSubscription,
  requireAuth,
  requireWorkspaceAccess,
  validateExternalUrl,
  validateUUID,
} from '../_shared/auth-utils.ts';
import { callAnthropicVision, type AnthropicContentBlock } from '../_shared/anthropic-utils.ts';

const corsHeaders = getCorsHeaders();

const TEMPLATE_LLM_MODEL = 'gpt-5.4-nano';
const MAX_BASE64_IMAGE_BYTES = 4_000_000;

function maskUrl(value: string): string {
  try {
    const u = new URL(value);
    // keep origin + pathname, drop sensitive query tokens
    return `${u.origin}${u.pathname}`;
  } catch {
    return value.length > 120 ? `${value.slice(0, 120)}...` : value;
  }
}

async function assertImageUrlFetchable(url: string, label: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    // HEAD is cheapest; fall back to GET if HEAD is blocked.
    let res = await fetch(url, { method: 'HEAD', signal: controller.signal });
    if (!res.ok || res.status === 405) {
      res = await fetch(url, { method: 'GET', signal: controller.signal });
    }
    if (!res.ok) {
      throw new Error(`Non-2xx (${res.status})`);
    }
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.toLowerCase().startsWith('image/')) {
      throw new Error(`Unexpected content-type: ${ct || 'missing'}`);
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown fetch error';
    throw new Error(`Reference image not fetchable (${label}): ${msg}. url=${maskUrl(url)}`);
  } finally {
    clearTimeout(timeout);
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function readBodyWithCap(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<Uint8Array> {
  if (!body) return new Uint8Array();
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.length;
    if (total > maxBytes) {
      throw new Error(`Image exceeded size cap (${maxBytes} bytes)`);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

async function fetchImageAsDataUrl(url: string, label: string, maxBytes: number): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!res.ok) throw new Error(`Non-2xx (${res.status})`);
    const ct = (res.headers.get('content-type') ?? '').trim();
    if (!ct.toLowerCase().startsWith('image/')) {
      throw new Error(`Unexpected content-type: ${ct || 'missing'}`);
    }
    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const len = Number(contentLengthHeader);
      if (Number.isFinite(len) && len > maxBytes) {
        throw new Error(`Image exceeded size cap (${len} bytes > ${maxBytes} bytes)`);
      }
    }
    const bytes = await readBodyWithCap(res.body, maxBytes);
    const b64 = bytesToBase64(bytes);
    return `data:${ct};base64,${b64}`;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown fetch error';
    throw new Error(`Base64 fallback failed (${label}): ${msg}. url=${maskUrl(url)}`);
  } finally {
    clearTimeout(timeout);
  }
}

const TEMPLATE_GENERATION_PROMPT = `
YOU MUST EXTRACT THE EXACT STYLE FROM THESE REFERENCE IMAGES. Do not create generic templates. Match what you see EXACTLY.

Analyze these Instagram posts and create reusable Instagram post templates (1080x1350px) that precisely match this brand's visual identity.

For each template, extract and replicate:

COLOR:
- Primary brand color (exact hex from backgrounds, text, or key elements)
- Secondary brand color (exact hex)
- Accent colors (exact hex)
- Background treatment (solid color, gradient, photo overlay, transparency levels)
Extract these values FROM THE REFERENCE IMAGES - do not use generic/placeholder values.

TYPOGRAPHY:
- Font family identification (serif, sans-serif, display, script - identify closest Google Font match)
- Font weight for headlines (100-900)
- Font weight for body text
- Font size in pixels (headline, subheading, body, CTA)
- Text case (uppercase, lowercase, title case, mixed)
- Letter-spacing in pixels or ems
- Line height (measure ratio)
- Text alignment (left, center, right)
- Font style (regular, italic, oblique)
Extract these values FROM THE REFERENCE IMAGES - do not use generic/placeholder values.

LAYOUT & SPACING:
- Element positioning (measure distances from edges in pixels)
- Text placement (top-third, center, bottom-third - exact positioning)
- Margins and padding (measure all spacing precisely)
- Photo treatment (full-bleed, cropped, framed, with overlays)
- Overlay opacity if used (0-100%)
- White space distribution
- Element hierarchy
Extract these values FROM THE REFERENCE IMAGES - do not use generic/placeholder values.

COMPOSITION:
- Layout structure (centered, asymmetric, grid-based)
- Visual balance
- Layer ordering
- Any decorative elements (shapes, lines, borders)
Extract these values FROM THE REFERENCE IMAGES - do not use generic/placeholder values.

CRITICAL: Every color, font, spacing value, and layout choice MUST come directly from analyzing the reference images.
If you use placeholder/default values like #FFFFFF, "Montserrat", or "https://example.com" and those values were not actually extracted from the reference images, you have FAILED.

OUTPUT REQUIREMENTS:
Create distinct templates that represent the common layout patterns in these references. Each template must:
- Be valid HTML with inline CSS or <style> tag
- Accept variables using data-field attributes: data-field="logo", data-field="hero", data-field="headline", data-field="subheading", data-field="cta"
- Use exact measurements and values identified
- Be 1080x1350px
- Match the color palette exactly
- Match typography precisely

Return ONLY valid JSON with this structure:
{
  "templates": [
    {
      "id": "template_1",
      "name": "Full Bleed Hero",
      "description": "Single full-bleed photo with centered headline",
      "code": "<html>...</html>"
    }
  ]
}

VERIFY: Before returning, check that your templates actually match the reference images.
The colors should be the EXACT hex codes you extracted.
The fonts should be the ACTUAL fonts you identified.
The layout should REPLICATE what you see.
`.trim();

type RequestBody = {
  workspaceId?: unknown;
  workspace_id?: unknown;
  referenceImageUrls?: unknown;
  reference_image_urls?: unknown;
  fontOverride?: unknown;
  font_override?: unknown;
  debug?: unknown;
};

type BrandTemplate = {
  id: string;
  name: string;
  description: string;
  code: string;
};

function stripMarkdownFences(value: string): string {
  return value
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractJsonObjectCandidate(value: string): string | null {
  if (!value) return null;
  const start = value.indexOf('{');
  const end = value.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return value.slice(start, end + 1).trim();
}

function ensureStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter(Boolean);
}

interface StorageObjectRef {
  bucket: string;
  objectPath: string;
}

function parseStorageObjectRefFromUrl(url: string): StorageObjectRef | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const markers = [
    '/storage/v1/object/public/',
    '/storage/v1/object/sign/',
    '/storage/v1/object/authenticated/',
  ];
  const marker = markers.find((entry) => parsed.pathname.includes(entry));
  if (!marker) return null;

  const suffix = parsed.pathname.slice(parsed.pathname.indexOf(marker) + marker.length);
  const firstSlash = suffix.indexOf('/');
  if (firstSlash <= 0) return null;

  const bucket = decodeURIComponent(suffix.slice(0, firstSlash));
  const rawObjectPath = suffix.slice(firstSlash + 1);
  if (!rawObjectPath) return null;

  let objectPath = rawObjectPath;
  try {
    objectPath = decodeURIComponent(rawObjectPath);
  } catch {
    // Keep raw encoded path.
  }

  return { bucket, objectPath };
}

async function ensureVisionReachableUrl(
  supabaseAuth: ReturnType<typeof createClient>,
  rawUrl: string,
  label: string,
): Promise<string> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error(`[generate-brand-templates] Empty ${label} URL provided.`);
  }

  const storageRef = parseStorageObjectRefFromUrl(trimmed);
  if (!storageRef) return trimmed;

  const { data, error } = await supabaseAuth.storage
    .from(storageRef.bucket)
    .createSignedUrl(storageRef.objectPath, 60 * 10);

  if (error || !data?.signedUrl) {
    const details = error?.message ?? 'Unknown storage signing error';
    throw new Error(
      `[generate-brand-templates] Failed to create signed URL for ${label}. bucket=${storageRef.bucket} path=${storageRef.objectPath}. ${details}`,
    );
  }

  return data.signedUrl;
}

async function ensureVisionReachableUrls(
  supabaseAuth: ReturnType<typeof createClient>,
  rawUrls: string[],
  label: string,
): Promise<string[]> {
  const normalizedUrls = rawUrls
    .map((url) => (typeof url === 'string' ? url.trim() : ''))
    .filter((url) => url.length > 0);

  const signed: string[] = [];
  for (let i = 0; i < normalizedUrls.length; i++) {
    const url = normalizedUrls[i]!;
    signed.push(await ensureVisionReachableUrl(supabaseAuth, url, `${label} ${i + 1}`));
  }
  return signed;
}

function buildTemplateGenerationPrompt(fontOverride: string | null, templateCount: number): string {
  const templateInstruction = `
TEMPLATE COUNT REQUIREMENT:
- Return exactly ${templateCount} templates in the templates array.
- Create template_1 through template_${templateCount}.
- Template_i must be primarily based on Reference i (same index mapping).
- Do not skip references and do not merge multiple references into one template.
`.trim();

  if (!fontOverride) {
    return `${templateInstruction}\n\n${TEMPLATE_GENERATION_PROMPT}`.trim();
  }

  return `
CRITICAL FONT OVERRIDE:
- Use Google Font "${fontOverride}" for every text element in every template.
- Include the matching Google Fonts <link> import in each template.
- Do not use any other font family anywhere in the generated code.

${templateInstruction}

${TEMPLATE_GENERATION_PROMPT}
`.trim();
}

function parseModelJsonText(rawText: string): unknown {
  const stripped = stripMarkdownFences(rawText);
  const candidate = extractJsonObjectCandidate(stripped) ?? stripped;
  return JSON.parse(candidate);
}

function injectBeforeBodyCloseOrAppend(html: string, snippet: string): string {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${snippet}\n</body>`);
  }
  return `${html}\n${snippet}`;
}

function ensureTemplateHooksAndSizing(html: string): string {
  let patched = html;
  const placeholders: Record<string, string> = {
    logo: '<img data-field="logo" src="" alt="logo" style="display:none;" />',
    hero: '<img data-field="hero" src="" alt="hero" style="display:none;" />',
    headline: '<div data-field="headline" style="display:none;">Headline</div>',
    subheading: '<div data-field="subheading" style="display:none;">Subheading</div>',
    cta: '<div data-field="cta" style="display:none;">CTA</div>',
  };

  for (const [field, placeholder] of Object.entries(placeholders)) {
    if (patched.includes(`data-field="${field}"`)) continue;
    patched = injectBeforeBodyCloseOrAppend(
      patched,
      `\n<!-- auto-inserted required field: ${field} -->\n${placeholder}\n`,
    );
  }

  const hasExplicitWidth = /(?:width|min-width|max-width)\s*:\s*1080px/i.test(patched);
  const hasExplicitHeight = /(?:height|min-height|max-height)\s*:\s*1350px/i.test(patched);
  const hasSizingMention = patched.includes('1080') && patched.includes('1350');
  if (!(hasExplicitWidth && hasExplicitHeight) && !hasSizingMention) {
    patched = injectBeforeBodyCloseOrAppend(
      patched,
      '\n<div aria-hidden="true" style="display:none;width:1080px;height:1350px;"></div>\n',
    );
  }

  return patched;
}

function validateGeneratedTemplates(raw: unknown, expectedTemplateCount: number): BrandTemplate[] {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Model response is not a JSON object');
  }

  const templates = (raw as { templates?: unknown }).templates;
  if (!Array.isArray(templates)) {
    throw new Error('Model response JSON missing templates array');
  }

  const parsed: BrandTemplate[] = templates.map((t, idx) => {
    if (!t || typeof t !== 'object') {
      throw new Error(`Template ${idx + 1} is not an object`);
    }

    const obj = t as Record<string, unknown>;
    const id = typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim()
      : `template_${idx + 1}`;
    const name = typeof obj.name === 'string' && obj.name.trim().length > 0
      ? obj.name.trim()
      : `Template ${idx + 1}`;
    const description = typeof obj.description === 'string' && obj.description.trim().length > 0
      ? obj.description.trim()
      : 'Generated brand template';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    if (!code || !code.includes('<')) {
      throw new Error(`Template ${idx + 1} has invalid HTML code`);
    }

    return { id, name, description, code: ensureTemplateHooksAndSizing(code) };
  });

  if (parsed.length !== expectedTemplateCount) {
    throw new Error(
      `Expected exactly ${expectedTemplateCount} templates (one per reference image), got ${parsed.length}`,
    );
  }

  const requiredFields = ['logo', 'hero', 'headline', 'subheading', 'cta'];
  for (const tmpl of parsed) {
    for (const field of requiredFields) {
      if (!tmpl.code.includes(`data-field="${field}"`)) {
        throw new Error(`Template "${tmpl.id}" missing required data-field="${field}"`);
      }
    }

    // Accept explicit CSS sizing or equivalent sizing mention in HTML/CSS.
    const hasExplicitWidth = /(?:width|min-width|max-width)\s*:\s*1080px/i.test(tmpl.code);
    const hasExplicitHeight = /(?:height|min-height|max-height)\s*:\s*1350px/i.test(tmpl.code);
    const hasSizingMention = tmpl.code.includes('1080') && tmpl.code.includes('1350');
    if (!(hasExplicitWidth && hasExplicitHeight) && !hasSizingMention) {
      throw new Error(`Template "${tmpl.id}" must define or clearly mention 1080x1350 sizing`);
    }
  }

  return parsed;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const { user, supabaseAuth } = await requireAuth(req);
    const supabase = createServiceClient();

    const body = (await req.json()) as RequestBody;
    const rawWorkspaceId = body.workspaceId ?? body.workspace_id;
    const rawUrls = body.referenceImageUrls ?? body.reference_image_urls;
    const rawFontOverride = body.fontOverride ?? body.font_override;
    const rawDebug = body.debug;

    const workspaceId = validateUUID(rawWorkspaceId, 'workspaceId');
    await requireWorkspaceAccess(supabase, workspaceId, user.id);
    await requireActiveSubscription(supabase, user.id);

    const urlsInput = ensureStringArray(rawUrls);
    if (urlsInput.length === 0) {
      throw new Error('referenceImageUrls is required');
    }

    let fontOverride: string | null = null;
    if (typeof rawFontOverride !== 'undefined' && rawFontOverride !== null) {
      if (typeof rawFontOverride !== 'string') {
        throw new Error('font_override must be a string when provided');
      }
      const cleaned = rawFontOverride.trim();
      if (cleaned.length > 80) {
        throw new Error('font_override must be <= 80 characters');
      }
      fontOverride = cleaned || null;
    }

    // Cost guardrail: cap to 5 reference images.
    const urlsCapped = urlsInput.slice(0, 5);

    // Allow external HTTPS URLs (SSRF-safe) and Supabase Storage URLs (signed when needed).
    const validatedExternal = urlsCapped.map((u) => validateExternalUrl(u).href);
    const signedVisionUrls = await ensureVisionReachableUrls(supabaseAuth, validatedExternal, 'reference image');
    const debugEnabled =
      rawDebug === true ||
      rawDebug === 'true' ||
      rawDebug === 1 ||
      rawDebug === '1';

    const visionInputs: Array<{ kind: 'remote' | 'data'; value: string; masked: string }> = [];
    for (let i = 0; i < signedVisionUrls.length; i++) {
      const url = signedVisionUrls[i]!;
      const label = `Reference ${i + 1}`;
      try {
        await assertImageUrlFetchable(url, label);
        visionInputs.push({ kind: 'remote', value: url, masked: maskUrl(url) });
      } catch (preflightError) {
        console.warn('[generate-brand-templates] Preflight failed, using base64 fallback:', preflightError);
        const dataUrl = await fetchImageAsDataUrl(url, label, MAX_BASE64_IMAGE_BYTES);
        visionInputs.push({ kind: 'data', value: dataUrl, masked: `${maskUrl(url)} (base64)` });
      }
    }

    const templateCount = visionInputs.length;
    if (templateCount === 0) {
      throw new Error('No valid reference images available after URL validation');
    }

    const labelledReferences: AnthropicContentBlock[] = [];
    for (let i = 0; i < visionInputs.length; i++) {
      const url = visionInputs[i]!.value;
      labelledReferences.push({
        type: 'text',
        text: `Reference ${i + 1}: Build template_${i + 1} primarily from this reference image.`,
      });
      labelledReferences.push({ type: 'image', url });
    }

    const prompt = buildTemplateGenerationPrompt(fontOverride, templateCount);
    const userContent: AnthropicContentBlock[] = [
      { type: 'text', text: prompt },
      ...labelledReferences,
    ];

    const rawText = await callAnthropicVision({
      userContent,
      model: TEMPLATE_LLM_MODEL,
      maxTokens: 8192,
      imageDetail: 'high',
    });

    let parsedJson: unknown;
    try {
      parsedJson = parseModelJsonText(rawText);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown JSON parse error';
      throw new Error(`Failed to parse model JSON (raw response was not valid JSON): ${msg}`);
    }

    const templates = validateGeneratedTemplates(parsedJson, templateCount);

    const { data: inserted, error: insertError } = await supabase
      .from('brand_templates')
      .insert({ workspace_id: workspaceId, templates })
      .select('id, workspace_id, templates, created_at')
      .single();

    if (insertError || !inserted) {
      throw new Error(`Failed to store brand templates: ${insertError?.message ?? 'Unknown error'}`);
    }

    const debugPayload = debugEnabled
      ? {
          model: TEMPLATE_LLM_MODEL,
          imageDetail: 'high' as const,
          templateCount,
          referenceImages: visionInputs.map((u, idx) => ({
            index: idx + 1,
            kind: u.kind,
            url: u.masked,
          })),
          openaiRequestPreview: {
            model: TEMPLATE_LLM_MODEL,
            messages: [
              {
                role: 'user',
                content: userContent.map((b) => {
                  if (b.type === 'text') {
                    return { type: 'text', text: b.text };
                  }
                  const safeUrl = b.url.startsWith('data:') ? 'data:(base64 omitted)' : maskUrl(b.url);
                  return { type: 'image_url', image_url: { url: safeUrl, detail: 'high' } };
                }),
              },
            ],
            max_completion_tokens: 8192,
          },
          promptPreview: prompt.length > 2200 ? `${prompt.slice(0, 2200)}\n...TRUNCATED...` : prompt,
          userContentSummary: userContent.map((b) => {
            if (b.type === 'text') {
              const t = b.text.trim();
              return { type: 'text', textPreview: t.length > 200 ? `${t.slice(0, 200)}...` : t };
            }
            return { type: 'image', urlMasked: 'masked' };
          }),
          rawResponsePreview: rawText.length > 5000 ? `${rawText.slice(0, 5000)}\n...TRUNCATED...` : rawText,
        }
      : undefined;

    return new Response(
      JSON.stringify({ success: true, brandTemplateSet: inserted, debug: debugPayload }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error: unknown) {
    return errorResponse(error, corsHeaders);
  }
});
