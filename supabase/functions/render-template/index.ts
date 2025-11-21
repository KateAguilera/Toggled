import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const { layout, logoUrl, mainImageUrl, secondaryImageUrl, tertiaryImageUrl, headline, body, ctaText, userId, brandId } = await req.json();

    console.log("Rendering template for brand:", brandId);

    // Fetch brand DNA
    const { data: brand, error: brandError } = await supabaseClient
      .from("brands")
      .select("brand_name, brand_story, tone_of_voice, colours")
      .eq("id", brandId)
      .single();

    if (brandError) {
      console.error("Error fetching brand:", brandError);
      throw new Error("Failed to fetch brand data");
    }

    // Fetch brand assets
    const { data: brandAssets, error: assetsError } = await supabaseClient
      .from("brand_assets")
      .select("colours, fonts")
      .eq("workspace_id", brandId)
      .single();

    // Fetch brand voice
    const { data: brandVoice, error: voiceError } = await supabaseClient
      .from("brand_voice")
      .select("tone, bio, audience, keywords")
      .eq("workspace_id", brandId)
      .single();

    console.log("Brand data fetched:", { brand, brandAssets, brandVoice });

    // Combine brand colors from multiple sources
    const brandColors = [
      ...(brandAssets?.colours || []),
      ...(brand?.colours ? [brand.colours] : [])
    ].filter(Boolean);

    // Generate images for empty slots using Lovable AI
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const generatedImages: Record<string, string> = {};

    // Generate main image if not provided
    if (!mainImageUrl && layout.mainImage) {
      const mainImagePrompt = `Create a professional ${layout.mainImage.width}x${layout.mainImage.height} marketing image for ${brand.brand_name}. 
Brand story: ${brand.brand_story || 'modern, professional brand'}
Tone: ${brandVoice?.tone || brand.tone_of_voice || 'professional and friendly'}
Target audience: ${brandVoice?.audience || 'general audience'}
Colors: ${brandColors.join(', ') || 'vibrant and modern'}
Style: Clean, modern, high-quality photography or illustration
Content: ${headline || body || 'Feature the brand in an appealing way'}`;

      console.log("Generating main image with prompt:", mainImagePrompt);

      const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [
            {
              role: "user",
              content: mainImagePrompt
            }
          ],
          modalities: ["image", "text"]
        }),
      });

      if (!imageResponse.ok) {
        const errorText = await imageResponse.text();
        console.error("Image generation failed:", imageResponse.status, errorText);
        throw new Error(`Image generation failed: ${errorText}`);
      }

      const imageData = await imageResponse.json();
      const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (generatedImageUrl) {
        generatedImages.mainImage = generatedImageUrl;
        console.log("Main image generated successfully");
      }
    }

    // Generate secondary image if not provided and slot exists
    if (!secondaryImageUrl && layout.secondaryImage) {
      const secondaryPrompt = `Create a complementary ${layout.secondaryImage.width}x${layout.secondaryImage.height} accent image for ${brand.brand_name}.
Style: Modern, abstract, or lifestyle photography
Colors: ${brandColors.join(', ') || 'brand colors'}
Mood: ${brandVoice?.tone || 'professional'}
Purpose: Supporting visual element`;

      const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{ role: "user", content: secondaryPrompt }],
          modalities: ["image", "text"]
        }),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (generatedImageUrl) {
          generatedImages.secondaryImage = generatedImageUrl;
          console.log("Secondary image generated successfully");
        }
      }
    }

    // Generate tertiary image if not provided and slot exists
    if (!tertiaryImageUrl && layout.tertiaryImage) {
      const tertiaryPrompt = `Create a small ${layout.tertiaryImage.width}x${layout.tertiaryImage.height} decorative image for ${brand.brand_name}.
Style: Abstract pattern, texture, or simple graphic
Colors: ${brandColors.join(', ') || 'brand colors'}
Purpose: Background accent or decorative element`;

      const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{ role: "user", content: tertiaryPrompt }],
          modalities: ["image", "text"]
        }),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (generatedImageUrl) {
          generatedImages.tertiaryImage = generatedImageUrl;
          console.log("Tertiary image generated successfully");
        }
      }
    }

    const renderData = {
      layout,
      assets: {
        logoUrl,
        mainImageUrl: mainImageUrl || generatedImages.mainImage,
        secondaryImageUrl: secondaryImageUrl || generatedImages.secondaryImage,
        tertiaryImageUrl: tertiaryImageUrl || generatedImages.tertiaryImage,
      },
      content: {
        headline,
        body,
        ctaText,
      },
      brandData: {
        name: brand.brand_name,
        colors: brandColors,
        tone: brandVoice?.tone || brand.tone_of_voice,
      },
      generatedImages,
    };

    return new Response(
      JSON.stringify({ 
        success: true,
        renderData,
        message: "Images generated successfully"
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );

  } catch (error) {
    console.error("Error rendering template:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});
