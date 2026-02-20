/**
 * Industry Configuration Registry
 * 
 * Maps industry IDs to default creative content for v2 campaigns.
 * When generating v2 creatives, these defaults are applied based on
 * the campaign's industry field.
 * 
 * V1 campaigns ignore these configs and use template defaults.
 */

import type { IndustryConfig } from '@/types/campaign';

/**
 * Registry of industry-specific configurations
 * 
 * Each config provides default content for creatives in that industry:
 * - textDefaults: Default text for heading_1, cta, body, etc.
 * - iconDefaults: Default icon identifiers for icon_main, etc.
 * - imageDefaults: Default image URLs/paths for image_main, etc.
 */
export const industryConfigs: Record<string, IndustryConfig> = {
  hair_salon: {
    id: 'hair_salon',
    name: 'Hair Salon / Stylist',
    iconDefaults: { 
      icon_main: 'scissors' 
    },
    imageDefaults: { 
      image_main: 'stock/hair_salon_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Hair that turns heads',
      heading_2: 'New look, new you',
      cta: 'Book your chair',
      body: 'Expert cuts, colors, and styling for every occasion.',
    },
    aiProfile: {
      toneOfVoice: "confident, stylish, transformative",
      keywords: ["transformation", "style", "confidence", "beauty", "look"],
      avoidWords: ["cheap", "basic", "quick"],
      imageSubjects: ["hair transformation", "salon result", "styled hair"],
      imageStyle: "professional salon photography, vibrant, before/after reveal"
    },
  },
  
  spa: {
    id: 'spa',
    name: 'Spa / Wellness',
    iconDefaults: { 
      icon_main: 'lotus' 
    },
    imageDefaults: { 
      image_main: 'stock/spa_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Relax, reset, renew',
      heading_2: 'Your sanctuary awaits',
      cta: 'Book your treatment',
      body: 'Escape the everyday with our rejuvenating treatments.',
    },
    aiProfile: {
      toneOfVoice: "calming, luxurious, restorative",
      keywords: ["relax", "renew", "tranquil", "escape", "wellness"],
      avoidWords: ["stress", "rush", "busy"],
      imageSubjects: ["spa treatment", "relaxation", "wellness moment"],
      imageStyle: "serene spa photography, soft lighting, peaceful atmosphere"
    },
  },
  
  nail_tech: {
    id: 'nail_tech',
    name: 'Nail Technician',
    iconDefaults: { 
      icon_main: 'nail_polish' 
    },
    imageDefaults: { 
      image_main: 'stock/nails_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Nails that glow all week',
      heading_2: 'Flawless finish, every time',
      cta: 'Book your slot',
      body: 'From classic manicures to custom nail art.',
    },
    aiProfile: {
      toneOfVoice: "creative, precise, detail-oriented",
      keywords: ["flawless", "artistry", "design", "detail", "precision"],
      avoidWords: ["messy", "rushed", "simple"],
      imageSubjects: ["nail art", "manicure result", "nail design close-up"],
      imageStyle: "macro photography, sharp focus, vibrant colors, hand model"
    },
  },
  
  fitness: {
    id: 'fitness',
    name: 'Fitness / Personal Training',
    iconDefaults: { 
      icon_main: 'dumbbell' 
    },
    imageDefaults: { 
      image_main: 'stock/fitness_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Your goals, our plan',
      heading_2: 'Stronger every session',
      cta: 'Start your journey',
      body: 'Personalized training programs for every fitness level.',
    },
  },
  
  massage: {
    id: 'massage',
    name: 'Massage Therapy',
    iconDefaults: { 
      icon_main: 'hands' 
    },
    imageDefaults: { 
      image_main: 'stock/massage_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Melt the stress away',
      heading_2: 'Feel the difference',
      cta: 'Book your session',
      body: 'Therapeutic massage tailored to your needs.',
    },
  },
  
  beauty: {
    id: 'beauty',
    name: 'Beauty / Makeup Artist',
    iconDefaults: { 
      icon_main: 'makeup_brush' 
    },
    imageDefaults: { 
      image_main: 'stock/beauty_01.jpg' 
    },
    textDefaults: {
      heading_1: 'Glow like never before',
      heading_2: 'Your best look yet',
      cta: 'Book your appointment',
      body: 'Professional makeup artistry for any occasion.',
    },
  },

  // Default/general industry fallback
  general: {
    id: 'general',
    name: 'General Business',
    textDefaults: {
      heading_1: 'Transform Your Business',
      heading_2: 'Professional Results',
      cta: 'Get Started',
      body: 'Quality service you can trust.',
    },
    aiProfile: {
      toneOfVoice: "professional, confident, approachable",
      keywords: ["quality", "professional", "trusted", "results", "service"],
      avoidWords: ["amateur", "cheap", "unproven"],
      imageSubjects: ["professional service", "quality result", "business transformation"],
      imageStyle: "professional photography, clean, modern aesthetic"
    },
  },
};

/**
 * Get all available industry IDs
 */
export function getIndustryIds(): string[] {
  return Object.keys(industryConfigs);
}

/**
 * Get all industry configs as an array
 */
export function getAllIndustries(): IndustryConfig[] {
  return Object.values(industryConfigs);
}

/**
 * Get industry config by ID with type safety
 * 
 * @param industryId - The industry ID to look up
 * @returns The IndustryConfig if found, undefined otherwise
 */
export function getIndustryConfig(industryId: string | null | undefined): IndustryConfig | undefined {
  if (!industryId) return undefined;
  return industryConfigs[industryId];
}

/**
 * Check if an industry ID is valid
 */
export function isValidIndustry(industryId: string | null | undefined): boolean {
  if (!industryId) return false;
  return industryId in industryConfigs;
}

/**
 * Get industry display name
 * 
 * @param industryId - The industry ID
 * @returns The display name, or the ID if not found
 */
export function getIndustryName(industryId: string | null | undefined): string {
  const config = getIndustryConfig(industryId);
  return config?.name || industryId || 'Unknown';
}


