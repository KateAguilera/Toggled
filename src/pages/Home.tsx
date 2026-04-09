import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, Heart } from "lucide-react";
import {
  fetchCampaignDefinitions,
  formatActiveWindowLabel,
  type CampaignDefinition,
} from "@/config/campaignDefinitions";

interface Campaign {
  id: string;
  title: string;
  description: string;
  prompt: string;
  created_at: string;
  first_creative_thumbnail?: string;
}

export default function Home() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  useWorkspaceRouteSync(workspaceId);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [generating, setGenerating] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const [campaignDefinitions, setCampaignDefinitions] = useState<CampaignDefinition[]>([]);
  const [loadingDefinitions, setLoadingDefinitions] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [offerDetails, setOfferDetails] = useState<string>("");

  useEffect(() => {
    loadCampaigns();
  }, [currentWorkspace?.id, workspaceId]);

  useEffect(() => {
    loadCampaignDefinitions();
  }, []);

  useEffect(() => {
    if (campaignDefinitions.length === 0) return;
    const hasSelected = campaignDefinitions.some((d) => d.id === selectedPreset);
    if (!hasSelected) {
      setSelectedPreset(campaignDefinitions[0].id);
    }
  }, [campaignDefinitions, selectedPreset]);

  const selectedDefinition = useMemo(
    () => campaignDefinitions.find((d) => d.id === selectedPreset) ?? null,
    [campaignDefinitions, selectedPreset],
  );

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

      const campaignList = data || [];

      // Fetch first creative thumbnail for each campaign in a single batched query
      let thumbnailMap: Record<string, string | null> = {};
      if (campaignList.length > 0) {
        const campaignIds = campaignList.map((c) => c.id);
        const { data: creativesData } = await supabase
          .from('creatives')
          .select('campaign_id, background_image_url')
          .in('campaign_id', campaignIds)
          .order('created_at', { ascending: true });

        // Keep only the first creative per campaign
        for (const creative of creativesData || []) {
          if (!thumbnailMap[creative.campaign_id]) {
            thumbnailMap[creative.campaign_id] = creative.background_image_url ?? null;
          }
        }
      }

      const campaignsWithThumbnails = campaignList.map((campaign) => ({
        ...campaign,
        first_creative_thumbnail: thumbnailMap[campaign.id] ?? null,
      }));

      setCampaigns(campaignsWithThumbnails);
    } catch {
      // Error loading campaigns - silently fail, user sees empty list
    } finally {
      setLoadingCampaigns(false);
    }
  };

  const loadCampaignDefinitions = async () => {
    try {
      setLoadingDefinitions(true);
      const definitions = await fetchCampaignDefinitions();
      setCampaignDefinitions(definitions);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load campaign presets";
      toast({
        title: "Could not load campaign presets",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoadingDefinitions(false);
    }
  };

  const handleGenerate = async () => {
    if (!currentWorkspace || !selectedDefinition) return;

    try {
      setGenerating(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      toast({
        title: "Generating campaign",
        description: `Creating ${selectedDefinition.title} with ${selectedDefinition.creatives.length} creatives...`,
      });

      // Fetch brand settings for generate-creative-ai calls
      const { data: brandSettings, error: brandError } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .maybeSingle();

      if (brandError) throw new Error(`Failed to load brand settings: ${brandError.message}`);
      if (!brandSettings) throw new Error('Brand settings not found for workspace');

      // generate-campaign loads photos from brand_assets (server-side by workspace_id).
      // brand_settings.brand_images is often empty; that does not mean the campaign has no images.
      console.log('[handleGenerate] brandSettings:', JSON.stringify(brandSettings, null, 2));

      // In dev mode, use relative URL so Vite proxy handles CORS.
      // In production, use the full Supabase URL.
      const baseUrl = import.meta.env.DEV ? '' : import.meta.env.VITE_SUPABASE_URL;
      const authHeaders = {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      };

      let response: Response;
      try {
        response = await fetch(
          `${baseUrl}/functions/v1/generate-campaign`,
          {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              workspaceId: currentWorkspace.id,
              type: 'preset',
              presetId: selectedPreset,
              offerDetails: offerDetails.trim() || undefined,
              industry: 'general',
              templatesVersion: 'v1',
            }),
          }
        );
      } catch (fetchError: unknown) {
        const msg = fetchError instanceof Error ? fetchError.message : 'Failed to connect to server';
        throw new Error(`Network error: ${msg}`);
      }

      if (!response.ok) {
        let errorData: { error?: string; message?: string } = { error: 'Unknown error' };
        try {
          const text = await response.text();
          errorData = JSON.parse(text);
        } catch {
          // Could not parse error response
        }
        throw new Error(errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      const creativeDirectionFromCampaign =
        typeof result.creative_direction === 'string'
          ? result.creative_direction.trim()
          : '';

      // Call generate-creative-ai for each creative in parallel
      const creatives = result.creatives ?? [];
      const creativeHtmlMap: Record<string, string> = {};

      if (creatives.length > 0) {
        const firstCreative = creatives[0] as {
          header_text: string | null;
          description_text: string | null;
          cta_text: string | null;
          layout_type?: string | null;
        };
        const firstLayoutType =
          typeof firstCreative.layout_type === 'string'
            ? firstCreative.layout_type.trim() || undefined
            : undefined;
        const firstPayload = {
          brandProfile: {
            name: brandSettings.business_name ?? brandSettings.brand_name,
            primary_color: brandSettings.primary_colour ?? undefined,
            secondary_color: brandSettings.secondary_colour ?? undefined,
            font_preference: brandSettings.font_family ?? undefined,
            brand_vibe: brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
            logo_url: brandSettings.logo_url ?? undefined,
            instagram_handle: brandSettings.instagram_handle ?? undefined,
          },
          campaignData: {
            campaign_name: result.campaign.title,
            campaign_type: result.campaign.campaign_type ?? undefined,
            headline: firstCreative.header_text ?? undefined,
            subheading: firstCreative.description_text ?? undefined,
            cta_text: firstCreative.cta_text ?? undefined,
          },
          postNumber: 1,
          totalPosts: creatives.length,
          layout_type: firstLayoutType,
          creative_direction: creativeDirectionFromCampaign || undefined,
        };
        console.log('[handleGenerate] first creative payload:', JSON.stringify(firstPayload, null, 2));

        toast({
          title: "Generating AI previews",
          description: `Creating ${creatives.length} creative previews...`,
        });

        const responses = await Promise.all(
          creatives.map(
            (
              creative: {
                id: string;
                header_text: string | null;
                description_text: string | null;
                cta_text: string | null;
                layout_type?: string | null;
              },
              index: number,
            ) => {
              const layoutTypeForAi =
                typeof creative.layout_type === 'string'
                  ? creative.layout_type.trim() || undefined
                  : undefined;
              return fetch(`${baseUrl}/functions/v1/generate-creative-ai`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                  brandProfile: {
                    name: brandSettings.business_name ?? brandSettings.brand_name,
                    primary_color: brandSettings.primary_colour ?? undefined,
                    secondary_color: brandSettings.secondary_colour ?? undefined,
                    font_preference: brandSettings.font_family ?? undefined,
                    brand_vibe: brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
                    tone: brandSettings.tone ?? undefined,
                    logo_url: brandSettings.logo_url ?? undefined,
                    instagram_handle: brandSettings.instagram_handle ?? undefined,
                  },
                  campaignData: {
                    campaign_name: result.campaign.title,
                    campaign_type: result.campaign.campaign_type ?? undefined,
                    headline: creative.header_text ?? undefined,
                    subheading: creative.description_text ?? undefined,
                    cta_text: creative.cta_text ?? undefined,
                  },
                  postNumber: index + 1,
                  totalPosts: creatives.length,
                  workspaceId: currentWorkspace.id,
                  layout_type: layoutTypeForAi,
                  creative_direction: creativeDirectionFromCampaign || undefined,
                }),
              });
            },
          ),
        );

        const results = await Promise.all(
          responses.map(async (r, i) => {
            if (!r.ok) {
              let bodyText = '';
              try {
                bodyText = await r.text();
              } catch (readErr: unknown) {
                console.error('[handleGenerate] generate-creative-ai: could not read error body', {
                  index: i,
                  creativeId: creatives[i]?.id,
                  readErr,
                });
              }
              console.error('[handleGenerate] generate-creative-ai fetch failed', {
                index: i,
                creativeId: creatives[i]?.id,
                status: r.status,
                statusText: r.statusText,
                bodyPreview: bodyText.slice(0, 1500),
              });
              return null;
            }
            return r.json();
          })
        );

        results.forEach((res, i) => {
          if (!res) {
            return;
          }
          const creativeId = creatives[i].id;
          if (res.success && typeof res.html === 'string') {
            creativeHtmlMap[creativeId] = res.html;
          } else {
            console.warn('[handleGenerate] generate-creative-ai: response missing success/html', {
              index: i,
              creativeId,
              hasSuccess: res.success,
              htmlType: typeof res.html,
              keys: res && typeof res === 'object' ? Object.keys(res as object) : [],
            });
          }
        });

        console.log('[handleGenerate] creativeHtmlMap size:', Object.keys(creativeHtmlMap).length, {
          creativeIds: Object.keys(creativeHtmlMap),
        });
        if (Object.keys(creativeHtmlMap).length === 0) {
          console.warn(
            '[handleGenerate] creativeHtmlMap is empty — ai_html will not be written for any creative (check fetch errors and response shape above).'
          );
          toast({
            title: "AI previews unavailable",
            description:
              "Campaign was created but AI HTML previews could not be generated. Open a creative and save to retry, or check the browser network tab for generate-creative-ai errors.",
            variant: "destructive",
          });
        }

        // Persist ai_html to database for each creative (scope by campaign — creatives have no workspace_id column)
        await Promise.all(
          Object.entries(creativeHtmlMap).map(async ([creativeId, html]) => {
            const { error: updateError } = await supabase
              .from('creatives')
              .update({ ai_html: html })
              .eq('id', creativeId)
              .eq('campaign_id', result.campaign.id);
            if (updateError) {
              console.error('[handleGenerate] Supabase ai_html update error', {
                creativeId,
                message: updateError.message,
                details: updateError,
              });
            }
          })
        );
      }

      toast({
        title: "Campaign generated!",
        description: `Created ${creatives.length} creatives`,
      });

      const firstCreativeId =
        Array.isArray(result.creatives) && result.creatives.length > 0
          ? (result.creatives[0] as { id?: string }).id
          : undefined;
      if (firstCreativeId) {
        navigate(
          `/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}/creatives/${firstCreativeId}`
        );
      } else {
        navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to generate campaign";
      toast({
        title: "Generation failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };


  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl font-heading font-bold">Home</h1>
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

        {/* Campaign Generator */}
        <Card>
          <CardHeader>
            <CardTitle>Create Campaign</CardTitle>
            <CardDescription>Generate a campaign with ready-to-use creatives</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Preset Selector */}
            <div className="space-y-3">
              <Label>Campaign Preset</Label>
              <Select
                value={selectedPreset}
                onValueChange={setSelectedPreset}
                disabled={loadingDefinitions || campaignDefinitions.length === 0}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={loadingDefinitions ? "Loading campaign presets..." : "Choose a preset campaign"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {campaignDefinitions.map((preset) => {
                    const windowLabel = formatActiveWindowLabel(preset.active_window);
                    return (
                      <SelectItem key={preset.id} value={preset.id}>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-pink-500 shrink-0" />
                            <span>{preset.title}</span>
                          </div>
                          {windowLabel && (
                            <span className="text-xs text-muted-foreground pl-6">
                              {windowLabel}
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Preset Preview */}
            {selectedDefinition ? (
              <Card className="bg-muted/50 border-primary/20">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Heart className="h-5 w-5 text-pink-500" />
                      <h3 className="font-semibold">{selectedDefinition.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {selectedDefinition.description}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-3">
                      <span className="font-medium">{selectedDefinition.creatives.length} creatives</span>
                      <span>•</span>
                      <span className="capitalize">{selectedDefinition.category}</span>
                    </div>
                    {formatActiveWindowLabel(selectedDefinition.active_window) && (
                      <p className="text-xs text-muted-foreground mt-2">
                        {formatActiveWindowLabel(selectedDefinition.active_window)}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : loadingDefinitions ? (
              <Card className="bg-muted/50 border-primary/20">
                <CardContent className="pt-6 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading campaign preset details...
                </CardContent>
              </Card>
            ) : null}

            {/* Optional Offer Details */}
            <div className="space-y-3">
              <Label htmlFor="offer-details">Offer Details (Optional)</Label>
              <Textarea
                id="offer-details"
                placeholder="E.g., 20% off all treatments, buy 2 get 1 free..."
                value={offerDetails}
                onChange={(e) => setOfferDetails(e.target.value)}
                rows={3}
                disabled={generating}
              />
              <p className="text-xs text-muted-foreground">
                Add any specific offer details to customize the campaign
              </p>
            </div>

            {/* Generate Button */}
            <div className="flex justify-end pt-4">
              <Button
                onClick={handleGenerate}
                disabled={generating || loadingDefinitions || !selectedDefinition}
                size="lg"
                className="gap-2"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Campaign
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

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

      </div>
    </AppLayout>
  );
}
