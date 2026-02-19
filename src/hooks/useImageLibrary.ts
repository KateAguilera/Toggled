import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";

interface ImageLibraryState {
  images: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useImageLibrary(): ImageLibraryState {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadImages = useCallback(async () => {
    if (!currentWorkspace?.id) {
      setImages([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data: assetsData, error: assetsError } = await supabase
        .from("brand_assets")
        .select("images")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (assetsError) {
        console.warn("[useImageLibrary] brand_assets fetch error:", assetsError);
      }

      const brandImages = Array.isArray(assetsData?.images) ? assetsData?.images : [];

      let uploadImages: string[] = [];
      if (user?.id) {
        const uploadsPrefix = `user-uploads/${user.id}`;
        const { data: uploads, error: uploadsError } = await supabase.storage
          .from("generated-content")
          .list(uploadsPrefix, {
            limit: 200,
            sortBy: { column: "created_at", order: "desc" },
          });

        if (uploadsError) {
          console.warn("[useImageLibrary] uploads list error:", uploadsError);
        }

        uploadImages =
          uploads?.map((item) => {
            const { data: publicUrlData } = supabase.storage
              .from("generated-content")
              .getPublicUrl(`${uploadsPrefix}/${item.name}`);
            return publicUrlData.publicUrl;
          }) ?? [];
      }

      const merged = Array.from(new Set([...brandImages, ...uploadImages].filter(Boolean)));
      setImages(merged);
    } catch (err: any) {
      console.error("[useImageLibrary] Failed to load images:", err);
      setError(err?.message || "Failed to load images");
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace?.id, user?.id]);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  return useMemo(
    () => ({
      images,
      loading,
      error,
      refresh: loadImages,
    }),
    [images, loading, error, loadImages],
  );
}

