import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { BrandSettings } from "@/types/brandDNA";

const normalizeStringArray = (value: any): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((entry: any) => String(entry).trim()).filter(Boolean);
      }
    } catch {
      // Not JSON, fall back to comma separated parsing
    }
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  if (typeof value === "object") {
    return Object.values(value)
      .map((entry) => String(entry).trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeBrandSettings = (data: any): BrandSettings => {
  const colours = normalizeStringArray(data?.colours ?? data?.colors);
  const values = normalizeStringArray(data?.values);

  return {
    id: data?.id ?? null,
    workspace_id: data?.workspace_id,
    brand_name: data?.brand_name ?? "",
    logo_url: data?.logo_url ?? null,
    tone_of_voice: data?.tone_of_voice ?? null,
    colours,
    values,
    summary: data?.summary ?? null,
    primary_colour: data?.primary_colour ?? null,
    secondary_colour: data?.secondary_colour ?? null,
    audience: data?.audience ?? null,
    created_at: data?.created_at,
    updated_at: data?.updated_at,
    content_examples: data?.content_examples ?? null,
    example_images: data?.example_images ?? null,
    font_family: data?.font_family ?? null,
    brand_vibe: data?.brand_vibe ?? null,
    industry: data?.industry ?? null,
    business_name: data?.business_name ?? null,
    instagram_handle: data?.instagram_handle ?? null,
    location: data?.location ?? null,
    layout_family: data?.layout_family ?? null,
  };
};

interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  website_url?: string | null;
  created_at: string;
  onboarding_completed: boolean;
}

interface WorkspaceContextType {
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  brandSettings: BrandSettings | null;
  loading: boolean;
  selectWorkspace: (workspace: Workspace) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshBrandSettings: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [brandSettings, setBrandSettings] = useState<BrandSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const fetchingWorkspacesRef = useRef(false);

  const createDefaultWorkspace = async (userId: string) => {
    try {
      // Check if user already has a workspace first (double check)
      const { data: existing } = await supabase
        .from('workspaces')
        .select('*')
        .eq('owner_id', userId)
        .limit(1);
        
      if (existing && existing.length > 0) {
        return existing[0];
      }

      const { data, error } = await supabase
        .from('workspaces')
        .insert([
          { 
            name: 'My Workspace',
            owner_id: userId,
            website_url: null,
            onboarding_completed: false,
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating default workspace:', error);
      return null;
    }
  };

  const createDefaultBrandSettings = async (workspace: Workspace) => {
    try {
      const { data, error } = await supabase
        .from('brand_settings')
        .insert([
          {
            workspace_id: workspace.id,
            brand_name: workspace.name,
            tone_of_voice: null,
            colours: [],
            values: [],
            summary: '',
            logo_url: null,
            primary_colour: null,
            secondary_colour: null,
            audience: '',
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return normalizeBrandSettings(data);
    } catch (error) {
      console.error('Error creating default brand settings:', error);
      return null;
    }
  };

  const fetchWorkspaces = async () => {
    if (fetchingWorkspacesRef.current) return;
    fetchingWorkspacesRef.current = true;
    // Always show loading while a real fetch is in-flight so the UI never
    // flashes "No workspace found" while the workspace is being created.
    setLoading(true);
    try {
      if (!user) {
        setCurrentWorkspace(null);
        setWorkspaces([]);
        setBrandSettings(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      let workspaceList = data || [];

      // If no workspace exists, create one
      if (workspaceList.length === 0) {
        const newWorkspace = await createDefaultWorkspace(user.id);
        if (newWorkspace) {
          workspaceList = [newWorkspace];
        }
      }

      const normalizedList: Workspace[] = workspaceList.map((w) => {
        const raw = w as Workspace & { onboarding_completed?: boolean };
        return {
          ...w,
          // Only explicit DB true = completed. Anything else (false, null, missing) = needs onboarding.
          // Matches selectWorkspace() so new workspaces are never mistaken for completed.
          onboarding_completed: raw.onboarding_completed === true,
        };
      });

      setWorkspaces(normalizedList);

      // Select first workspace if none selected
      if (!currentWorkspace && normalizedList.length > 0) {
        const savedWorkspaceId = localStorage.getItem("currentWorkspaceId");
        const saved = normalizedList.find((w) => w.id === savedWorkspaceId);
        const nextWorkspace = saved || normalizedList[0];

        setCurrentWorkspace(nextWorkspace);
        if (!saved) {
          localStorage.setItem("currentWorkspaceId", nextWorkspace.id);
        }
      } else if (currentWorkspace) {
        const fresh = normalizedList.find((w) => w.id === currentWorkspace.id);
        if (fresh) {
          setCurrentWorkspace(fresh);
        }
      }
    } catch (error) {
      console.error('Error fetching workspaces:', error);
      toast({
        title: "Error",
        description: "Failed to load workspaces",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      fetchingWorkspacesRef.current = false;
    }
  };

  const fetchBrandSettings = async () => {
    if (!currentWorkspace) {
      setBrandSettings(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Create blank entry if missing
        const newSettings = await createDefaultBrandSettings(currentWorkspace);
        setBrandSettings(newSettings ?? null);
      } else {
        let merged = normalizeBrandSettings(data);
        const { data: assetsRow, error: assetsError } = await supabase
          .from('brand_assets')
          .select('colours')
          .eq('workspace_id', currentWorkspace.id)
          .maybeSingle();
        if (!assetsError && assetsRow?.colours != null) {
          const fromAssets = normalizeStringArray(assetsRow.colours);
          if (fromAssets.length > 0) {
            merged = { ...merged, colours: fromAssets };
          }
        }
        setBrandSettings(merged);
      }
    } catch (error) {
      console.error('Error fetching brand settings:', error);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, [user]);

  useEffect(() => {
    fetchBrandSettings();
  }, [currentWorkspace]);

  const selectWorkspace = (workspace: Workspace) => {
    // Only explicit true means onboarding is done (new workspaces / API payloads may omit the field).
    const normalized: Workspace = {
      ...workspace,
      onboarding_completed: workspace.onboarding_completed === true,
    };
    setCurrentWorkspace(normalized);
    localStorage.setItem('currentWorkspaceId', normalized.id);
    setWorkspaces((prev) => {
      const idx = prev.findIndex((w) => w.id === normalized.id);
      if (idx === -1) {
        return [normalized, ...prev];
      }
      const next = [...prev];
      next[idx] = { ...next[idx], ...normalized };
      return next;
    });
  };

  const refreshWorkspaces = async () => {
    fetchingWorkspacesRef.current = false;
    await fetchWorkspaces();
  };

  const refreshBrandSettings = async () => {
    await fetchBrandSettings();
  };

  return (
    <WorkspaceContext.Provider
      value={{
        currentWorkspace,
        workspaces,
        brandSettings,
        loading,
        selectWorkspace,
        refreshWorkspaces,
        refreshBrandSettings,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
