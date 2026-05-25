import { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PublicCampaignRenderer } from './PublicCampaignRenderer';
import type { PublicCampaignDefinition, PublicCampaignTemplate } from '@/types/publicCampaign';

interface CampaignModalProps {
  campaign: PublicCampaignDefinition;
  open: boolean;
  onClose: () => void;
  onUseTemplate: (templateId: string, industry: string) => void;
}

export function CampaignModal({ campaign, open, onClose, onUseTemplate }: CampaignModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndustry, setSelectedIndustry] = useState<string>(campaign.industries[0] ?? 'hair');

  const templates = campaign.templates;
  const currentTemplate = templates[currentIndex];

  // Get default image for the current template and selected industry
  const getDefaultImage = (template: PublicCampaignTemplate) => {
    const industryImages = campaign.assets?.[selectedIndustry]?.images ?? [];
    // For before/after templates, return the first image (used only if pair missing)
    if (template.fields.includes('image_1')) {
      return industryImages[0] || '';
    }
    return industryImages[0] || '';
  };

  // Get default field values with presets from campaign (mirrors CampaignCard)
  const getDefaultFields = (template: PublicCampaignTemplate) => {
    const industryOptions = (campaign.uiOptions as any)?.[selectedIndustry] ?? {};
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

  // For before/after templates, get both images for selected industry
  const getBeforeAfterImages = (template: PublicCampaignTemplate | undefined) => {
    if (!template || !template.fields.includes('image_1')) {
      return { image_1: undefined, image_2: undefined };
    }
    const industryImages = campaign.assets?.[selectedIndustry]?.images ?? [];
    return {
      image_1: industryImages[0] || '',
      image_2: industryImages[1] || industryImages[0] || '',
    };
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? templates.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % templates.length);
  };

  const defaultImage = currentTemplate ? getDefaultImage(currentTemplate) : '';
  const defaultFields = currentTemplate ? getDefaultFields(currentTemplate) : {};
  const { image_1, image_2 } = getBeforeAfterImages(currentTemplate);
  const defaultPrimary = campaign.uiOptions?.shared?.primary?.[0] ?? '#111111';

  // Use pair images when template expects image_1/image_2; otherwise single image
  const templateHasPair = currentTemplate?.fields.includes('image_1');
  const imageProp = templateHasPair ? undefined : defaultImage;

  const handleUseTemplate = () => {
    if (currentTemplate) {
      onUseTemplate(currentTemplate.id, selectedIndustry);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[90vw] w-full h-[90vh] p-0 gap-0 overflow-hidden">
        <div className="flex h-full">
          {/* Left side - Preview with carousel */}
          <div className="flex-1 bg-muted flex flex-col">
            {/* Close button */}
            <div className="absolute top-4 right-4 z-50">
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="rounded-full bg-card/80 backdrop-blur-sm hover:bg-card"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Preview area */}
            <div className="flex-1 flex items-center justify-center p-8 relative">
              {currentTemplate && (
                <div
                  className="relative overflow-hidden bg-card shadow-2xl rounded-lg flex"
                  style={{
                    // Stabilize aspect ratio to prevent layout oscillation
                    aspectRatio: currentTemplate.format === 'story' ? '9 / 16' : '4 / 5',
                    width: currentTemplate.format === 'story' ? '360px' : '420px',
                    maxWidth: '90vw',
                  }}
                >
                  <PublicCampaignRenderer
                    campaignId={campaign.id}
                    templateId={currentTemplate.id}
                    templateFile={currentTemplate.file}
                    primary={defaultPrimary}
                    fields={defaultFields}
                    image={imageProp}
                    image_1={image_1}
                    image_2={image_2}
                    className="w-full h-full flex-1 [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
                  />
                </div>
              )}

              {/* Navigation arrows */}
              {templates.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlePrev}
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card shadow-lg"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNext}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card shadow-lg"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </>
              )}
            </div>

            {/* Dots indicator */}
            {templates.length > 1 && (
              <div className="flex justify-center gap-2 pb-6">
                {templates.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === currentIndex
                        ? 'bg-accent w-6'
                        : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right side - Campaign info */}
          <div className="w-[400px] bg-card p-8 overflow-y-auto flex flex-col">
            <div className="flex-1">
              {/* Template info */}
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">
                {currentTemplate?.format === 'story' ? 'Instagram Story' : 'Instagram Post'} • {currentTemplate?.size}
              </div>

              <h2 className="text-2xl font-bold mb-4">{campaign.name}</h2>

              {campaign.description && (
                <p className="text-muted-foreground mb-6">{campaign.description}</p>
              )}

              {/* Use cases */}
              {campaign.useCases && campaign.useCases.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-foreground mb-2">Use Cases</h3>
                  <ul className="space-y-1">
                    {campaign.useCases.map((useCase, idx) => (
                      <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-accent mt-0.5">•</span>
                        <span>{useCase}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Best for */}
              {campaign.bestFor && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-foreground mb-2">Best For</h3>
                  <p className="text-sm text-muted-foreground">{campaign.bestFor}</p>
                </div>
              )}

              {/* Industry selector */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-foreground mb-2">Industry</h3>
                <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {campaign.industries.map((industry) => (
                      <SelectItem key={industry} value={industry}>
                        {industry.charAt(0).toUpperCase() + industry.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Template count */}
              <div className="text-xs text-muted-foreground mb-6">
                {templates.length} template{templates.length !== 1 ? 's' : ''} included
              </div>
            </div>

            {/* CTA button */}
            <Button
              onClick={handleUseTemplate}
              size="lg"
              className="w-full"
            >
              Use this template
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

