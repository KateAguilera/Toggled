import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Loader2 } from 'lucide-react';
import { PageShell } from "@/components/PageShell";
import { listPublicCampaignIds, loadPublicCampaignDefinition } from '@/campaigns/publicCampaigns';
import { CampaignCard } from '@/components/CampaignCard';
import { CampaignModal } from '@/components/CampaignModal';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import type { PublicCampaignDefinition, PublicCampaignTemplate } from '@/types/publicCampaign';

export default function PublicCampaigns() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();

  const campaignIds = useMemo(() => listPublicCampaignIds(), []);
  const [campaigns, setCampaigns] = useState<PublicCampaignDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCampaign, setSelectedCampaign] = useState<PublicCampaignDefinition | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Load all campaigns
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all(campaignIds.map((id) => loadPublicCampaignDefinition(id)))
      .then((defs) => {
        if (cancelled) return;
        setCampaigns(defs);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.message || 'Failed to load campaigns');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignIds]);

  const handleCardClick = (campaign: PublicCampaignDefinition) => {
    setSelectedCampaign(campaign);
    setModalOpen(true);
  };

  const getDefaultFields = (campaign: PublicCampaignDefinition, template: PublicCampaignTemplate, industry: string) => {
    const industryOptions = (campaign.uiOptions as any)?.[industry] ?? {};
    const fields: Record<string, string> = {};

    if (template.fields.includes('headline')) {
      const rawValue = industryOptions?.headline?.[template.id]?.[0] || 'NEW CLIENT\\nENERGY';
      fields.headline = rawValue.replace(/\\n/g, '\n');
    }
    if (template.fields.includes('subheading')) {
      const rawValue = industryOptions?.subheading?.[template.id]?.[0] || '20% off your first visit';
      fields.subheading = rawValue.replace(/\\n/g, '\n');
    }
    if (template.fields.includes('cta')) {
      const rawValue = campaign.uiOptions?.shared?.cta_caps?.[0] || 'BOOK NOW';
      fields.cta = rawValue.replace(/\\n/g, '\n');
    }
    if (template.fields.includes('text_1')) {
      const rawValue = industryOptions?.text_1?.[template.id]?.[0] || '';
      fields.text_1 = rawValue.replace(/\\n/g, '\n');
    }

    return fields;
  };

  const getDefaultImages = (
    campaign: PublicCampaignDefinition,
    template: PublicCampaignTemplate,
    industry: string,
  ) => {
    const industryImages = campaign.assets?.[industry]?.images ?? [];
    if (template.fields.includes('image_1')) {
      return {
        image: undefined,
        image_1: industryImages[0] || '',
        image_2: industryImages[1] || industryImages[0] || '',
      };
    }
    return {
      image: industryImages[0] || '',
      image_1: undefined,
      image_2: undefined,
    };
  };

  const handleUseTemplate = async (_templateId: string, industry: string) => {
    if (!selectedCampaign) return;
    const wsId = currentWorkspace?.id ?? workspaceId;
    if (!wsId) return;

    const resolvePublicAssetUrl = (rel?: string | null) => {
      if (!rel) return null;
      return rel.startsWith('/') ? rel : `/Campaigns/${selectedCampaign.id}/${rel}`;
    };

    setGenerating(true);
    try {
      const primary = selectedCampaign.uiOptions?.shared?.primary?.[0] ?? '#111111';

      // Create a real campaign row (V2) so we land in the V2 editor flow
      const { data: createdCampaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
          workspace_id: wsId,
          title: selectedCampaign.name,
          description: selectedCampaign.description ?? selectedCampaign.brief?.goal ?? '',
          prompt: `${selectedCampaign.id}:${industry}`,
          industry,
          campaign_type: 'public',
          preset_id: selectedCampaign.id,
          templates_version: 'v2',
        } as any)
        .select('*')
        .single();

      if (campaignError || !createdCampaign) {
        throw campaignError || new Error('Failed to create campaign');
      }

      // Build creatives payload using the same defaults as the modal (no AI)
      const creativesPayload = selectedCampaign.templates.map((template) => {
        const fields = getDefaultFields(selectedCampaign, template, industry);
        const { image, image_1, image_2 } = getDefaultImages(selectedCampaign, template, industry);
        const isBeforeAfter = template.fields.includes('image_1');
        const bg1 = resolvePublicAssetUrl(isBeforeAfter ? image_1 : image);
        const bg2 = resolvePublicAssetUrl(image_2);

        return {
          campaign_id: createdCampaign.id,
          layout_type: `public:${selectedCampaign.id}:${template.id}`,
          aspect_ratio: template.format === 'story' ? '9:16' : '4:5',
          background_image_url: bg1,
          background_source: 'public_campaign',
          background_variants: isBeforeAfter ? { image_1: bg1, image_2: bg2 } : null,
          header_text: fields.headline || '',
          description_text: fields.subheading || '',
          cta_text: fields.cta || '',
          content_text: fields.text_1 || '',
          cta_bg_color: primary,
          show_header: true,
          show_description: true,
          show_cta: true,
          show_logo: false,
          updated_at: new Date().toISOString(),
        };
      });

      const { data: createdCreatives, error: creativesError } = await supabase
        .from('creatives')
        .insert(creativesPayload as any)
        .select('*');

      if (creativesError || !createdCreatives || createdCreatives.length === 0) {
        throw creativesError || new Error('Failed to create creatives');
      }

      const firstCreativeId = createdCreatives[0].id;
      navigate(`/workspaces/${wsId}/campaigns/${createdCampaign.id}/creatives/${firstCreativeId}`);
    } catch (e: any) {
      console.error('[PublicCampaigns] Failed to generate:', e);
      setError(e?.message || 'Failed to generate content');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppLayout>
      <PageShell className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-heading font-bold">Campaign Library</h1>
          <p className="text-muted-foreground mt-2">
            Browse campaigns and customize templates for your brand.
          </p>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
          </div>
        )}

        {/* Campaign cards grid */}
        {!loading && !error && campaigns.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onClick={() => handleCardClick(campaign)}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && campaigns.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No campaigns available.</p>
          </div>
        )}

        {/* Campaign modal */}
        {selectedCampaign && (
          <CampaignModal
            campaign={selectedCampaign}
            open={modalOpen}
            onClose={() => {
              setModalOpen(false);
              setSelectedCampaign(null);
            }}
            onUseTemplate={handleUseTemplate}
          />
        )}

        {/* Generating overlay */}
        {generating && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-card rounded-lg p-6 shadow-xl flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="font-medium">Generating your creative...</span>
            </div>
          </div>
        )}
      </PageShell>
    </AppLayout>
  );
}
