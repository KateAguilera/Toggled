/**
 * Image Segmentation Utilities
 *
 * This module provides AI-powered image segmentation to extract editable layers
 * from generated images using Remove.bg and Segment Anything Model 2 (SAM2).
 */

import { validateExternalUrl } from './auth-utils.ts';

export interface SegmentedLayer {
  id: string;
  type: 'background' | 'person' | 'object' | 'text_area';
  url: string; // URL to transparent PNG
  bbox: { x: number; y: number; width: number; height: number };
  zIndex: number;
  metadata?: {
    confidence?: number;
    label?: string;
  };
}

/**
 * Remove background from main subject using Remove.bg API
 * Returns both the foreground (subject with transparent BG) and background
 */
export async function removeBackground(
  imageUrl: string,
  apiKey: string,
  supabaseClient: any,
  workspaceId: string
): Promise<{ foregroundUrl: string; backgroundUrl: string }> {
  // Validate URL to prevent SSRF
  validateExternalUrl(imageUrl);

  console.log('[removeBackground] Starting background removal...');
  console.log('[removeBackground] Image URL:', imageUrl.substring(0, 100));

  const formData = new FormData();
  formData.append('image_url', imageUrl);
  formData.append('size', 'auto');
  formData.append('format', 'png');

  const response = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey
    },
    body: formData
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('[removeBackground] Remove.bg API error:', error);
    throw new Error(`Remove.bg API error: ${error}`);
  }

  // Get the foreground image (subject with transparent background)
  const foregroundBlob = await response.arrayBuffer();
  const foregroundBuffer = new Uint8Array(foregroundBlob);

  // Upload foreground to Supabase storage
  const foregroundPath = `segmented-layers/${workspaceId}/foreground-${Date.now()}.png`;
  const { error: uploadError } = await supabaseClient.storage
    .from('generated-content')
    .upload(foregroundPath, foregroundBuffer, {
      contentType: 'image/png',
      upsert: false
    });

  if (uploadError) {
    console.error('[removeBackground] Foreground upload error:', uploadError);
    throw uploadError;
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
  const persistForegroundUrl = `${supabaseUrl}/storage/v1/object/public/generated-content/${foregroundPath}`;

  const { data: signedForeground, error: signError } = await supabaseClient.storage
    .from('generated-content')
    .createSignedUrl(foregroundPath, 60 * 60);

  if (signError || !signedForeground?.signedUrl) {
    console.warn('[removeBackground] Signed foreground URL failed, using persist locator:', signError?.message);
  }

  const foregroundUrl = signedForeground?.signedUrl ?? persistForegroundUrl;

  console.log('[removeBackground] ✅ Foreground extracted and uploaded');

  // For background, we'll use the original image as a fallback
  // In a more advanced implementation, we could reconstruct the background
  // by using the original image minus the foreground mask
  const backgroundUrl = imageUrl;

  return { foregroundUrl, backgroundUrl };
}

/**
 * Segment image into multiple objects using SAM2 via Replicate
 * This is for advanced segmentation of multiple objects in the background
 */
export async function segmentMultipleObjects(
  imageUrl: string,
  replicateToken: string,
  supabaseClient: any,
  workspaceId: string
): Promise<SegmentedLayer[]> {
  // Validate URL to prevent SSRF
  validateExternalUrl(imageUrl);

  console.log('[segmentMultipleObjects] Starting SAM2 segmentation...');

  try {
    const response = await fetch(
      'https://api.replicate.com/v1/models/meta/sam-2/predictions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${replicateToken}`,
          'Content-Type': 'application/json',
          'Prefer': 'wait'
        },
        body: JSON.stringify({
          input: {
            image: imageUrl,
            // Return all detected objects
            multimask_output: true
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[segmentMultipleObjects] SAM2 API error:', errorText);
      throw new Error(`SAM2 API error: ${errorText}`);
    }

    let prediction = await response.json();
    console.log('[segmentMultipleObjects] Prediction created:', prediction.id);
    
    // Poll for completion (max 60 seconds)
    const maxAttempts = 60;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (prediction.status === 'succeeded') {
        break;
      }
      
      if (prediction.status === 'failed') {
        throw new Error(`SAM2 segmentation failed: ${prediction.error}`);
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const statusResp = await fetch(
        `https://api.replicate.com/v1/predictions/${prediction.id}`,
        {
          headers: {
            'Authorization': `Bearer ${replicateToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
      prediction = await statusResp.json();
      
      if (attempt % 5 === 0) {
        console.log(`[segmentMultipleObjects] Status: ${prediction.status} (${attempt}s elapsed)`);
      }
    }

    if (prediction.status !== 'succeeded') {
      throw new Error('SAM2 segmentation timed out');
    }

    // Process masks into layers
    const masks = prediction.output?.masks || [];
    console.log(`[segmentMultipleObjects] Received ${masks.length} masks`);
    
    const layers: SegmentedLayer[] = [];

    for (let i = 0; i < masks.length && i < 5; i++) { // Limit to 5 objects max
      const maskUrl = masks[i];

      // Validate mask URL from Replicate response to prevent SSRF
      validateExternalUrl(maskUrl);

      // Download the mask and upload to our storage
      const maskResponse = await fetch(maskUrl);
      const maskBlob = await maskResponse.arrayBuffer();
      const maskBuffer = new Uint8Array(maskBlob);
      
      const objectPath = `segmented-layers/${workspaceId}/object-${Date.now()}-${i}.png`;
      await supabaseClient.storage
        .from('generated-content')
        .upload(objectPath, maskBuffer, {
          contentType: 'image/png',
          upsert: false
        });

      const { data: signedObject, error: objectSignError } = await supabaseClient.storage
        .from('generated-content')
        .createSignedUrl(objectPath, 60 * 60);

      const objectDisplayUrl = signedObject?.signedUrl
        ?? `${(Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '')}/storage/v1/object/public/generated-content/${objectPath}`;

      if (objectSignError) {
        console.warn('[segmentMultipleObjects] Signed object URL failed:', objectSignError.message);
      }

      layers.push({
        id: `segment_${i}`,
        type: 'object',
        url: objectDisplayUrl,
        bbox: { x: 0, y: 0, width: 1080, height: 1080 }, // Would need to calculate from mask
        zIndex: i + 2, // Start at 2 (background is 0, main subject is 1)
        metadata: { confidence: 0.9, label: `Object ${i + 1}` }
      });
    }

    console.log(`[segmentMultipleObjects] ✅ Extracted ${layers.length} additional objects`);
    return layers;

  } catch (error) {
    console.error('[segmentMultipleObjects] Error:', error);
    // Return empty array on failure - segmentation is optional
    return [];
  }
}

/**
 * Intelligent segmentation strategy:
 * 1. Use Remove.bg for primary subject (person/object)
 * 2. Optionally use SAM2 for additional objects if strategy is 'advanced'
 * 3. Keep original as background layer
 */
export async function intelligentSegmentation(
  imageUrl: string,
  options: {
    removeBgApiKey: string;
    replicateToken: string;
    supabaseClient: any;
    workspaceId: string;
    strategy: 'simple' | 'advanced';
  }
): Promise<SegmentedLayer[]> {
  const { removeBgApiKey, replicateToken, supabaseClient, workspaceId, strategy } = options;
  const layers: SegmentedLayer[] = [];

  // Validate URL to prevent SSRF
  validateExternalUrl(imageUrl);

  try {
    console.log('[intelligentSegmentation] Starting segmentation...');
    console.log('[intelligentSegmentation] Strategy:', strategy);

    // Always extract main subject with Remove.bg
    console.log('[intelligentSegmentation] Step 1: Removing background...');
    const { foregroundUrl, backgroundUrl } = await removeBackground(
      imageUrl,
      removeBgApiKey,
      supabaseClient,
      workspaceId
    );

    // Background layer (lowest z-index)
    layers.push({
      id: 'background',
      type: 'background',
      url: backgroundUrl,
      bbox: { x: 0, y: 0, width: 1080, height: 1080 },
      zIndex: 0,
      metadata: { label: 'Background' }
    });

    // Foreground subject (main layer)
    layers.push({
      id: 'main_subject',
      type: 'person',
      url: foregroundUrl,
      bbox: { x: 0, y: 0, width: 1080, height: 1080 },
      zIndex: 1,
      metadata: { label: 'Main Subject' }
    });

    // Advanced: segment additional objects from background
    if (strategy === 'advanced') {
      console.log('[intelligentSegmentation] Step 2: Detecting additional objects with SAM2...');
      const additionalObjects = await segmentMultipleObjects(
        backgroundUrl,
        replicateToken,
        supabaseClient,
        workspaceId
      );
      
      if (additionalObjects.length > 0) {
        layers.push(...additionalObjects);
      }
    }

    console.log(`[intelligentSegmentation] ✅ Segmentation complete: ${layers.length} layers`);
    return layers;

  } catch (error) {
    console.error('[intelligentSegmentation] Error during segmentation:', error);
    
    // Fallback: return original image as single layer
    console.log('[intelligentSegmentation] Falling back to single layer');
    return [{
      id: 'original',
      type: 'background',
      url: imageUrl,
      bbox: { x: 0, y: 0, width: 1080, height: 1080 },
      zIndex: 0,
      metadata: { label: 'Original Image', confidence: 1.0 }
    }];
  }
}

/**
 * Calculate bounding box from a binary mask
 * This would be used to determine the actual position and size of segmented objects
 */
export function calculateBoundingBox(maskData: Uint8Array, width: number, height: number) {
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4; // RGBA
      const alpha = maskData[idx + 3];
      
      if (alpha > 0) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  };
}




