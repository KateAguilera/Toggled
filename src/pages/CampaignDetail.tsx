import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import DOMPurify from "dompurify";
import { ArrowLeft, Download, Loader2, Heart, Edit, Calendar } from "lucide-react";
import { format } from "date-fns";
import { getTemplateById } from "@/config/creativeTemplates";
import { getSVGTemplate } from "@/config/svgTemplates";
import type { Database } from "@/integrations/supabase/types";
import ScheduleCampaignDialog from "@/components/ScheduleCampaignDialog";

type Campaign = Database['public']['Tables']['campaigns']['Row'];
type Creative = Database['public']['Tables']['creatives']['Row'];
type BrandSettings = Database['public']['Tables']['brand_settings']['Row'];

export default function CampaignDetail() {
  const { workspaceId, campaignId } = useParams<{ workspaceId: string; campaignId: string }>();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [brandSettings, setBrandSettings] = useState<BrandSettings | null>(null);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  
  // V2 Workspace state
  const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(null);

  useEffect(() => {
    const wsId = currentWorkspace?.id ?? workspaceId;
    if (campaignId && wsId) {
      loadCampaignData();
    }
  }, [campaignId, currentWorkspace?.id, workspaceId]);

  const loadCampaignData = async () => {
    const wsId = currentWorkspace?.id ?? workspaceId;
    if (!campaignId || !wsId) return;

    try {
      setLoading(true);

      // Fetch campaign
      const { data: campaignData, error: campaignError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .eq('workspace_id', wsId)
        .single();

      if (campaignError) throw campaignError;
      setCampaign(campaignData);

      // Fetch creatives
      const { data: creativesData, error: creativesError } = await supabase
        .from('creatives')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: true });

      if (creativesError) throw creativesError;
      setCreatives(creativesData || []);
      
      // Set initial selected creative for v2 workspace
      if (creativesData && creativesData.length > 0 && !selectedCreativeId) {
        setSelectedCreativeId(creativesData[0].id);
      }
      
      // Fetch brand settings for logo
      const { data: brandData, error: brandError } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', wsId)
        .maybeSingle();

      if (brandError) {
        // Brand settings load error is non-critical
      }
      setBrandSettings(brandData);

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load campaign data";
      toast({
        title: "Error loading campaign",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };



  const handleBackToHome = () => {
    navigate(`/workspaces/${workspaceId}/home`);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!campaign) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto p-8">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">Campaign not found</p>
              <Button onClick={handleBackToHome}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // Check if this is a v2 campaign
  const isV2Campaign = campaign.templates_version === 'v2';
  const selectedCreative = creatives.find(c => c.id === selectedCreativeId);

  // V2 WORKSPACE LAYOUT - Simplified: Left sidebar + Full Creative Editor
  if (isV2Campaign) {
    // If a creative is selected, show it in full editor mode
    if (selectedCreativeId) {
      return navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${selectedCreativeId}`);
    }

    return (
      <AppLayout>
        <div className="max-w-7xl mx-auto p-8 space-y-8">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToHome}
                className="mb-2"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
              
              <div className="flex items-center gap-3">
                {campaign.preset_id === 'valentines-glow' && (
                  <Heart className="h-8 w-8 text-pink-500" />
                )}
                <h1 className="text-4xl font-bold">{campaign.title}</h1>
                <Badge variant="secondary">V2</Badge>
              </div>
              
              {campaign.description && (
                <p className="text-lg text-muted-foreground max-w-2xl">
                  {campaign.description}
                </p>
              )}
            </div>

            {/* Schedule Campaign Button */}
            {creatives.length > 0 && (
              <Button onClick={() => setShowScheduleDialog(true)} className="gap-2">
                <Calendar className="h-4 w-4" />
                Schedule Campaign
              </Button>
            )}
          </div>

          {/* Creatives Grid - Click to edit */}
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold">
              Creatives ({creatives.length})
            </h2>
            <p className="text-muted-foreground">Click any creative to edit it</p>
            
            {creatives.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    No creatives found for this campaign
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {creatives.map((creative, index) => (
                  <Card key={creative.id} className="overflow-hidden hover:shadow-lg transition-shadow group cursor-pointer">
                    <div className="relative" onClick={() => navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${creative.id}`)}>
                      {/* Creative Preview - show AI HTML in iframe when available, otherwise template renderer */}
                      <div style={{ width: '378px', height: '472px', overflow: 'hidden', position: 'relative' }}>
                        {creative.ai_html ? (
                          <div style={{
                            transform: 'scale(0.35)',
                            transformOrigin: 'top left',
                            width: '1080px',
                            height: '1350px',
                            position: 'absolute',
                            top: 0,
                            left: 0,
                          }}>
                            <iframe
                              srcDoc={DOMPurify.sanitize(creative.ai_html)}
                              title={`Creative ${index + 1}`}
                              sandbox="allow-same-origin"
                              style={{ width: '1080px', height: '1350px', border: 'none' }}
                            />
                          </div>
                        ) : (
                          <div style={{ 
                            transform: 'scale(0.35)', 
                            transformOrigin: 'top left',
                            width: '1080px', 
                            height: '1350px',
                            position: 'absolute',
                            top: 0,
                            left: 0,
                          }}>
                            <UnifiedCreativeRenderer
                              creative={creative}
                              brandLogoUrl={brandSettings?.logo_url}
                              campaign={campaign}
                              brandSettings={brandSettings}
                            />
                          </div>
                        )}
                      </div>
                      
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button
                          size="lg"
                          className="gap-2"
                        >
                          <Edit className="h-4 w-4" />
                          Edit Creative
                        </Button>
                      </div>
                    </div>
                    
                    {/* Footer Info */}
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Creative {index + 1}</p>
                        <Badge variant="outline" className="text-xs">
                          {creative.layout_type.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Schedule Campaign Dialog */}
          <ScheduleCampaignDialog
            open={showScheduleDialog}
            onClose={() => setShowScheduleDialog(false)}
            campaignId={campaign.id}
            campaignTitle={campaign.title}
            creativesCount={creatives.length}
          />
        </div>
      </AppLayout>
    );
  }

  // V1 TRADITIONAL LAYOUT
  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToHome}
              className="mb-2"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
            
            <div className="flex items-center gap-3">
              {campaign.preset_id === 'valentines-glow' && (
                <Heart className="h-8 w-8 text-pink-500" />
              )}
              <h1 className="text-4xl font-bold">{campaign.title}</h1>
            </div>
            
            {campaign.description && (
              <p className="text-lg text-muted-foreground max-w-2xl">
                {campaign.description}
              </p>
            )}
            
            <div className="flex items-center gap-3 pt-2">
              <Badge variant="secondary" className="capitalize">
                {campaign.campaign_type}
              </Badge>
              {campaign.preset_id && (
                <Badge variant="outline">
                  Preset: {campaign.preset_id}
                </Badge>
              )}
              <span className="text-sm text-muted-foreground">
                Created {format(new Date(campaign.created_at), 'MMM d, yyyy')}
              </span>
            </div>
          </div>

          {/* Schedule Campaign Button */}
          {creatives.length > 0 && (
            <Button onClick={() => setShowScheduleDialog(true)} className="gap-2">
              <Calendar className="h-4 w-4" />
              Schedule Campaign
            </Button>
          )}
        </div>

        {/* Creatives Grid */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">
            Creatives ({creatives.length})
          </h2>
          
          {creatives.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No creatives found for this campaign
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {creatives.map((creative, index) => (
                <Card key={creative.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                  <div className="relative">
                    {/* Creative Preview - show AI HTML in iframe when available, otherwise template renderer */}
                    <div style={{ width: '378px', height: '472px', overflow: 'hidden', position: 'relative' }}>
                      {creative.ai_html ? (
                        <div style={{
                          transform: 'scale(0.35)',
                          transformOrigin: 'top left',
                          width: '1080px',
                          height: '1350px',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                        }}>
                          <iframe
                            srcDoc={DOMPurify.sanitize(creative.ai_html)}
                            title={`Creative ${index + 1}`}
                            sandbox="allow-same-origin"
                            style={{ width: '1080px', height: '1350px', border: 'none' }}
                          />
                        </div>
                      ) : (
                        <div style={{ 
                          transform: 'scale(0.35)', 
                          transformOrigin: 'top left',
                          width: '1080px', 
                          height: '1350px',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                        }}>
                          <UnifiedCreativeRenderer
                            creative={creative}
                            brandLogoUrl={brandSettings?.logo_url}
                            campaign={campaign}
                            brandSettings={brandSettings}
                          />
                        </div>
                      )}
                    </div>
                    
                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button
                        size="lg"
                        onClick={() => navigate(`/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${creative.id}`)}
                        className="gap-2"
                      >
                        <Edit className="h-4 w-4" />
                        Edit Creative
                      </Button>
                    </div>
                  </div>
                  
                  {/* Footer Info */}
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {creative.layout_type.split('_')[1] || 'creative'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {creative.aspect_ratio}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Schedule Campaign Dialog */}
        {campaign && (
          <ScheduleCampaignDialog
            open={showScheduleDialog}
            onClose={() => setShowScheduleDialog(false)}
            campaignId={campaign.id}
            campaignTitle={campaign.title}
            creativesCount={creatives.length}
          />
        )}
      </div>
    </AppLayout>
  );
}
