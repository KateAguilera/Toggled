import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { validateUUID } from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return handleCorsPreFlight();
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

    // Extract authenticated user
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const {
      mode,
      brandId,
      workspaceId,
      // Manual mode params
      mainImageUrl,
      headline,
      body,
      ctaText,
      // AI mode params
      contentPrompt
    } = await req.json();

    if (!workspaceId) {
      throw new Error('workspaceId is required');
    }
    validateUUID(workspaceId, 'workspaceId');
    if (brandId) validateUUID(brandId, 'brandId');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabaseClient
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

    console.log(`=== Generate Brand Post (${mode} mode) ===`);
    console.log('Brand ID:', brandId);

    // Fetch brand data
    const { data: brand } = await supabaseClient
      .from("brands")
      .select("brand_name, logo_url")
      .eq("id", brandId)
      .single();

    // Fetch brand assets using workspaceId
    const { data: brandAssets } = await supabaseClient
      .from("brand_assets")
      .select("colours, fonts, logo_url, images")
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    // Fetch brand voice using workspaceId
    const { data: brandVoice } = await supabaseClient
      .from("brand_voice")
      .select("tone, bio, audience, keywords")
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    const logoUrl = brandAssets?.logo_url || brand?.logo_url;
    const brandColors = brandAssets?.colours || [];
    const brandFonts = brandAssets?.fonts || [];

    console.log('Brand data loaded:', {
      hasLogo: !!logoUrl,
      colorsCount: brandColors.length,
      fontsCount: brandFonts.length
    });

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    let finalHeadline = headline;
    let finalBody = body;
    let finalCta = ctaText;
    let finalImageUrl = mainImageUrl;

    // === AI MODE: Generate everything ===
    if (mode === 'ai') {
      console.log('AI Mode: Generating content and image');

      // Generate text content
      const textPrompt = `You are a marketing copywriter. Generate compelling marketing copy for this brand:

Brand: ${brand?.brand_name}
Brand Bio: ${brandVoice?.bio || 'modern, professional brand'}
Tone: ${brandVoice?.tone || 'professional and friendly'}
Target Audience: ${brandVoice?.audience || 'general audience'}
Keywords: ${brandVoice?.keywords?.join(', ') || 'professional, quality'}

Content Request: ${contentPrompt}

Generate:
- Headline: Short, punchy (max 10 words)
- Body: Compelling description (2-3 sentences, max 30 words)
- CTA: Action-oriented button text (2-4 words)`;

      const textResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: textPrompt }],
          tools: [{
            type: "function",
            function: {
              name: "generate_marketing_copy",
              description: "Generate marketing copy",
              parameters: {
                type: "object",
                properties: {
                  headline: { type: "string" },
                  body: { type: "string" },
                  cta: { type: "string" }
                },
                required: ["headline", "body", "cta"],
                additionalProperties: false
              }
            }
          }],
          tool_choice: { type: "function", function: { name: "generate_marketing_copy" } }
        }),
      });

      if (!textResponse.ok) {
        throw new Error(`Text generation failed: ${textResponse.status}`);
      }

      const textData = await textResponse.json();
      const toolCall = textData.choices?.[0]?.message?.tool_calls?.[0];
      const generatedText = toolCall?.function?.arguments ? JSON.parse(toolCall.function.arguments) : {};

      finalHeadline = generatedText.headline || 'Your Headline';
      finalBody = generatedText.body || '';
      finalCta = generatedText.cta || 'Learn More';

      console.log('Generated text:', { finalHeadline, finalBody, finalCta });

      // Generate hero image
      const imagePrompt = `Create a professional marketing hero image for ${brand?.brand_name}.
Brand: ${brand?.brand_name}
Tone: ${brandVoice?.tone || 'professional'}
Colors: ${brandColors.slice(0, 3).join(', ') || 'vibrant and modern'}
Style: Clean, modern, high-quality photography
Content: ${contentPrompt}

Create an image that matches this brand's identity and the requested content.`;

      console.log('Generating hero image...');

      const imageResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: imagePrompt }],
          modalities: ["image", "text"]
        }),
      });

      if (!imageResponse.ok) {
        throw new Error(`Image generation failed: ${imageResponse.status}`);
      }

      const imageData = await imageResponse.json();
      const generatedImageBase64 = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (generatedImageBase64) {
        // Upload generated image
        const base64String = generatedImageBase64.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
        
        const imagePath = `${user.id}/${Date.now()}-ai-hero.png`;
        
        const { error: uploadError } = await supabaseClient.storage
          .from('brand-assets')
          .upload(imagePath, buffer, {
            contentType: 'image/png',
            upsert: false
          });

        if (uploadError) {
          console.error("Upload error:", uploadError);
        } else {
          const { data: { publicUrl } } = supabaseClient.storage
            .from('brand-assets')
            .getPublicUrl(imagePath);
          
          finalImageUrl = publicUrl;
          console.log('Hero image uploaded:', publicUrl);
        }
      }
    }

    // === GENERATE FINAL BRANDED IMAGE ===
    console.log('Generating final branded post image...');

    const brandedImagePrompt = `Create a professional 1080x1080 social media post image with this exact content:

Headline: "${finalHeadline}"
Body Text: "${finalBody}"
CTA Button: "${finalCta}"

Brand: ${brand?.brand_name}
Style: Modern, professional, eye-catching
Colors: ${brandColors.slice(0, 3).join(', ') || 'vibrant and modern'}
Tone: ${brandVoice?.tone || 'professional'}

${finalImageUrl ? `Background: Use this hero image as the background: ${finalImageUrl}` : 'Background: Clean, gradient background with brand colors'}

Layout requirements:
- Place the headline prominently in the lower third
- Add body text below the headline
- Include a CTA button at the bottom with the text "${finalCta}"
${logoUrl ? `- Include the brand logo in the top-left corner` : ''}
- Ensure excellent text contrast and readability
- Professional typography with proper spacing
- Modern, clean design that matches brand identity`;

    const finalImageResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: brandedImagePrompt }],
        modalities: ["image", "text"]
      }),
    });

    if (!finalImageResponse.ok) {
      throw new Error(`Final image generation failed: ${finalImageResponse.status}`);
    }

    const finalImageData = await finalImageResponse.json();
    const finalImageBase64 = finalImageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    let finalComposedUrl = finalImageUrl; // Fallback to hero image

    if (finalImageBase64) {
      // Upload final branded image
      const base64String = finalImageBase64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
      
      const finalImagePath = `${user.id}/${Date.now()}-final-post.png`;
      
      const { error: finalUploadError } = await supabaseClient.storage
        .from('brand-assets')
        .upload(finalImagePath, buffer, {
          contentType: 'image/png',
          upsert: false
        });

      if (finalUploadError) {
        console.error("Final upload error:", finalUploadError);
      } else {
        const { data: { publicUrl } } = supabaseClient.storage
          .from('brand-assets')
          .getPublicUrl(finalImagePath);
        
        finalComposedUrl = publicUrl;
        console.log('Final branded image uploaded:', publicUrl);
      }
    }

    // Save to generated_content
    const { data: contentRecord, error: insertError } = await supabaseClient
      .from("generated_content")
      .insert({
        user_id: user.id,
        brand_id: brandId,
        workspace_id: workspaceId,
        headline: finalHeadline || null,
        subheadline: finalBody || null,
        caption: `${finalHeadline}\n\n${finalBody}`,
        cta: finalCta || "Learn More",
        hashtags: brandVoice?.keywords?.map((k: string) => `#${k}`).join(" ") || "",
        image_prompt: mode === 'ai' ? contentPrompt : 'Manual image upload',
        generated_image_url: finalComposedUrl,
        template_id: null,
        render_data: {
          mode,
          brandColors,
          brandFonts,
          logoUrl,
          heroImageUrl: finalImageUrl
        },
      })
      .select()
      .single();

    if (insertError) {
      throw new Error(`Failed to save content: ${insertError.message}`);
    }

    console.log('Content saved with ID:', contentRecord.id);

    return new Response(
      JSON.stringify({ 
        success: true,
        contentId: contentRecord.id,
        finalImageUrl: finalComposedUrl,
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );

  } catch (error) {
    console.error("Error generating brand post:", error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Not authenticated',
      'workspaceId is required',
      'Workspace not found or access denied',
      'OPENAI_API_KEY is not configured',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500
      }
    );
  }
});
