import { useState, useEffect } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Settings, CheckCircle, XCircle, Image, Palette, Type } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface WorkspaceDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface BrandAssets {
  logo_url: string | null;
  images: string[];
  fonts: string[];
  colours: string[];
}

interface BrandVoice {
  tone: string | null;
  bio: string | null;
  keywords: string[];
  audience: string | null;
  competitors: string[];
}

interface LinkedInIntegration {
  platform_username: string | null;
}

export function WorkspaceDrawer({ open, onOpenChange }: WorkspaceDrawerProps) {
  const { currentWorkspace, workspaces, selectWorkspace } = useWorkspace();
  const [brandAssets, setBrandAssets] = useState<BrandAssets | null>(null);
  const [brandVoice, setBrandVoice] = useState<BrandVoice | null>(null);
  const [linkedinIntegration, setLinkedinIntegration] = useState<LinkedInIntegration | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (currentWorkspace && open) {
      fetchWorkspaceData();
    }
  }, [currentWorkspace, open]);

  const fetchWorkspaceData = async () => {
    if (!currentWorkspace) return;

    try {
      setLoading(true);

      // Fetch brand assets
      const { data: assetsData } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .single();

      setBrandAssets(assetsData);

      // Fetch brand voice
      const { data: voiceData } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .single();

      setBrandVoice(voiceData);

      // Fetch LinkedIn integration
      const { data: integrationData } = await supabase.rpc('get_user_integrations_safe');
      
      const linkedin = integrationData?.find((i: any) => i.platform === 'linkedin');
      setLinkedinIntegration(linkedin || null);

    } catch (error) {
      console.error('Error fetching workspace data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupBrandDNA = () => {
    onOpenChange(false);
    navigate('/brand-dna');
  };

  const handleSettings = () => {
    onOpenChange(false);
    navigate('/workspace-settings');
  };

  if (!currentWorkspace) {
    return null;
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[400px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl">{currentWorkspace.name}</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Workspace Settings Button */}
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={handleSettings}
          >
            <Settings className="h-4 w-4" />
            Workspace Settings
          </Button>

          {/* Brand DNA Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Brand DNA</h3>
              <Button size="sm" onClick={handleSetupBrandDNA}>
                {brandAssets || brandVoice ? 'Edit' : 'Setup'}
              </Button>
            </div>

            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : brandAssets || brandVoice ? (
              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Brand DNA configured</span>
                </div>
                {brandVoice?.tone && (
                  <p className="text-sm text-muted-foreground">Tone: {brandVoice.tone}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-dashed p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <XCircle className="h-4 w-4" />
                  <span>No Brand DNA configured</span>
                </div>
              </div>
            )}
          </div>

          {/* Assets Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Assets</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-lg border p-3 text-center">
                <Image className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs font-medium">Images</p>
                <p className="text-lg font-bold">{brandAssets?.images?.length || 0}</p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <Palette className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs font-medium">Colors</p>
                <p className="text-lg font-bold">{brandAssets?.colours?.length || 0}</p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <Type className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs font-medium">Fonts</p>
                <p className="text-lg font-bold">{brandAssets?.fonts?.length || 0}</p>
              </div>
            </div>
          </div>

          {/* LinkedIn Integration */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Integrations</h3>
            <div className="rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-[#0A66C2] rounded">
                    <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium">LinkedIn</p>
                    {linkedinIntegration ? (
                      <p className="text-xs text-muted-foreground">
                        {linkedinIntegration.platform_username || 'Connected'}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Not connected</p>
                    )}
                  </div>
                </div>
                {linkedinIntegration ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>

          {/* Switch Workspace */}
          {workspaces.length > 1 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Switch Workspace</h3>
              <div className="space-y-2">
                {workspaces.map((workspace) => (
                  <Button
                    key={workspace.id}
                    variant={workspace.id === currentWorkspace.id ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => {
                      selectWorkspace(workspace);
                      toast({
                        title: "Workspace switched",
                        description: `Now working in ${workspace.name}`
                      });
                    }}
                  >
                    {workspace.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
