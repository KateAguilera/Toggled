import { useState, useEffect } from 'react';
import { PublicCampaignRenderer } from './PublicCampaignRenderer';
import type { PublicCampaignDefinition, PublicCampaignTemplate } from '@/types/publicCampaign';

interface CampaignCardProps {
  campaign: PublicCampaignDefinition;
  onClick: () => void;
}

export function CampaignCard({ campaign, onClick }: CampaignCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const templates = campaign.templates;
  const currentTemplate = templates[currentIndex];

  // Auto-scroll through templates every 2.5 seconds
  useEffect(() => {
    if (templates.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % templates.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [templates.length]);

  // Get default image for the current template
  const getDefaultImage = (template: PublicCampaignTemplate) => {
    const firstIndustry = campaign.industries[0];
    const industryImages = campaign.assets?.[firstIndustry]?.images ?? [];
    
    // For before/after templates, return the first image
    if (template.fields.includes('image_1')) {
      return industryImages[0] || '';
    }
    return industryImages[0] || '';
  };

  // Get default field values with presets from campaign
  const getDefaultFields = (template: PublicCampaignTemplate) => {
    const firstIndustry = campaign.industries[0];
    const industryOptions = (campaign.uiOptions as any)?.[firstIndustry] ?? {};
    
    const fields: Record<string, string> = {};
    
    // Get first preset for each field and convert \\n to actual newlines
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

  const defaultImage = getDefaultImage(currentTemplate);
  const defaultFields = getDefaultFields(currentTemplate);
  const defaultPrimary = campaign.uiOptions?.shared?.primary?.[0] ?? '#111111';

  // For before/after templates, get both images
  const getBeforeAfterImages = () => {
    if (!currentTemplate || !currentTemplate.fields.includes('image_1')) {
      return { image_1: undefined, image_2: undefined };
    }
    const firstIndustry = campaign.industries[0];
    const industryImages = campaign.assets?.[firstIndustry]?.images ?? [];
    return {
      image_1: industryImages[0] || '',
      image_2: industryImages[1] || industryImages[0] || '',
    };
  };

  const { image_1, image_2 } = getBeforeAfterImages();

  return (
    <div
      onClick={onClick}
      className="group relative cursor-pointer rounded-lg overflow-hidden border border-border hover:border-primary hover:shadow-lg transition-all duration-200 bg-card h-[380px] flex flex-col"
    >
      {/* Preview area */}
      <div className="relative h-[280px] flex-none bg-muted overflow-hidden">
        {currentTemplate && (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            {/* Scale wrapper - contains the SVG and scales it down */}
            <div 
              className="relative overflow-hidden rounded bg-card shadow-sm"
              style={{
                width: currentTemplate.format === 'story' ? 'auto' : '85%',
                height: currentTemplate.format === 'story' ? '90%' : 'auto',
                aspectRatio: currentTemplate.format === 'story' ? '9/16' : '4/5',
              }}
            >
              <PublicCampaignRenderer
                campaignId={campaign.id}
                templateId={currentTemplate.id}
                templateFile={currentTemplate.file}
                primary={defaultPrimary}
                fields={defaultFields}
                image={image_1 ? undefined : defaultImage}
                image_1={image_1}
                image_2={image_2}
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full [&>svg]:object-cover"
              />
            </div>
          </div>
        )}

        {/* Carousel indicator - bottom left corner */}
        {templates.length > 1 && (
          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-2 py-1 rounded-full z-10">
            {currentIndex + 1} of {templates.length}
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200 pointer-events-none" />
      </div>

      {/* Campaign title */}
      <div className="flex-1 min-h-0 p-3 border-t border-border">
        <h3 className="font-semibold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
          {campaign.name}
        </h3>
        {campaign.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {campaign.description}
          </p>
        )}
      </div>
    </div>
  );
}

