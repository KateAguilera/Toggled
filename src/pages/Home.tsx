import { useState, useEffect } from "react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, Heart } from "lucide-react";
import { CAMPAIGN_PRESETS, getAllPresets, getPresetById } from "@/config/campaignPresets";
import { getAllIndustries, getIndustryName } from "@/config/industryConfigs";

interface Campaign {
  id: string;
  title: string;
  description: string;
  prompt: string;
  created_at: string;
  first_creative_thumbnail?: string;
  templatesVersion?: 'v1' | 'v2'; // Template version flag for this campaign
}

interface CampaignSuggestion {
  title: string;
  description: string;
  suggestedPrompt: string;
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
  
  // Preset campaign state
  const [selectedPreset, setSelectedPreset] = useState<string>('valentines_glow');
  const [offerDetails, setOfferDetails] = useState<string>("");
  const [selectedIndustry, setSelectedIndustry] = useState<string>('general');
  const [templatesVersion, setTemplatesVersion] = useState<'v1' | 'v2'>('v1');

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


  const handleGenerate = async () => {
    if (!currentWorkspace) return;

    try {
      setGenerating(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const preset = getPresetById(selectedPreset);
      
      toast({
        title: "Generating campaign",
        description: `Creating ${preset?.title || 'your campaign'} with 3 creatives...`,
      });

      console.log('[handleGenerate] Calling generate-campaign edge function...');
      
      let response: Response;
      try {
        response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-campaign`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              workspaceId: currentWorkspace.id,
              type: 'preset',
              presetId: selectedPreset,
              offerDetails: offerDetails.trim() || undefined,
              industry: selectedIndustry,
              templatesVersion: templatesVersion,
            }),
          }
        );
      } catch (fetchError: any) {
        console.error('[handleGenerate] Fetch failed (network error):', fetchError);
        throw new Error(`Network error: ${fetchError.message || 'Failed to connect to server'}`);
      }

      console.log('[handleGenerate] Response status:', response.status);

      if (!response.ok) {
        let errorData: any = { error: 'Unknown error' };
        try {
          const text = await response.text();
          console.error('[handleGenerate] Error response body:', text);
          errorData = JSON.parse(text);
        } catch (parseError) {
          console.error('[handleGenerate] Could not parse error response');
        }
        throw new Error(errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('[handleGenerate] Campaign generation result:', result);
      console.log('[handleGenerate] Creatives with layout_types:', result.creatives?.map((c: any) => ({
        id: c.id,
        layout_type: c.layout_type,
        header: c.header_text
      })));

      toast({
        title: "Campaign generated!",
        description: `Created ${result.creatives?.length || 0} creatives`,
      });

      // Navigate to campaign detail page
      navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}`);
    } catch (error: any) {
      console.error('Error generating campaign:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response,
        cause: error.cause,
        fullError: JSON.stringify(error, null, 2)
      });
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate campaign",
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
            <CardDescription>Generate a Valentine's Day campaign with 3 ready-to-use creatives</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Preset Selector */}
            <div className="space-y-3">
              <Label>Campaign Preset</Label>
              <Select value={selectedPreset} onValueChange={setSelectedPreset}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a preset campaign" />
                </SelectTrigger>
                <SelectContent>
                  {getAllPresets().map((preset) => (
                    <SelectItem key={preset.id} value={preset.id}>
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-pink-500" />
                        <span>{preset.title}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Industry Selector */}
            <div className="space-y-3">
              <Label>Industry / Business Type</Label>
              <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select your industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General (No specific defaults)</SelectItem>
                  {getAllIndustries().map((industry) => (
                    <SelectItem key={industry.id} value={industry.id}>
                      {industry.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Industry-specific defaults will be applied to v2 templates
              </p>
            </div>

            {/* Templates Version Selector */}
            <div className="space-y-3">
              <Label>Template System</Label>
              <RadioGroup value={templatesVersion} onValueChange={(v) => setTemplatesVersion(v as 'v1' | 'v2')}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="v1" id="v1" />
                  <Label htmlFor="v1" className="font-normal cursor-pointer">
                    V1 Templates (Classic)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="v2" id="v2" />
                  <Label htmlFor="v2" className="font-normal cursor-pointer">
                    V2 Templates (Industry-aware, Brand colors)
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Preset Preview */}
            {selectedPreset && (() => {
              const preset = getPresetById(selectedPreset);
              return preset ? (
                <Card className="bg-muted/50 border-primary/20">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Heart className="h-5 w-5 text-pink-500" />
                        <h3 className="font-semibold">{preset.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {preset.description}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-3">
                        <span className="font-medium">{preset.creatives.length} creatives</span>
                        <span>•</span>
                        <span className="capitalize">{preset.category}</span>
                      </div>
                      {templatesVersion === 'v2' && selectedIndustry !== 'general' && (
                        <div className="pt-2 mt-2 border-t">
                          <p className="text-xs text-muted-foreground">
                            <strong>Industry:</strong> {getIndustryName(selectedIndustry)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            V2 templates will use industry-specific defaults
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : null;
            })()}

            {/* Optional Offer Details */}
            <div className="space-y-3">
              <Label htmlFor="offer-details">Offer Details (Optional)</Label>
              <Textarea
                id="offer-details"
                placeholder="E.g., 20% off all Valentine's treatments, buy 2 get 1 free..."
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
                disabled={generating}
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

