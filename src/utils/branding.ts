/**
 * Brand Color Application Utilities
 * 
 * Helper functions for applying BrandSettings to templates, creatives, and campaigns.
 * Supports the v2 templates system with brand color role mapping.
 */

import type {
  BrandSettings,
  LayerDefinition,
  CreativeTemplate,
  CreativeInstance,
  Campaign,
} from '@/types/campaign';

/**
 * Apply brand colors to a single layer based on its brand color role
 * 
 * @param layer - The layer definition to apply brand colors to
 * @param brand - The brand settings containing color values
 * @returns A new layer with brand colors applied (or unchanged if not brand-colored)
 */
export function applyBrandToLayer(
  layer: LayerDefinition,
  brand: BrandSettings
): LayerDefinition {
  // If layer is not brand-colored, return as-is
  if (!layer.isBrandColour || !layer.brandColorRole || layer.brandColorRole === 'none') {
    return layer;
  }

  // Map brand color role to actual brand color
  let brandColor: string | undefined;
  
  switch (layer.brandColorRole) {
    case 'primary':
      brandColor = brand.primary;
      break;
    case 'secondary':
      brandColor = brand.secondary;
      break;
    case 'accent':
      brandColor = brand.accent;
      break;
    case 'neutral':
      brandColor = brand.neutral;
      break;
    default:
      // Unknown or 'none' - don't apply brand color
      return layer;
  }

  // If we don't have a brand color for this role, return unchanged
  if (!brandColor) {
    return layer;
  }

  // Return layer with brand color applied
  // We update defaultColor which is used as the resolved color at render time
  return {
    ...layer,
    defaultColor: brandColor,
  };
}

/**
 * Apply brand colors to all layers in a template
 * 
 * @param template - The creative template to apply brand colors to
 * @param brand - The brand settings containing color values
 * @returns A new template with brand colors applied to all relevant layers
 */
export function applyBrandToTemplate(
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeTemplate {
  // Only apply brand colors to v2 templates
  if (template.templateVersion !== 'v2') {
    return template;
  }

  return {
    ...template,
    layers: template.layers.map(layer => applyBrandToLayer(layer, brand)),
  };
}

/**
 * Apply brand colors to a creative instance
 * 
 * This function applies brand settings to a creative by finding its template
 * and applying brand colors to the template layers. The creative instance itself
 * remains unchanged - brand colors are applied at the template level.
 * 
 * @param creative - The creative instance
 * @param template - The template for this creative
 * @param brand - The brand settings to apply
 * @returns The creative instance (unchanged, as colors are applied to template)
 * 
 * Note: In the current architecture, colors are read from template layers at render time,
 * so we don't need to modify the creative instance itself. The brand-adjusted template
 * is what gets passed to the renderer.
 */
export function applyBrandToCreative(
  creative: CreativeInstance,
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeInstance {
  // For v2 templates, colors are applied at the template level
  // The creative instance just contains data bindings, not color values
  // So we return the creative unchanged and rely on applyBrandToTemplate
  // to provide the brand-adjusted template to the renderer
  
  // For v1 templates, colors might be stored differently
  // but we're not modifying v1 behavior in this implementation
  
  return creative;
}

/**
 * Get a brand-adjusted template for a creative
 * 
 * This is the helper function you'd typically use when rendering a creative.
 * It finds the template and applies brand colors to it.
 * 
 * @param creative - The creative instance
 * @param template - The template for this creative
 * @param brand - The brand settings to apply
 * @returns The template with brand colors applied
 */
export function getBrandedTemplateForCreative(
  creative: CreativeInstance,
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeTemplate {
  return applyBrandToTemplate(template, brand);
}

/**
 * Apply brand colors to all creatives in a campaign
 * 
 * This function takes a campaign and its templates, and returns a new campaign
 * with brand colors applied. Note that for v2 campaigns, this is primarily about
 * ensuring the templates are brand-adjusted - the creative instances themselves
 * don't need modification.
 * 
 * @param campaign - The campaign to apply brand colors to
 * @param templates - Array of all available templates (to find each creative's template)
 * @returns A new campaign with brand colors applied
 */
export function applyBrandToCampaign(
  campaign: Campaign,
  templates: CreativeTemplate[]
): Campaign {
  // Only apply brand colors to v2 campaigns
  if (campaign.templatesVersion !== 'v2') {
    return campaign;
  }

  // For v2 campaigns, we don't actually need to modify the campaign
  // because brand colors are applied at render time by finding the template
  // and calling applyBrandToTemplate on it.
  // 
  // However, we can return a campaign with metadata indicating brand has been applied
  // This function exists mainly as a conceptual API and for potential future use
  // where we might want to pre-compute or cache brand-adjusted templates

  return campaign;
}

/**
 * Get all templates for a campaign with brand colors applied
 * 
 * This helper function returns all templates used by a campaign with brand colors applied.
 * Useful for batch processing or pre-rendering all creatives in a campaign.
 * 
 * @param campaign - The campaign
 * @param templates - Array of all available templates
 * @returns Array of templates with brand colors applied
 */
export function getBrandedTemplatesForCampaign(
  campaign: Campaign,
  templates: CreativeTemplate[]
): Map<string, CreativeTemplate> {
  // Only process v2 campaigns
  if (campaign.templatesVersion !== 'v2') {
    // Return original templates unchanged for v1 campaigns
    const templateMap = new Map<string, CreativeTemplate>();
    templates.forEach(t => templateMap.set(t.id, t));
    return templateMap;
  }

  // Get unique template IDs used in this campaign
  const usedTemplateIds = new Set(
    campaign.creatives.map(c => c.templateId)
  );

  // Apply brand colors to each used template
  const brandedTemplates = new Map<string, CreativeTemplate>();
  
  templates.forEach(template => {
    if (usedTemplateIds.has(template.id)) {
      const brandedTemplate = applyBrandToTemplate(template, campaign.brandSettings);
      brandedTemplates.set(template.id, brandedTemplate);
    }
  });

  return brandedTemplates;
}

/**
 * Check if a layer uses brand colors
 * 
 * @param layer - The layer to check
 * @returns True if the layer uses brand colors
 */
export function layerUsesBrandColors(layer: LayerDefinition): boolean {
  return Boolean(
    layer.isBrandColour &&
    layer.brandColorRole &&
    layer.brandColorRole !== 'none'
  );
}

/**
 * Get the resolved color for a layer (considering brand colors)
 * 
 * @param layer - The layer to get the color for
 * @param brand - The brand settings (optional)
 * @returns The resolved color value
 */
export function getLayerColor(
  layer: LayerDefinition,
  brand?: BrandSettings
): string | undefined {
  // If no brand provided or layer doesn't use brand colors, return default
  if (!brand || !layerUsesBrandColors(layer)) {
    return layer.defaultColor;
  }

  // Apply brand color and return the result
  const brandedLayer = applyBrandToLayer(layer, brand);
  return brandedLayer.defaultColor;
}


