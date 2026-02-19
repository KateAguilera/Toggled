import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { generateContentLab, generateImageLab } from "@/actions/aiGeneration";
import { ReferenceImageSelector } from "@/components/ReferenceImageSelector";
import { CreativeEditor } from "@/components/CreativeEditor/CreativeEditor";
import { LayeredEditor } from "@/components/LayeredEditor/LayeredEditor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles, AlertTriangle, Image as ImageIcon, Edit3, Layers } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface GeneratedTextRecord {
  id: string;
  created_at: string;
  output: Record<string, any> | null;
  type: string;
}


const formatHashtags = (raw: unknown): string[] => {
  if (Array.isArray(raw)) {
    return raw
      .map((value) => String(value).trim())
      .filter(Boolean)
      .map((value) => (value.startsWith("#") ? value : `#${value}`));
  }

  if (typeof raw === "string") {
    return raw
      .split(/[,#]/)
      .map((value) => value.trim())
      .filter(Boolean)
      .map((value) => (value.startsWith("#") ? value : `#${value}`));
  }

  return [];
};

const hasBrandEssentials = (brandSettings: any | null) => {
  if (!brandSettings) return false;
  return Boolean(
    brandSettings.brand_name ||
      (brandSettings.tone_of_voice && brandSettings.tone_of_voice.trim().length > 0) ||
      (Array.isArray(brandSettings.colours) && brandSettings.colours.length > 0)
  );
};

export default function ContentLab() {
  const { currentWorkspace, brandSettings } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const navigate = useNavigate();
  useWorkspaceRouteSync(workspaceId);
  const { toast } = useToast();

  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [includeImages, setIncludeImages] = useState(false);
  const [selectedReferenceImage, setSelectedReferenceImage] = useState<string | null>(null);
  const [recentContent, setRecentContent] = useState<GeneratedTextRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [currentCreative, setCurrentCreative] = useState<any>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [segmentedCreative, setSegmentedCreative] = useState<any>(null);
  const [showLayeredEditor, setShowLayeredEditor] = useState(false);

  const brandReady = hasBrandEssentials(brandSettings);
  const workspaceBasePath = currentWorkspace ? `/workspaces/${currentWorkspace.id}` : null;

  useEffect(() => {
    if (!currentWorkspace) return;
    loadRecentContent();
  }, [currentWorkspace]);

  const loadRecentContent = async () => {
    if (!currentWorkspace) return;
    try {
      setLoadingHistory(true);
      const { data, error } = await supabase
        .from("generated_content")
        .select("id, created_at, output, type")
        .eq("workspace_id", currentWorkspace.id)
        .eq("type", "text")
        .order("created_at", { ascending: false })
        .limit(12);

      if (error) throw error;
      setRecentContent((data as any) || []);
    } catch (error) {
      console.error("Error loading generated content:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const pollForSegmentedCreative = async (imageUrl: string, maxAttempts = 30): Promise<any | null> => {
    console.log("[ContentLab] Polling for segmented creative...");
    
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const { data, error } = await supabase
          .from('segmented_creatives')
          .select('*')
          .eq('workspace_id', currentWorkspace?.id)
          .eq('original_image_url', imageUrl)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (error) {
          console.error("[ContentLab] Error polling for segmented creative:", error);
          return null;
        }
        
        if (data) {
          console.log(`[ContentLab] Found segmented creative (attempt ${i + 1}):`, data);
          if (data.segmentation_status === 'completed' || data.segmentation_status === 'failed') {
            return data;
          }
        }
        
        // Wait 1 second before next poll
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (pollError) {
        console.error("[ContentLab] Poll error:", pollError);
      }
    }
    
    console.warn("[ContentLab] Polling timeout - segmentation may still be processing");
    return null;
  };


  const handleGenerate = async () => {
    if (!currentWorkspace) {
      toast({
        title: "Select a workspace",
        description: "Choose or create a workspace before generating content.",
        variant: "destructive",
      });
      return;
    }

    if (!brandReady) {
      toast({
        title: "Brand DNA required",
        description: "Complete Brand DNA so the AI can stay on-brand.",
        variant: "destructive",
      });
      return;
    }

    if (!prompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Describe what you'd like to generate.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsGenerating(true);

      console.log("[ContentLab] Starting generation with:", {
        workspaceId: currentWorkspace.id,
        workspaceName: currentWorkspace.name,
        prompt: prompt.trim(),
        includeImages: includeImages,
        includeImagesType: typeof includeImages,
        hasBrandSettings: !!brandSettings,
      });

      if (includeImages) {
        console.log("[ContentLab] ✅ IMAGES ARE ENABLED - Will generate image");
      } else {
        console.log("[ContentLab] ❌ IMAGES ARE DISABLED - Text only");
      }

      // Always generate text content
      console.log("[ContentLab] Calling generateContentLab...");
      const textData = await generateContentLab({
        prompt: prompt.trim(),
        workspaceId: currentWorkspace.id
      });

      console.log("[ContentLab] Text generation response:", textData);
      console.log("[ContentLab] Full textData response:", JSON.stringify(textData, null, 2));
      console.log("[ContentLab] textData.generated type:", typeof textData?.generated);
      console.log("[ContentLab] textData.generated isArray:", Array.isArray(textData?.generated));
      console.log("[ContentLab] Generated array:", textData?.generated);

      let generatedContent = textData?.generated || [];
      
      console.log("[ContentLab] Generated content:", generatedContent);
      console.log("[ContentLab] Is array?", Array.isArray(generatedContent));
      console.log("[ContentLab] Length:", generatedContent?.length);
      
      if (!generatedContent || generatedContent.length === 0) {
        console.error("[ContentLab] No content generated!", textData);
        throw new Error("No content was generated. Please try again.");
      }
      
      console.log("[ContentLab] Generated content count:", generatedContent.length);

      // Generate image if toggle is on
      console.log("[ContentLab] Checking image generation conditions:");
      console.log("[ContentLab]   - includeImages:", includeImages);
      console.log("[ContentLab]   - generatedContent is array:", Array.isArray(generatedContent));
      console.log("[ContentLab]   - generatedContent.length:", generatedContent.length);
      console.log("[ContentLab]   - All conditions met:", includeImages && Array.isArray(generatedContent) && generatedContent.length > 0);
      
      if (includeImages && Array.isArray(generatedContent) && generatedContent.length > 0) {
        console.log("[ContentLab] ✅ Conditions met for image generation");
        console.log("[ContentLab] - includeImages:", includeImages);
        console.log("[ContentLab] - generatedContent is array:", Array.isArray(generatedContent));
        console.log("[ContentLab] - generatedContent.length:", generatedContent.length);
        console.log("[ContentLab] - selectedReferenceImage:", selectedReferenceImage);
        console.log("[ContentLab] Generating image for content...");
        
        try {
          const imageData = await generateImageLab({
            prompt: prompt.trim(),
            workspaceId: currentWorkspace.id,
            referenceImageUrl: selectedReferenceImage || undefined
          });

          console.log("[ContentLab] Image generation result:", imageData);
          console.log("[ContentLab] Generation mode:", imageData?.generation_mode);
          console.log("[ContentLab] Variants:", imageData?.variants);

          // Handle NEW clean pipeline response (Phase 2)
          // Use variants array if available (new clean pipeline), otherwise fall back to generated array (legacy)
          const variants = imageData?.variants || [];
          const hasVariants = variants.length > 0;
          
          console.log("[ContentLab] Has variants:", hasVariants);
          console.log("[ContentLab] Number of variants:", variants.length);
          
          // Use first variant as default (or fall back to legacy format)
          const structuredData = hasVariants ? variants[0] : imageData?.generated?.[0];
          const imageUrl = structuredData?.background_image_url || structuredData?.image_url;
          
          console.log("[ContentLab] Selected variant/image:", structuredData);
          console.log("[ContentLab] Image URL:", imageUrl);
          console.log("[ContentLab] Structured copy:", structuredData?.copy);
          console.log("[ContentLab] Copy headline:", structuredData?.copy?.headline);
          console.log("[ContentLab] Copy subheadline:", structuredData?.copy?.subheadline);
          
          // Store all variants for potential variant selection UI
          if (hasVariants) {
            console.log("[ContentLab] ✅ Clean pipeline detected - storing all variants");
            console.log("[ContentLab] Variant details:", variants.map((v: any, i: number) => ({
              index: i,
              url: v.background_image_url,
              seed: v.seed
            })));
          }

          // Attach the structured image data to the first text variation
          if (imageUrl) {
            console.log("[ContentLab] ✅ Found image URL, attaching to content:", imageUrl);
            
            // Update the first content item with the image URL and structured data
            const contentWithImage = [...generatedContent];
            console.log("[ContentLab] Original content[0].output:", contentWithImage[0].output);
            
            const updatedOutput = {
              ...contentWithImage[0].output,
              imageUrl: imageUrl,
              image_url: imageUrl,
              background_image_url: imageUrl,
              // Include structured creative data if available
              ...(structuredData?.copy && { imageCopy: structuredData.copy }),
              ...(structuredData?.layout && { imageLayout: structuredData.layout }),
              ...(structuredData?.colours && { imageColours: structuredData.colours }),
              ...(structuredData?.brand_logo_url && { brand_logo_url: structuredData.brand_logo_url }),
              // Store ALL variants for variant selection (Phase 2 clean pipeline)
              ...(hasVariants && { 
                allVariants: variants,
                selectedVariantIndex: 0, // Default to first variant
                generationMode: imageData?.generation_mode || 'clean'
              }),
            };
            
            contentWithImage[0] = {
              ...contentWithImage[0],
              output: updatedOutput
            };
            
            console.log("[ContentLab] Updated content[0].output:", contentWithImage[0].output);
            if (hasVariants) {
              console.log("[ContentLab] ✅ Stored", variants.length, "variants in output");
            }
            
            // Save the image URL to the database so it persists
            const contentId = contentWithImage[0].id;
            if (contentId) {
              console.log("[ContentLab] Updating database with image URL for record:", contentId);
              const { error: updateError } = await supabase
                .from('generated_content')
                .update({ output: updatedOutput })
                .eq('id', contentId);
              
              if (updateError) {
                console.error("[ContentLab] Failed to update database with image:", updateError);
              } else {
                console.log("[ContentLab] ✅ Image URL saved to database!");
              }
            }
            
            generatedContent = contentWithImage;
            
            console.log("[ContentLab] ✅ Image attached successfully!");
          } else {
            console.warn("[ContentLab] ⚠️ No image URL in response:", imageData);
          }
        } catch (imageError: any) {
          console.error("[ContentLab] ❌ Image generation failed:", imageError);
          // Don't fail the whole generation if just images fail
          const isNSFWError = imageError.message?.includes("NSFW");
          toast({
            title: "Image generation failed",
            description: isNSFWError 
              ? "Content flagged by safety filter. Try adjusting your prompt or reference image."
              : imageError.message || "Text was generated successfully",
            variant: "destructive",
          });
        }
      } else {
        console.log("[ContentLab] ⏭️ Skipping image generation");
        console.log("[ContentLab] - includeImages:", includeImages);
        console.log("[ContentLab] - has generatedContent:", !!generatedContent);
      }

      console.log("[ContentLab] About to update state with:", generatedContent);
      
      if (Array.isArray(generatedContent) && generatedContent.length > 0) {
        console.log("[ContentLab] Adding to recent content...");
        setRecentContent((prev) => {
          const newContent = [...generatedContent, ...prev];
          console.log("[ContentLab] New content state:", newContent);
          return newContent;
        });
        
        // Poll for segmented creative if images are enabled
        if (includeImages && generatedContent[0]?.output?.imageUrl) {
          console.log("[ContentLab] Polling for segmented creative...");
          try {
            const imageUrl = generatedContent[0].output.imageUrl;
            
            // Show loading toast
            toast({
              title: "Processing image layers",
              description: "AI is extracting editable elements from your image...",
            });
            
            const segmented = await pollForSegmentedCreative(imageUrl);
            
            if (segmented) {
              console.log("[ContentLab] ✅ Segmented creative loaded:", segmented);
              setSegmentedCreative(segmented);
              setShowLayeredEditor(true);
              
              toast({
                title: "Image layers ready!",
                description: `${segmented.layers?.length || 0} editable layers extracted`,
              });
              
              // Scroll to editor
              setTimeout(() => {
                const editorElement = document.querySelector('[data-editor="layered"]');
                editorElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 100);
            } else {
              console.warn("[ContentLab] Segmentation not ready yet - showing fallback editor");
              
              // Create a fallback creative with single layer
              const fallbackCreative = {
                id: 'temp-' + Date.now(),
                workspace_id: currentWorkspace.id,
                original_image_url: imageUrl,
                layers: [{
                  id: 'original',
                  type: 'background',
                  url: imageUrl,
                  bbox: { x: 0, y: 0, width: 1080, height: 1080 },
                  zIndex: 0,
                  metadata: { label: 'Original Image', confidence: 1.0 }
                }],
                canvas_width: 1080,
                canvas_height: 1080,
                segmentation_status: 'completed'
              };
              
              setSegmentedCreative(fallbackCreative);
              setShowLayeredEditor(true);
              
              toast({
                title: "Editor ready",
                description: "Showing image (segmentation still processing in background)",
              });
              
              // Scroll to editor
              setTimeout(() => {
                const editorElement = document.querySelector('[data-editor="layered"]');
                editorElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 100);
            }
          } catch (segmentError: any) {
            console.error("[ContentLab] Segmentation error:", segmentError);
            
            // Still show editor with fallback
            const imageUrl = generatedContent[0].output.imageUrl;
            const fallbackCreative = {
              id: 'temp-' + Date.now(),
              workspace_id: currentWorkspace.id,
              original_image_url: imageUrl,
              layers: [{
                id: 'original',
                type: 'background',
                url: imageUrl,
                bbox: { x: 0, y: 0, width: 1080, height: 1080 },
                zIndex: 0,
                metadata: { label: 'Original Image', confidence: 1.0 }
              }],
              canvas_width: 1080,
              canvas_height: 1080,
              segmentation_status: 'completed'
            };
            
            setSegmentedCreative(fallbackCreative);
            setShowLayeredEditor(true);
            
            toast({
              title: "Editor ready",
              description: "Image loaded successfully",
            });
          }
        }
      } else {
        console.error("[ContentLab] No valid content to add to state!");
      }

      toast({
        title: "Content generated",
        description: includeImages 
          ? "Your creative is ready to edit!" 
          : "Your post is ready below!",
      });
      setPrompt("");
      console.log("[ContentLab] Generation complete!");
    } catch (err: any) {
      console.error("[ContentLab] Generation failed:", err);
      console.error("[ContentLab] Error type:", typeof err);
      console.error("[ContentLab] Error stringified:", JSON.stringify(err, null, 2));
      
      const errorMessage = err?.message 
        || err?.error 
        || (typeof err === 'string' ? err : null)
        || "Please check the console for details and try again.";
      
      toast({
        title: "Generation failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const renderOutputCard = (record: GeneratedTextRecord) => {
    const output = record.output ?? {};
    
    // Check if we have variants from Phase 2 clean pipeline
    const allVariants = output.allVariants || [];
    const hasVariants = allVariants.length > 0;
    const selectedVariantIndex = output.selectedVariantIndex ?? 0;
    const generationMode = output.generationMode;
    
    // Check if we have structured image copy data from new generation system
    const imageCopy = output.imageCopy;
    const hasStructuredCopy = imageCopy && (imageCopy.headline || imageCopy.subheadline || imageCopy.cta_text);
    
    // Use structured image copy if available, otherwise fall back to text generation output
    const title = hasStructuredCopy 
      ? (imageCopy.headline || output.title || output.headline)
      : (output.title || output.headline || "Untitled variation");
    const subheadline = hasStructuredCopy ? imageCopy.subheadline : null;
    const body = output.body || output.caption || "";
    const cta = hasStructuredCopy ? imageCopy.cta_text : output.cta;
    const hook = output.hook || output.angle;
    
    // Get image URL from selected variant if available, otherwise use output
    const imageUrl = hasVariants 
      ? allVariants[selectedVariantIndex]?.background_image_url 
      : (output.background_image_url || output.imageUrl || output.image_url);
    const logoUrl = output.brand_logo_url;

    const hashtagsArray = formatHashtags(output.hashtags);
    
    // Handler to switch between variants
    const handleVariantSelect = async (variantIndex: number) => {
      console.log("[ContentLab] Switching to variant", variantIndex);
      
      const selectedVariant = allVariants[variantIndex];
      const newImageUrl = selectedVariant?.background_image_url;
      
      // Update the output with the new selected variant
      const updatedOutput = {
        ...output,
        selectedVariantIndex: variantIndex,
        background_image_url: newImageUrl,
        imageUrl: newImageUrl,
        image_url: newImageUrl,
      };
      
      // Update in database
      const { error: updateError } = await supabase
        .from('generated_content')
        .update({ output: updatedOutput })
        .eq('id', record.id);
      
      if (updateError) {
        console.error("[ContentLab] Failed to update variant selection:", updateError);
        toast({
          title: "Failed to switch variant",
          description: "Please try again",
          variant: "destructive"
        });
      } else {
        console.log("[ContentLab] ✅ Variant switched successfully");
        // Refresh the content to show the new variant
        loadRecentContent();
        toast({
          title: "Variant switched",
          description: `Now showing variant ${variantIndex + 1}`,
        });
      }
    };

    return (
      <Card key={record.id} className="overflow-hidden flex flex-col">
        {imageUrl && (
          <div className="space-y-2">
            <div className="aspect-video bg-muted relative overflow-hidden">
              <img 
                src={imageUrl} 
                alt={title} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Hide image if it fails to load
                  e.currentTarget.style.display = 'none';
                }}
              />
              {logoUrl && (
                <img 
                  src={logoUrl} 
                  alt="Brand logo"
                  className="absolute bottom-4 right-4 h-8 max-w-[120px] object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
              {generationMode === 'clean' && (
                <div className="absolute top-2 left-2">
                  <Badge variant="secondary" className="bg-green-500/90 text-white text-xs">
                    Clean Background
                  </Badge>
                </div>
              )}
            </div>
            
            {/* Variant Selector - Only show if we have multiple variants */}
            {hasVariants && allVariants.length > 1 && (
              <div className="px-4 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Background variants:</span>
                  <div className="flex gap-2">
                    {allVariants.map((variant: any, index: number) => (
                      <button
                        key={index}
                        onClick={() => handleVariantSelect(index)}
                        className={`relative w-16 h-16 rounded border-2 transition-all overflow-hidden ${
                          index === selectedVariantIndex 
                            ? 'border-primary ring-2 ring-primary/20' 
                            : 'border-muted hover:border-primary/50'
                        }`}
                        title={`Variant ${index + 1}${variant.seed ? ` (seed: ${variant.seed})` : ''}`}
                      >
                        <img 
                          src={variant.background_image_url} 
                          alt={`Variant ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {index === selectedVariantIndex && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="w-4 h-4 rounded-full bg-primary border-2 border-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <CardHeader className="space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          {subheadline && (
            <p className="text-sm text-muted-foreground">{subheadline}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(record.created_at), { addSuffix: true })}
          </p>
          {hook && !subheadline && <p className="text-sm text-muted-foreground">{hook}</p>}
        </CardHeader>
        <CardContent className="space-y-4 flex-1 flex flex-col">
          {body && <p className="text-sm leading-relaxed text-foreground/90">{body}</p>}
          {cta && (
            <div className="text-sm">
              <span className="font-semibold">CTA:</span> {cta}
            </div>
          )}
          {hashtagsArray.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {hashtagsArray.map((tag, index) => (
                <Badge key={`${record.id}-${tag}-${index}`} variant="secondary">
                  {tag.startsWith("#") ? tag : `#${tag}`}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };


  return (
    <AppLayout>
      <PageShell className="space-y-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-muted-foreground">Workspace Content Lab</p>
            <h1 className="text-2xl font-heading font-bold">Generate on-brand content</h1>
            <p className="text-muted-foreground mt-2">
              Create social media posts with optional images, perfectly tailored to your Brand DNA.
            </p>
          </div>
          <Button onClick={handleGenerate} disabled={isGenerating || !brandReady} className="gap-2 self-start md:self-auto">
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {isGenerating ? "Generating..." : "Generate Content"}
          </Button>
        </div>

        {!brandReady && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Complete Brand DNA first</AlertTitle>
            <AlertDescription className="flex flex-col gap-2">
              Your workspace needs Brand DNA details so content stays consistent.
              {workspaceBasePath && (
                <Button variant="outline" size="sm" className="w-fit" onClick={() => navigate(`${workspaceBasePath}/brand-dna`)}>
                  Go to Brand DNA
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Creative Brief</CardTitle>
            <CardDescription>Describe the post you want to create — campaign, update, announcement, etc.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="E.g. Launching our refreshed platform UI — highlight collaboration upgrades and faster workflows."
              className="min-h-[140px]"
            />
            
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Switch
                    id="include-images"
                    checked={includeImages}
                    onCheckedChange={setIncludeImages}
                  />
                  <div>
                    <Label htmlFor="include-images" className="cursor-pointer">
                      Include image
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Generate an AI image for this post (~$0.055)
                    </p>
                  </div>
                </div>
                
                <Button onClick={handleGenerate} disabled={isGenerating || !brandReady} className="gap-2">
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {isGenerating ? "Generating..." : "Generate"}
                </Button>
              </div>

              {/* Reference Image Selector - only show when images are enabled */}
              {includeImages && currentWorkspace && (
                <ReferenceImageSelector
                  brandImages={brandSettings?.example_images || []}
                  selectedImage={selectedReferenceImage}
                  onImageSelect={setSelectedReferenceImage}
                  workspaceId={currentWorkspace.id}
                />
              )}
            </div>
          </CardContent>
        </Card>

        {brandSettings && (
          <Card>
            <CardHeader>
              <CardTitle>Current Brand Snapshot</CardTitle>
              <CardDescription>Used automatically for every generation</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase mb-1">Brand</p>
                <p className="font-semibold">{brandSettings.brand_name || currentWorkspace?.name}</p>
                {brandSettings.summary && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{brandSettings.summary}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase mb-1">Tone</p>
                <p className="font-semibold">{brandSettings.tone_of_voice || "Not specified"}</p>
                {brandSettings.audience && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{brandSettings.audience}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase mb-1">Palette</p>
                <div className="flex gap-2 flex-wrap">
                  {(brandSettings.colours || []).slice(0, 4).map((color, index) => (
                    <div key={`${color}-${index}`} className="flex flex-col items-center text-xs">
                      <div className="h-8 w-8 rounded-full border" style={{ backgroundColor: color }} />
                      <span className="mt-1 text-muted-foreground">{color}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Creative Editor */}
        {showEditor && currentCreative && brandSettings && (
          <Card data-editor="creative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Edit3 className="h-5 w-5" />
                    Creative Editor
                  </CardTitle>
                  <CardDescription>Edit your creative layout and download as PNG</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setShowEditor(false);
                    setCurrentCreative(null);
                  }}
                >
                  Close Editor
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <CreativeEditor
                creative={currentCreative}
                brandSettings={brandSettings}
                onSave={async (updates) => {
                  try {
                    const { error } = await (supabase as any)
                      .from('generated_creatives')
                      .update(updates)
                      .eq('id', currentCreative.id);
                    
                    if (error) throw error;
                    
                    setCurrentCreative({ ...currentCreative, ...updates });
                  } catch (error: any) {
                    throw new Error(error.message || 'Failed to save changes');
                  }
                }}
              />
            </CardContent>
          </Card>
        )}

        {/* Layered Editor (AI Segmentation) */}
        {showLayeredEditor && segmentedCreative && brandSettings && (
          <Card data-editor="layered">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5" />
                    Layered Editor
                  </CardTitle>
                  <CardDescription>
                    AI-extracted editable layers - drag, resize, or hide any element
                  </CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setShowLayeredEditor(false);
                    setSegmentedCreative(null);
                  }}
                >
                  Close Editor
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <LayeredEditor
                creative={segmentedCreative}
                brandSettings={brandSettings}
                onSave={async (updates) => {
                  try {
                    const { error } = await supabase
                      .from('segmented_creatives')
                      .update(updates)
                      .eq('id', segmentedCreative.id);
                    
                    if (error) throw error;
                    
                    setSegmentedCreative({ ...segmentedCreative, ...updates });
                    
                    toast({
                      title: "Changes saved",
                      description: "Your edits have been saved"
                    });
                  } catch (error: any) {
                    toast({
                      title: "Save failed",
                      description: error.message || 'Failed to save changes',
                      variant: "destructive"
                    });
                    throw error;
                  }
                }}
              />
            </CardContent>
          </Card>
        )}

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Generated Content</h2>
            <span className="text-sm text-muted-foreground">
              {recentContent.length ? `${recentContent.length} posts` : "Nothing generated yet"}
            </span>
          </div>
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : recentContent.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-muted-foreground">
                No content generated yet. Add a brief above and hit Generate.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {recentContent.map(renderOutputCard)}
            </div>
          )}
        </section>

      </PageShell>
    </AppLayout>
  );
}
