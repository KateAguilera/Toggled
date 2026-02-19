import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface Campaign {
  id: string;
  title: string;
  description: string;
  prompt: string;
  created_at: string;
  first_creative_thumbnail?: string;
  templatesVersion?: 'v1' | 'v2'; // Template version flag for this campaign
}

export default function Home() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  useWorkspaceRouteSync(workspaceId);
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  useEffect(() => {
    loadCampaigns();
  }, [currentWorkspace?.id, workspaceId]);

  const loadCampaigns = async () => {
    const wsId = currentWorkspace?.id ?? workspaceId;
    if (!wsId) return;

    try {
      setLoadingCampaigns(true);
      const { data, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('workspace_id', wsId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      // For each campaign, get the first creative's thumbnail
      const campaignsWithThumbnails = await Promise.all(
        (data || []).map(async (campaign) => {
          const { data: creatives } = await supabase
            .from('creatives')
            .select('background_image_url')
            .eq('campaign_id', campaign.id)
            .limit(1)
            .single();

          return {
            ...campaign,
            first_creative_thumbnail: creatives?.background_image_url || null,
          };
        })
      );

      setCampaigns(campaignsWithThumbnails);
    } catch (error: any) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoadingCampaigns(false);
    }
  };

  return (
    <AppLayout>
      <PageShell className="space-y-8 animate-fade-in">
        <div>
          <h1 className="text-2xl font-heading font-bold">Home</h1>
          <p className="text-muted-foreground mt-2">
            Start from our suggestions or prompt to create a new campaign.
          </p>
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={() => navigate(`/workspaces/${(currentWorkspace?.id ?? workspaceId)}/public-campaigns`)}
            >
              Open Campaign Library
            </Button>
          </div>
        </div>

        {/* Recent Campaigns */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Recent Campaigns</h2>
          {loadingCampaigns ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : campaigns.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {campaigns.map((campaign) => (
                <Card
                  key={campaign.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => navigate(`/workspaces/${(currentWorkspace?.id ?? workspaceId)}/campaigns/${campaign.id}`)}
                >
                  <CardContent className="p-4">
                    {campaign.first_creative_thumbnail && (
                      <img
                        src={campaign.first_creative_thumbnail}
                        alt={campaign.title}
                        className="w-full aspect-square object-cover rounded mb-3"
                      />
                    )}
                    <h3 className="font-semibold line-clamp-1">{campaign.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                      {campaign.description}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(campaign.created_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No campaigns yet. Create your first campaign above!
                </p>
              </CardContent>
            </Card>
          )}
        </div>

      </PageShell>
    </AppLayout>
  );
}

