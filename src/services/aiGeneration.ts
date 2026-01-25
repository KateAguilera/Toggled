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
    let response: AIGenerationResponse;

    switch (request.type) {
      case 'content':
        response = await generateContent(request);
        break;
      
      case 'suggestions':
        response = await generateSuggestions(request);
        break;
      
      case 'enhancement':
        response = await generateEnhancement(request);
        break;
      
      case 'template':
        response = await generateTemplate(request);
        break;
      
      case 'image':
        response = await generateImage(request);
        break;
      
      default:
        return {
          success: false,
          error: `Unknown generation type: ${request.type}`
        };
    }

    return response;
  } catch (error: any) {
    console.error('AI Generation error:', error);
    return {
      success: false,
      error: error.message || "An unexpected error occurred during AI generation"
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
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Content generation failed"
    };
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
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Suggestions generation failed"
    };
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
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Video enhancement failed"
    };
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
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Template generation failed"
    };
  }
}

/**
 * Generate image only
 */
async function generateImage(request: AIGenerationRequest): Promise<AIGenerationResponse> {
  // For now, image generation is handled within content/template generation
  // This can be expanded if standalone image generation is needed
  return {
    success: false,
    error: "Standalone image generation not yet implemented"
  };
}

/**
 * Format Brand Settings for API request
 * Converts Brand Settings object to format expected by edge functions
 */
function formatBrandSettingsForRequest(brandSettings: BrandSettings) {
  return {
    brandName: brandSettings.brand_name,
    tone: brandSettings.tone_of_voice,
    keywords: brandSettings.values,
    audience: brandSettings.audience,
    colors: brandSettings.colours,
    logoUrl: brandSettings.logo_url,
    copyExamples: brandSettings.content_examples,
    // Map missing fields to safe defaults or nulls if edge functions require them
    images: [], 
    bio: brandSettings.summary
  };
}
