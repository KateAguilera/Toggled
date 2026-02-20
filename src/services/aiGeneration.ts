import type { AIGenerationRequest, AIGenerationResponse, BrandSettings } from "@/types/brandDNA";
import {
  generateBrandPost,
  generatePostSuggestions,
  enhanceVideo,
  renderTemplate
} from "@/actions/aiGeneration";

/**
 * Unified AI Generation Service
 *
 * This service handles all AI generation requests by:
 * 1. Taking Brand DNA + user input + generation type
 * 2. Formatting them into a structured request
 * 3. Routing to the appropriate edge function
 * 4. Handling errors consistently
 * 5. Returning standardized response
 */
export async function generateWithAI(
  request: AIGenerationRequest
): Promise<AIGenerationResponse> {
  try {
    // Validate request
    if (!request.brandSettings) {
      return {
        success: false,
        error: "Brand Settings are required for AI generation"
      };
    }

    if (!request.prompt || !request.prompt.trim()) {
      return {
        success: false,
        error: "Prompt is required for AI generation"
      };
    }

    // Route to appropriate edge function based on type
    switch (request.type) {
      case 'content':
        return await generateContent(request);
      case 'suggestions':
        return await generateSuggestions(request);
      case 'enhancement':
        return await generateEnhancement(request);
      case 'template':
        return await generateTemplate(request);
      case 'image':
        return await generateImage(request);
      default:
        return {
          success: false,
          error: `Unknown generation type: ${request.type}`
        };
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred during AI generation";
    return {
      success: false,
      error: message,
    };
  }
}

/**
 * Generate content (posts, captions, etc.)
 */
async function generateContent(request: AIGenerationRequest): Promise<AIGenerationResponse> {
  try {
    const data = await generateBrandPost({
      brand_id: request.workspaceId || '',
      topic: request.prompt.trim(),
      platform: request.additionalContext?.platform,
      tone: request.brandSettings.tone_of_voice || undefined
    });

    return {
      success: true,
      data: data,
      contentId: data?.contentId,
      imageUrl: data?.finalImageUrl || data?.imageUrl
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Content generation failed";
    return { success: false, error: message };
  }
}

/**
 * Generate post suggestions
 */
async function generateSuggestions(request: AIGenerationRequest): Promise<AIGenerationResponse> {
  try {
    const data = await generatePostSuggestions({
      brand_id: request.workspaceId || '',
      count: request.additionalContext?.count || 5
    });

    return {
      success: true,
      data: data,
      suggestions: data?.suggestions || []
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Suggestions generation failed";
    return { success: false, error: message };
  }
}

/**
 * Generate video enhancement
 */
async function generateEnhancement(request: AIGenerationRequest): Promise<AIGenerationResponse> {
  try {
    const data = await enhanceVideo({
      video_url: request.additionalContext?.videoUrl || '',
      brand_id: request.workspaceId,
      enhancement_type: request.additionalContext?.enhancementType
    });

    return {
      success: true,
      data: data,
      videoContentId: data?.videoContentId
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Video enhancement failed";
    return { success: false, error: message };
  }
}

/**
 * Generate template content
 */
async function generateTemplate(request: AIGenerationRequest): Promise<AIGenerationResponse> {
  try {
    const data = await renderTemplate({
      template_id: request.additionalContext?.templateId || '',
      variables: {
        logoUrl: request.brandSettings.logo_url,
        contentPrompt: request.prompt.trim(),
        ...request.additionalContext
      }
    });

    return {
      success: true,
      data: data,
      contentId: data?.contentId,
      imageUrl: data?.finalImageUrl || data?.rendered
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Template generation failed";
    return { success: false, error: message };
  }
}

/**
 * Generate image only
 */
async function generateImage(_request: AIGenerationRequest): Promise<AIGenerationResponse> {
  return {
    success: false,
    error: "Standalone image generation not yet implemented"
  };
}
