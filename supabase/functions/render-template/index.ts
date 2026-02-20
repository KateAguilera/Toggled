import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { createCanvas, loadImage } from "https://deno.land/x/canvas@v1.4.1/mod.ts";
import { validateExternalUrl, validateUUID } from "../_shared/auth-utils.ts";

import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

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

    let { layout, logoUrl, mainImageUrl, secondaryImageUrl, tertiaryImageUrl, headline, body, ctaText, brandId, workspaceId, useAI, contentPrompt } = await req.json();

    if (!workspaceId) {
      throw new Error('workspaceId is required');
    }
    validateUUID(workspaceId, 'workspaceId');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabaseClient
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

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

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    // === AI MODE: Generate everything automatically ===
    if (useAI && contentPrompt) {
      console.log("AI Mode: Generating all content automatically");

      // Generate text content first
      const textPrompt = `You are a marketing copywriter. Generate compelling marketing copy based on this:

Brand: ${brand.brand_name}
Brand Story: ${brand.brand_story || 'modern, professional brand'}
Tone: ${brandVoice?.tone || brand.tone_of_voice || 'professional and friendly'}
Target Audience: ${brandVoice?.audience || 'general audience'}
Keywords: ${brandVoice?.keywords?.join(', ') || 'professional, quality'}

Content Request: ${contentPrompt}

Template Layout:
- ${layout.headline ? 'Headline: Short, punchy (max 8 words)' : ''}
- ${layout.body ? 'Body: Compelling description (2-3 sentences)' : ''}
- ${layout.cta ? 'CTA: Action-oriented button text (2-4 words)' : ''}

Generate content that matches the brand voice and achieves the content goal.`;

      console.log("Generating text content with AI...");

      const textResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "user", content: textPrompt }
          ],
          tools: [{
            type: "function",
            function: {
              name: "generate_marketing_copy",
              description: "Generate marketing copy for the template",
              parameters: {
                type: "object",
                properties: {
                  headline: { type: "string", description: "Short punchy headline" },
                  body: { type: "string", description: "Compelling body text" },
                  cta: { type: "string", description: "Call to action text" }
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
        const errorText = await textResponse.text();
        console.error('Text generation error:', textResponse.status, errorText);
        throw new Error('Text generation failed. Please try again.');
      }

      const textData = await textResponse.json();
      const toolCall = textData.choices?.[0]?.message?.tool_calls?.[0];
      const generatedText = toolCall?.function?.arguments ? JSON.parse(toolCall.function.arguments) : {};

      console.log("Generated text:", generatedText);

      // Override text with AI-generated content
      headline = generatedText.headline || headline;
      body = generatedText.body || body;
      ctaText = generatedText.cta || ctaText;

      // Apply brand colors to template background if gradient
      if (layout.backgroundStyle === "gradient" && brandColors.length >= 2) {
        layout.gradientColors = [brandColors[0], brandColors[1]];
      } else if (layout.backgroundStyle === "solid" && brandColors.length >= 1) {
        layout.backgroundColor = brandColors[0];
      }

      // Generate images for empty slots
      mainImageUrl = mainImageUrl || null;
      secondaryImageUrl = secondaryImageUrl || null;
      tertiaryImageUrl = tertiaryImageUrl || null;
    }

    const generatedImages: Record<string, string> = {};

    // Helper function to upload base64 image to storage
    const uploadBase64Image = async (base64Data: string, fileName: string): Promise<string | null> => {
      try {
        // Remove data URL prefix if present
        const base64String = base64Data.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
        
        const filePath = `${user.id}/${Date.now()}-${fileName}.png`;
        
        const { error: uploadError } = await supabaseClient.storage
          .from('brand-assets')
          .upload(filePath, buffer, {
            contentType: 'image/png',
            upsert: false
          });

        if (uploadError) {
          console.error("Upload error:", uploadError);
          return null;
        }

        const { data: { publicUrl } } = supabaseClient.storage
          .from('brand-assets')
          .getPublicUrl(filePath);

        return publicUrl;
      } catch (error) {
        console.error("Error uploading image:", error);
        return null;
      }
    };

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

      const imageResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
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
        console.error('Image generation error:', imageResponse.status, errorText);
        throw new Error('Image generation failed. Please try again.');
      }

      const imageData = await imageResponse.json();
      const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (generatedImageUrl) {
        console.log("Main image generated, uploading to storage...");
        const publicUrl = await uploadBase64Image(generatedImageUrl, 'main-image');
        if (publicUrl) {
          generatedImages.mainImage = publicUrl;
          mainImageUrl = publicUrl;
          console.log("Main image uploaded successfully:", publicUrl);
        }
      }
    }

    // Generate secondary image if not provided and slot exists
    if (!secondaryImageUrl && layout.secondaryImage) {
      const secondaryPrompt = `Create a complementary ${layout.secondaryImage.width}x${layout.secondaryImage.height} accent image for ${brand.brand_name}.
Style: Modern, abstract, or lifestyle photography
Colors: ${brandColors.join(', ') || 'brand colors'}
Mood: ${brandVoice?.tone || 'professional'}
Purpose: Supporting visual element`;

      const imageResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: secondaryPrompt }],
          modalities: ["image", "text"]
        }),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (generatedImageUrl) {
          console.log("Secondary image generated, uploading to storage...");
          const publicUrl = await uploadBase64Image(generatedImageUrl, 'secondary-image');
          if (publicUrl) {
            generatedImages.secondaryImage = publicUrl;
            secondaryImageUrl = publicUrl;
            console.log("Secondary image uploaded successfully");
          }
        }
      }
    }

    // Generate tertiary image if not provided and slot exists
    if (!tertiaryImageUrl && layout.tertiaryImage) {
      const tertiaryPrompt = `Create a small ${layout.tertiaryImage.width}x${layout.tertiaryImage.height} decorative image for ${brand.brand_name}.
Style: Abstract pattern, texture, or simple graphic
Colors: ${brandColors.join(', ') || 'brand colors'}
Purpose: Background accent or decorative element`;

      const imageResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: tertiaryPrompt }],
          modalities: ["image", "text"]
        }),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (generatedImageUrl) {
          console.log("Tertiary image generated, uploading to storage...");
          const publicUrl = await uploadBase64Image(generatedImageUrl, 'tertiary-image');
          if (publicUrl) {
            generatedImages.tertiaryImage = publicUrl;
            tertiaryImageUrl = publicUrl;
            console.log("Tertiary image uploaded successfully");
          }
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

    // Composite the final rendered template
    console.log("Compositing template with all elements...");
    let finalRenderedImageUrl = null;

    try {
      // Validate canvas dimensions to prevent memory exhaustion DoS
      const MAX_DIMENSION = 4096;
      const canvasWidth = Math.min(Math.max(1, Number(layout.canvasWidth) || 1080), MAX_DIMENSION);
      const canvasHeight = Math.min(Math.max(1, Number(layout.canvasHeight) || 1080), MAX_DIMENSION);
      const canvas = createCanvas(canvasWidth, canvasHeight);
      const ctx = canvas.getContext("2d");

      // Draw background
      if (layout.backgroundStyle === "solid") {
        ctx.fillStyle = layout.backgroundColor || brandColors[0] || "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (layout.backgroundStyle === "gradient" && layout.gradientColors?.length === 2) {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, layout.gradientColors[0]);
        gradient.addColorStop(1, layout.gradientColors[1]);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Helper to wrap text
      const wrapText = (text: string, maxWidth: number): string[] => {
        const words = text.split(" ");
        const lines: string[] = [];
        let currentLine = words[0];

        for (let i = 1; i < words.length; i++) {
          const word = words[i];
          const width = ctx.measureText(currentLine + " " + word).width;
          if (width < maxWidth) {
            currentLine += " " + word;
          } else {
            lines.push(currentLine);
            currentLine = word;
          }
        }
        lines.push(currentLine);
        return lines;
      };

      // Helper to validate URL before loading image (SSRF prevention)
      const safeLoadImage = async (url: string) => {
        validateExternalUrl(url);
        return await loadImage(url);
      };

      // Draw main image
      if (renderData.assets.mainImageUrl && layout.mainImage) {
        const img = await safeLoadImage(renderData.assets.mainImageUrl);
        ctx.drawImage(
          img,
          layout.mainImage.x,
          layout.mainImage.y,
          layout.mainImage.width,
          layout.mainImage.height
        );
      }

      // Draw secondary image
      if (renderData.assets.secondaryImageUrl && layout.secondaryImage) {
        const img = await safeLoadImage(renderData.assets.secondaryImageUrl);
        ctx.drawImage(
          img,
          layout.secondaryImage.x,
          layout.secondaryImage.y,
          layout.secondaryImage.width,
          layout.secondaryImage.height
        );
      }

      // Draw tertiary image
      if (renderData.assets.tertiaryImageUrl && layout.tertiaryImage) {
        const img = await safeLoadImage(renderData.assets.tertiaryImageUrl);
        ctx.drawImage(
          img,
          layout.tertiaryImage.x,
          layout.tertiaryImage.y,
          layout.tertiaryImage.width,
          layout.tertiaryImage.height
        );
      }

      // Draw logo
      if (renderData.assets.logoUrl && layout.logo) {
        const img = await safeLoadImage(renderData.assets.logoUrl);
        ctx.drawImage(
          img,
          layout.logo.x,
          layout.logo.y,
          layout.logo.width,
          layout.logo.height
        );
      }

      // Draw headline
      if (headline && layout.headline) {
        ctx.fillStyle = layout.headline.color || brandColors[0] || "#000000";
        ctx.font = `${layout.headline.fontSize || 32}px ${layout.headline.fontFamily || "Arial"}`;
        ctx.textAlign = layout.headline.textAlign || "left";
        
        const lines = wrapText(headline, layout.headline.width || 400);
        lines.forEach((line, i) => {
          ctx.fillText(
            line,
            layout.headline.x,
            layout.headline.y + i * (layout.headline.fontSize || 32) * 1.2
          );
        });
      }

      // Draw body
      if (body && layout.body) {
        ctx.fillStyle = layout.body.color || brandColors[1] || "#333333";
        ctx.font = `${layout.body.fontSize || 16}px ${layout.body.fontFamily || "Arial"}`;
        ctx.textAlign = layout.body.textAlign || "left";
        
        const lines = wrapText(body, layout.body.width || 400);
        lines.forEach((line, i) => {
          ctx.fillText(
            line,
            layout.body.x,
            layout.body.y + i * (layout.body.fontSize || 16) * 1.4
          );
        });
      }

      // Draw CTA
      if (ctaText && layout.cta) {
        // Draw CTA background
        ctx.fillStyle = layout.cta.backgroundColor || brandColors[2] || "#0066cc";
        ctx.fillRect(
          layout.cta.x,
          layout.cta.y,
          layout.cta.width || 150,
          layout.cta.height || 40
        );

        // Draw CTA text
        ctx.fillStyle = layout.cta.color || "#ffffff";
        ctx.font = `${layout.cta.fontSize || 18}px ${layout.cta.fontFamily || "Arial"}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          ctaText,
          layout.cta.x + (layout.cta.width || 150) / 2,
          layout.cta.y + (layout.cta.height || 40) / 2
        );
      }

      // Convert canvas to buffer
      const buffer = canvas.toBuffer("image/png");
      
      // Upload final composited image
      const finalImagePath = `${user.id}/${Date.now()}-final-rendered.png`;
      
      const { error: uploadError } = await supabaseClient.storage
        .from('brand-assets')
        .upload(finalImagePath, buffer, {
          contentType: 'image/png',
          upsert: false
        });

      if (uploadError) {
        console.error("Failed to upload final rendered image:", uploadError);
      } else {
        const { data: { publicUrl } } = supabaseClient.storage
          .from('brand-assets')
          .getPublicUrl(finalImagePath);
        
        finalRenderedImageUrl = publicUrl;
        console.log("Final rendered template uploaded:", publicUrl);
      }
    } catch (error) {
      console.error("Error compositing template:", error);
    }

    // Save to generated_content table
    const { data: contentRecord, error: insertError } = await supabaseClient
      .from("generated_content")
      .insert({
        user_id: user.id,
        brand_id: brandId,
        workspace_id: workspaceId,
        headline: headline || null,
        subheadline: body || null,
        caption: `${headline}\n\n${body}`,
        cta: ctaText || "Learn More",
        hashtags: brandVoice?.keywords?.map((k: string) => `#${k}`).join(" ") || "",
        image_prompt: contentPrompt || `Visual template: ${layout.canvasWidth}x${layout.canvasHeight}`,
        generated_image_url: finalRenderedImageUrl || mainImageUrl || null,
        template_id: null,
        render_data: renderData,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Error saving content:", insertError);
      throw new Error(`Failed to save content: ${insertError.message}`);
    }

    console.log("Content saved with ID:", contentRecord.id);

    return new Response(
      JSON.stringify({ 
        success: true,
        contentId: contentRecord.id,
        renderData,
        finalImageUrl: finalRenderedImageUrl,
        message: "Template rendered successfully"
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );

  } catch (error) {
    console.error("Error rendering template:", error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Not authenticated',
      'workspaceId is required',
      'Invalid workspaceId format',
      'Workspace not found or access denied',
      'Failed to fetch brand data',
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
