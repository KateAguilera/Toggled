import { callEdgeFunction } from "@/actions/edgeFunctions";

// ============================================================
// TYPE DEFINITIONS
// ============================================================

export interface GenerateContentPayload {
  contentType: string;
  tone: string;
  topic: string;
  keywords?: string;
  brandId?: string;
}

export interface GenerateContentResponse {
  content: string;
  [key: string]: any;
}

export interface GenerateBrandPostPayload {
  brand_id: string;
  topic: string;
  platform?: string;
  tone?: string;
}

export interface GenerateBrandPostResponse {
  post: string;
  [key: string]: any;
}

export interface GeneratePostSuggestionsPayload {
  brand_id: string;
  count?: number;
}

export interface GeneratePostSuggestionsResponse {
  suggestions: string[];
  [key: string]: any;
}

export interface EnhanceVideoPayload {
  video_url: string;
  brand_id?: string;
  enhancement_type?: string;
}

export interface EnhanceVideoResponse {
  enhanced_url: string;
  [key: string]: any;
}

export interface RenderTemplatePayload {
  template_id: string;
  variables: Record<string, any>;
}

export interface RenderTemplateResponse {
  rendered: string;
  [key: string]: any;
}

export interface GenerateImageLabPayload {
  prompt: string;
  style?: string;
  brand_id?: string;
  workspaceId?: string;
  workspace_id?: string;
  referenceImageUrl?: string; // Optional reference image for img2img layout matching
}

export interface GenerateImageLabResponse {
  image_url: string;
  generated?: any[];
  [key: string]: any;
}

export interface GenerateContentLabPayload {
  prompt: string;
  content_type?: string;
  brand_id?: string;
  workspaceId?: string;
  workspace_id?: string;
}

export interface GenerateContentLabResponse {
  content: string;
  generated?: any[];
  [key: string]: any;
}

export interface EnhanceTextPayload {
  workspaceId: string;
  currentText?: string;
  fieldType: 'header' | 'social_copy' | 'text';
  customPrompt?: string;
  templateContext?: string;
  constraints?: {
    exactWords?: number;
    maxChars?: number;
  };
}

export interface EnhanceTextResponse {
  text: string;
  [key: string]: any;
}

// ============================================================
// SERVER ACTIONS
// ============================================================

/**
 * Generate content using AI
 */
export async function generateContent(payload: GenerateContentPayload) {
  return callEdgeFunction<GenerateContentResponse>("generate-content", payload);
}

/**
 * Generate a brand-specific post
 */
export async function generateBrandPost(payload: GenerateBrandPostPayload) {
  return callEdgeFunction<GenerateBrandPostResponse>("generate-brand-post", payload);
}

/**
 * Generate post suggestions for a brand
 */
export async function generatePostSuggestions(payload: GeneratePostSuggestionsPayload) {
  return callEdgeFunction<GeneratePostSuggestionsResponse>("generate-post-suggestions", payload);
}

/**
 * Enhance video with AI
 */
export async function enhanceVideo(payload: EnhanceVideoPayload) {
  return callEdgeFunction<EnhanceVideoResponse>("enhance-video", payload);
}

/**
 * Render a template with variables
 */
export async function renderTemplate(payload: RenderTemplatePayload) {
  return callEdgeFunction<RenderTemplateResponse>("render-template", payload);
}

/**
 * Generate image in lab mode
 */
export async function generateImageLab(payload: GenerateImageLabPayload) {
  return callEdgeFunction<GenerateImageLabResponse>("generate-image-lab", payload);
}

/**
 * Generate content in lab mode
 */
export async function generateContentLab(payload: GenerateContentLabPayload) {
  return callEdgeFunction<GenerateContentLabResponse>("generate-content-lab", payload);
}

/**
 * Enhance/rewrite text using AI with brand voice
 */
export async function enhanceText(payload: EnhanceTextPayload) {
  return callEdgeFunction<EnhanceTextResponse>("enhance-text", payload);
}

