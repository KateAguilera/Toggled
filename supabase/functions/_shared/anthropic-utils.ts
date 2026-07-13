/**
 * OpenAI Chat Completions utilities for text and vision generation.
 *
 * Note: The exported function names are kept for backwards compatibility
 * across the edge-function codebase. They now call OpenAI using OPENAI_API_KEY.
 */

const OPENAI_DEFAULT_MODEL = 'gpt-4o-mini';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

export type AnthropicTextBlock = { type: 'text'; text: string };
export type AnthropicImageBlock = { type: 'image'; url: string };
export type AnthropicContentBlock = AnthropicTextBlock | AnthropicImageBlock;

export interface CallAnthropicOptions {
  system?: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
  model?: string; // Optional override; defaults to OPENAI_DEFAULT_MODEL
  apiKey?: string; // Optional override; otherwise uses OPENAI_API_KEY from env
}

export interface CallAnthropicVisionOptions {
  system?: string;
  userContent: AnthropicContentBlock[];
  maxTokens?: number;
  model?: string; // Optional override; defaults to OPENAI_DEFAULT_MODEL
  apiKey?: string; // Optional override; otherwise uses OPENAI_API_KEY from env
  imageDetail?: 'auto' | 'low' | 'high';
  temperature?: number;
  responseFormat?: 'json_object';
}

type OpenAIChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
  error?: { message?: string };
};

function resolveModel(rawModel: unknown): string {
  if (typeof rawModel !== 'string') return OPENAI_DEFAULT_MODEL;
  const trimmed = rawModel.trim();
  if (!trimmed) return OPENAI_DEFAULT_MODEL;

  // Back-compat mapping if any callers still pass Claude model names.
  const lower = trimmed.toLowerCase();
  if (lower.includes('claude') || lower.includes('sonnet') || lower.includes('opus')) {
    // Treat "opus" as a signal for the higher-quality OpenAI model.
    if (lower.includes('opus')) return 'gpt-4o';
    return OPENAI_DEFAULT_MODEL;
  }

  return trimmed;
}

async function openaiRequest(body: Record<string, unknown>, apiKey: string, logLabel: string): Promise<string> {
  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const raw = await response.text();
  if (!response.ok) {
    console.error(`[${logLabel}] OpenAI API error:`, response.status, raw);
    const detail = raw.length > 600 ? `${raw.slice(0, 600)}...` : raw;
    throw new Error(`OpenAI API error: ${response.status} ${response.statusText}${detail ? ` - ${detail}` : ''}`);
  }

  let data: OpenAIChatCompletionResponse;
  try {
    data = JSON.parse(raw) as OpenAIChatCompletionResponse;
  } catch {
    throw new Error('OpenAI returned non-JSON response');
  }

  const text = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (!text) {
    const errMsg = data.error?.message ? ` (${data.error.message})` : '';
    throw new Error(`OpenAI returned no text content${errMsg}`);
  }
  return text;
}

function prefersMaxCompletionTokens(model: string): boolean {
  const lower = model.toLowerCase();
  return lower.startsWith('gpt-5');
}

/**
 * Text-only generation (OpenAI Chat Completions).
 */
export async function callAnthropic(options: CallAnthropicOptions): Promise<string> {
  const apiKey = options.apiKey ?? Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const { system, userMessage, maxTokens = 1024, temperature, model } = options;
  const resolvedModel = resolveModel(model);

  const messages: Array<Record<string, unknown>> = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: userMessage });

  const tokenKey = prefersMaxCompletionTokens(resolvedModel) ? 'max_completion_tokens' : 'max_tokens';
  const body: Record<string, unknown> = {
    model: resolvedModel,
    messages,
    [tokenKey]: maxTokens,
  };
  if (typeof temperature === 'number') body.temperature = temperature;

  return openaiRequest(body, apiKey, 'callAnthropic');
}

/**
 * Vision generation (OpenAI Chat Completions with image_url blocks).
 */
export async function callAnthropicVision(options: CallAnthropicVisionOptions): Promise<string> {
  const apiKey = options.apiKey ?? Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const { system, userContent, maxTokens = 1024, model, imageDetail, temperature, responseFormat } = options;
  const resolvedModel = resolveModel(model);

  const content = userContent.map((block) => {
    if (block.type === 'text') {
      return { type: 'text' as const, text: block.text };
    }
    return {
      type: 'image_url' as const,
      image_url: imageDetail ? { url: block.url, detail: imageDetail } : { url: block.url },
    };
  });

  const messages: Array<Record<string, unknown>> = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content });

  const tokenKey = prefersMaxCompletionTokens(resolvedModel) ? 'max_completion_tokens' : 'max_tokens';
  const body: Record<string, unknown> = {
    model: resolvedModel,
    messages,
    [tokenKey]: maxTokens,
  };
  if (typeof temperature === 'number') body.temperature = temperature;
  if (responseFormat) body.response_format = { type: responseFormat };

  return openaiRequest(body, apiKey, 'callAnthropicVision');
}
