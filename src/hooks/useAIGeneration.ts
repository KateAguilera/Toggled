import { useState, useCallback } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useBrandDNACheck } from "@/hooks/useBrandDNACheck";
import { generateWithAI } from "@/services/aiGeneration";
import type { AIGenerationRequest, AIGenerationResponse } from "@/types/brandDNA";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";

interface UseAIGenerationOptions {
  type: 'content' | 'image' | 'enhancement' | 'template';
  onSuccess?: (response: AIGenerationResponse) => void;
  onError?: (error: string) => void;
}

/**
 * Unified AI Generation Hook
 * 
 * Provides consistent state management and error handling for all AI generation features.
 * Uses brandSettings from WorkspaceContext instead of making separate DB queries.
 */
export function useAIGeneration(options: UseAIGenerationOptions) {
  const { currentWorkspace, brandSettings } = useWorkspace();
  const { user } = useAuth();
  const { hasBrandDNA, loading: brandDNALoading } = useBrandDNACheck();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Generate content using AI
   */
  const generate = useCallback(async (
    prompt: string,
    additionalContext?: Record<string, any>
  ): Promise<AIGenerationResponse | null> => {
    if (!hasBrandDNA) {
      const errorMsg = "Brand DNA is required. Please set up your Brand DNA first.";
      setError(errorMsg);
      options.onError?.(errorMsg);
      return {
        success: false,
        error: errorMsg
      };
    }

    if (!prompt || !prompt.trim()) {
      const errorMsg = "Prompt is required.";
      setError(errorMsg);
      options.onError?.(errorMsg);
      return {
        success: false,
        error: errorMsg
      };
    }

    if (!brandSettings) {
      const errorMsg = "Failed to load Brand DNA. Please try again.";
      setError(errorMsg);
      options.onError?.(errorMsg);
      return {
        success: false,
        error: errorMsg
      };
    }

    setLoading(true);
    setError(null);

    try {
      // Build unified request using brandSettings from context
      const request: AIGenerationRequest = {
        brandSettings,
        prompt: prompt.trim(),
        type: options.type,
        workspaceId: currentWorkspace?.id,
        userId: user?.id,
        additionalContext
      };

      // Call unified service
      const response = await generateWithAI(request);

      if (response.success) {
        setError(null);
        options.onSuccess?.(response);
      } else {
        const err = sanitizeUserFacingMessage(response.error || "Generation failed");
        setError(err);
        options.onError?.(err);
      }

      return response;
    } catch (error: unknown) {
      const errorMsg = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "An unexpected error occurred",
      );
      setError(errorMsg);
      options.onError?.(errorMsg);
      return {
        success: false,
        error: errorMsg
      };
    } finally {
      setLoading(false);
    }
  }, [hasBrandDNA, brandSettings, currentWorkspace?.id, user?.id, options]);

  /**
   * Reset error state
   */
  const reset = useCallback(() => {
    setError(null);
  }, []);

  return {
    generate,
    loading: loading || brandDNALoading,
    error,
    hasBrandDNA,
    reset
  };
}
