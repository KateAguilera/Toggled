/**
 * Anthropic Claude API utilities for text and vision generation.
 * Uses model claude-sonnet-4-5-20250929.
 */

const ANTHROPIC_MODEL = 'claude-sonnet-4-5-20250929';
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

export type AnthropicTextBlock = { type: 'text'; text: string };
export type AnthropicImageBlock = { type: 'image'; url: string };
export type AnthropicContentBlock = AnthropicTextBlock | AnthropicImageBlock;

export interface CallAnthropicOptions {
  system?: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
  apiKey?: string; // Optional override; otherwise uses ANTHROPIC_API_KEY from env
}

export interface CallAnthropicVisionOptions {
  system?: string;
  userContent: AnthropicContentBlock[];
  maxTokens?: number;
  apiKey?: string; // Optional override; otherwise uses ANTHROPIC_API_KEY from env
}

/**
 * Call Anthropic Messages API for text-only generation.
 */
export async function callAnthropic(options: CallAnthropicOptions): Promise<string> {
  const apiKey = options.apiKey ?? Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }

  const { system, userMessage, maxTokens = 1024, temperature } = options;

  const body: Record<string, unknown> = {
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: userMessage }],
  };

  if (system) {
    body.system = system;
  }

  if (typeof temperature === 'number') {
    body.temperature = temperature;
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[callAnthropic] API error:', response.status, errorText);
    throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text');
  const text = textBlock?.text?.trim() ?? '';

  if (!text) {
    throw new Error('Anthropic returned no text content');
  }

  return text;
}

/**
 * Call Anthropic Messages API for vision (text + images).
 */
export async function callAnthropicVision(options: CallAnthropicVisionOptions): Promise<string> {
  const apiKey = options.apiKey ?? Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }

  const { system, userContent, maxTokens = 1024 } = options;

  // Convert our content format to Anthropic's format
  const content = userContent.map((block) => {
    if (block.type === 'text') {
      return { type: 'text' as const, text: block.text };
    }
    return {
      type: 'image' as const,
      source: { type: 'url' as const, url: block.url },
    };
  });

  const body: Record<string, unknown> = {
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content }],
  };

  if (system) {
    body.system = system;
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[callAnthropicVision] API error:', response.status, errorText);
    throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text');
  const text = textBlock?.text?.trim() ?? '';

  if (!text) {
    throw new Error('Anthropic returned no text content');
  }

  return text;
}
