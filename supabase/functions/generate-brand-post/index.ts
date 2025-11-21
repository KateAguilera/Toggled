import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { createCanvas, loadImage } from "https://deno.land/x/canvas@v1.4.1/mod.ts";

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

    const { 
      mode, 
      brandId, 
      userId, 
      workspaceId,
      // Manual mode params
      mainImageUrl,
      headline,
      body,
      ctaText,
      // AI mode params
      contentPrompt
    } = await req.json();

    console.log(`=== Generate Brand Post (${mode} mode) ===`);
    console.log('Brand ID:', brandId);

    // Fetch brand data
    const { data: brand } = await supabaseClient
      .from("brands")
      .select("brand_name, logo_url")
      .eq("id", brandId)
      .single();

    // Fetch brand assets
    const { data: brandAssets } = await supabaseClient
      .from("brand_assets")
      .select("colours, fonts, logo_url, images")
      .eq("workspace_id", brandId)
      .maybeSingle();

    // Fetch brand voice
    const { data: brandVoice } = await supabaseClient
      .from("brand_voice")
      .select("tone, bio, audience, keywords")
      .eq("workspace_id", brandId)
      .maybeSingle();

    const logoUrl = brandAssets?.logo_url || brand?.logo_url;
    const brandColors = brandAssets?.colours || [];
    const brandFonts = brandAssets?.fonts || [];

    console.log('Brand data loaded:', {
      hasLogo: !!logoUrl,
      colorsCount: brandColors.length,
      fontsCount: brandFonts.length
    });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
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

      const textResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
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

      const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image-preview",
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
        
        const imagePath = `${userId}/${Date.now()}-ai-hero.png`;
        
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

    // === COMPOSE FINAL IMAGE ===
    console.log('Composing final branded post...');

    const canvasWidth = 1080;
    const canvasHeight = 1080;
    const canvas = createCanvas(canvasWidth, canvasHeight);
    const ctx = canvas.getContext("2d");

    // Background color (use brand primary or default)
    ctx.fillStyle = brandColors[0] || '#FFFFFF';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw hero image (centered, cover)
    if (finalImageUrl) {
      try {
        const heroImage = await loadImage(finalImageUrl);
        const imgAspect = Number(heroImage.width) / Number(heroImage.height);
        const canvasAspect = canvasWidth / canvasHeight;
        
        let drawWidth, drawHeight, offsetX, offsetY;
        
        if (imgAspect > canvasAspect) {
          drawHeight = canvasHeight;
          drawWidth = drawHeight * imgAspect;
          offsetX = (canvasWidth - drawWidth) / 2;
          offsetY = 0;
        } else {
          drawWidth = canvasWidth;
          drawHeight = drawWidth / imgAspect;
          offsetX = 0;
          offsetY = (canvasHeight - drawHeight) / 2;
        }
        
        ctx.drawImage(heroImage, offsetX, offsetY, drawWidth, drawHeight);
      } catch (e) {
        console.error('Error loading hero image:', e);
      }
    }

    // Add gradient overlay for text readability with smoother transition
    const gradient = ctx.createLinearGradient(0, canvasHeight * 0.5, 0, canvasHeight);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, canvasHeight * 0.5, canvasWidth, canvasHeight * 0.5);

    // Draw logo (top left) with subtle shadow
    if (logoUrl) {
      try {
        const logo = await loadImage(logoUrl);
        const logoHeight = 70;
        const logoWidth = (Number(logo.width) / Number(logo.height)) * logoHeight;
        
        // Add subtle shadow behind logo
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
        
        ctx.drawImage(logo, 50, 50, logoWidth, logoHeight);
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
      } catch (e) {
        console.error('Error loading logo:', e);
      }
    }

    // Draw text content (bottom section)
    const textStartY = canvasHeight * 0.62;
    const padding = 60;
    const textMaxWidth = canvasWidth - (padding * 2);

    // Headline with text shadow for better readability
    if (finalHeadline) {
      ctx.font = `bold 64px ${brandFonts[0] || 'Arial, sans-serif'}`;
      ctx.textAlign = 'left';
      
      const words = finalHeadline.split(' ');
      let lines: string[] = [];
      let currentLine = words[0];
      
      for (let i = 1; i < words.length; i++) {
        const testLine = currentLine + ' ' + words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width < textMaxWidth) {
          currentLine = testLine;
        } else {
          lines.push(currentLine);
          currentLine = words[i];
        }
      }
      lines.push(currentLine);
      
      // Draw text with shadow for depth
      lines.forEach((line, i) => {
        const yPos = textStartY + (i * 76);
        
        // Text shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillText(line, padding + 3, yPos + 3);
        
        // Main text
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(line, padding, yPos);
      });
    }

    // Body text with improved spacing and readability
    if (finalBody) {
      ctx.font = `28px ${brandFonts[1] || brandFonts[0] || 'Arial, sans-serif'}`;
      
      const bodyY = textStartY + 90;
      const words = finalBody.split(' ');
      let lines: string[] = [];
      let currentLine = words[0];
      
      for (let i = 1; i < words.length; i++) {
        const testLine = currentLine + ' ' + words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width < textMaxWidth) {
          currentLine = testLine;
        } else {
          lines.push(currentLine);
          currentLine = words[i];
        }
      }
      lines.push(currentLine);
      
      lines.forEach((line, i) => {
        const yPos = bodyY + (i * 42);
        
        // Text shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillText(line, padding + 2, yPos + 2);
        
        // Main text
        ctx.fillStyle = '#F0F0F0';
        ctx.fillText(line, padding, yPos);
      });
    }

    // CTA Button with rounded corners and shadow
    if (finalCta) {
      const ctaY = canvasHeight - 120;
      const ctaWidth = 240;
      const ctaHeight = 70;
      const borderRadius = 12;
      
      // Button shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4;
      
      // Button background with rounded corners (manual path)
      ctx.fillStyle = brandColors[1] || brandColors[0] || '#4C8BF5';
      ctx.beginPath();
      ctx.moveTo(padding + borderRadius, ctaY);
      ctx.lineTo(padding + ctaWidth - borderRadius, ctaY);
      ctx.arcTo(padding + ctaWidth, ctaY, padding + ctaWidth, ctaY + borderRadius, borderRadius);
      ctx.lineTo(padding + ctaWidth, ctaY + ctaHeight - borderRadius);
      ctx.arcTo(padding + ctaWidth, ctaY + ctaHeight, padding + ctaWidth - borderRadius, ctaY + ctaHeight, borderRadius);
      ctx.lineTo(padding + borderRadius, ctaY + ctaHeight);
      ctx.arcTo(padding, ctaY + ctaHeight, padding, ctaY + ctaHeight - borderRadius, borderRadius);
      ctx.lineTo(padding, ctaY + borderRadius);
      ctx.arcTo(padding, ctaY, padding + borderRadius, ctaY, borderRadius);
      ctx.closePath();
      ctx.fill();
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Button text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold 24px ${brandFonts[0] || 'Arial, sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(finalCta, padding + (ctaWidth / 2), ctaY + (ctaHeight / 2));
    }

    // Upload final composed image
    const finalBuffer = canvas.toBuffer("image/png");
    const finalImagePath = `${userId}/${Date.now()}-final-post.png`;
    
    const { error: finalUploadError } = await supabaseClient.storage
      .from('brand-assets')
      .upload(finalImagePath, finalBuffer, {
        contentType: 'image/png',
        upsert: false
      });

    if (finalUploadError) {
      throw new Error(`Failed to upload final image: ${finalUploadError.message}`);
    }

    const { data: { publicUrl: finalComposedUrl } } = supabaseClient.storage
      .from('brand-assets')
      .getPublicUrl(finalImagePath);

    console.log('Final composed image uploaded:', finalComposedUrl);

    // Save to generated_content
    const { data: contentRecord, error: insertError } = await supabaseClient
      .from("generated_content")
      .insert({
        user_id: userId,
        brand_id: brandId,
        workspace_id: workspaceId || null,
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
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});
