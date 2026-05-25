/**
 * Template Preview Page (Internal Testing)
 *
 * Displays all creative layouts from creativeTemplates.ts in a responsive grid.
 * Each layout is rendered with UnifiedCreativeRenderer using the user's brand
 * settings and placeholder content. Access via /template-preview (not in nav).
 */

import { useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { UnifiedCreativeRenderer } from "@/components/UnifiedCreativeRenderer";
import { getAllTemplates } from "@/config/creativeTemplates";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import type { Database } from "@/integrations/supabase/types";

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1604654894610-df63bc536371";

type BrandSettings = Database["public"]["Tables"]["brand_settings"]["Row"];

function buildTestCreative(
  templateId: string,
  brandSettings: BrandSettings | null
) {
  return {
    id: "preview",
    layout_type: templateId,
    background_image_url: PLACEHOLDER_IMAGE,
    image_a_url: PLACEHOLDER_IMAGE,
    image_b_url: PLACEHOLDER_IMAGE,
    header_text: "Your headline here",
    description_text: "Your subheading text",
    cta_text: "Book Now",
    content_text: null as string | null,
    show_header: true,
    show_description: true,
    show_cta: true,
    show_logo: true,
    brand_logo_url: brandSettings?.logo_url ?? null,
    header_color: brandSettings?.secondary_colour ?? "#FFFFFF",
    description_color: brandSettings?.secondary_colour ?? "rgba(255,255,255,0.85)",
    cta_text_color: "#FFFFFF",
    cta_bg_color: brandSettings?.primary_colour ?? "#003399",
    header_font_size: 48,
    description_font_size: 24,
    cta_font_size: 18,
    font_family: brandSettings?.font_family ?? "Inter",
  };
}

export default function TemplatePreviewPage() {
  const { brandSettings } = useWorkspace();
  const templates = useMemo(() => getAllTemplates(), []);

  return (
    <AppLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-heading font-extrabold text-foreground mb-2 tracking-tight">
            Template Preview
          </h1>
          <p className="text-muted-foreground">
            All layouts from creativeTemplates.ts — internal testing only
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {templates.map((template) => {
            const creative = buildTestCreative(template.id, brandSettings);
            return (
              <div
                key={template.id}
                className="flex flex-col items-center gap-2"
              >
                <div className="w-full max-w-[160px] aspect-[1080/1350] overflow-hidden bg-muted/30 rounded-lg relative">
                  <div
                    className="absolute top-0 left-0 origin-top-left"
                    style={{
                      width: 1080,
                      height: 1350,
                      transform: "scale(0.148)",
                    }}
                  >
                    <UnifiedCreativeRenderer
                      creative={creative}
                      brandLogoUrl={brandSettings?.logo_url ?? null}
                      editable={false}
                      className="w-[1080px] h-[1350px]"
                    />
                  </div>
                </div>
                <p className="text-xs font-medium text-foreground text-center">
                  {template.name}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
