import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Sparkles, Wand2 } from "lucide-react";
import { useBrandDNACheck } from "@/hooks/useBrandDNACheck";
import { useAIGeneration } from "@/hooks/useAIGeneration";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";

interface TemplateEditorProps {
  layout: any;
  logoUrl?: string;
  onRender: (data: TemplateRenderData) => void;
}

export interface TemplateRenderData {
  layout: any;
  logoUrl?: string;
  mainImageUrl?: string;
  secondaryImageUrl?: string;
  tertiaryImageUrl?: string;
  headline: string;
  body: string;
  ctaText?: string;
  useAI?: boolean;
  contentPrompt?: string;
}

export const VisualTemplateEditor = ({ layout, logoUrl, onRender }: TemplateEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { toast } = useToast();
  const { hasBrandDNA, loading: brandDNALoading } = useBrandDNACheck();
  
  // Unified AI generation hook for template rendering
  const { generate: generateTemplate, loading: aiGenerating } = useAIGeneration({
    type: 'template',
    onSuccess: (response) => {
      if (response.data) {
        // Pass the generated data to parent component
        const data: TemplateRenderData = {
          layout,
          logoUrl: response.data.logoUrl || logoUrl,
          mainImageUrl: response.data.mainImageUrl || mainImage || undefined,
          secondaryImageUrl: response.data.secondaryImageUrl || secondaryImage || undefined,
          tertiaryImageUrl: response.data.tertiaryImageUrl || tertiaryImage || undefined,
          headline: response.data.headline || headline,
          body: response.data.body || body,
          ctaText: response.data.ctaText || ctaText || undefined,
          useAI: true,
          contentPrompt: contentPrompt
        };
        onRender(data);
      }
    },
    onError: (error) => {
      toast.error(sanitizeUserFacingMessage(error || "Failed to generate template content"));
    }
  });

  const [mode, setMode] = useState<"manual" | "ai">("manual");
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [secondaryImage, setSecondaryImage] = useState<string | null>(null);
  const [tertiaryImage, setTertiaryImage] = useState<string | null>(null);
  const [headline, setHeadline] = useState(layout.headline?.placeholder || "");
  const [body, setBody] = useState(layout.body?.placeholder || "");
  const [ctaText, setCtaText] = useState(layout.cta?.placeholder || "");
  const [contentPrompt, setContentPrompt] = useState("");

  useEffect(() => {
    renderPreview();
  }, [layout, logoUrl, mainImage, secondaryImage, tertiaryImage, headline, body, ctaText]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, slot: 'main' | 'secondary' | 'tertiary') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Error", description: "Please select an image file", variant: "destructive" });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      if (slot === 'main') setMainImage(imageUrl);
      if (slot === 'secondary') setSecondaryImage(imageUrl);
      if (slot === 'tertiary') setTertiaryImage(imageUrl);
      toast({ title: "Success", description: "Image loaded!" });
    };
    reader.readAsDataURL(file);
  };

  const renderPreview = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;

    // Draw background
    if (layout.backgroundStyle === "gradient" && layout.gradientColors) {
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      layout.gradientColors.forEach((color: string, i: number) => {
        gradient.addColorStop(i / (layout.gradientColors.length - 1), color);
      });
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = layout.backgroundColor || "#ffffff";
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw header bar if exists
    if (layout.headerBar) {
      ctx.fillStyle = layout.headerBar.backgroundColor;
      ctx.fillRect(
        layout.headerBar.x,
        layout.headerBar.y,
        layout.headerBar.width,
        layout.headerBar.height
      );
    }

    // Helper to draw image with promise
    const drawImage = (imageUrl: string | null, slot: any): Promise<void> => {
      return new Promise((resolve) => {
        if (!imageUrl || !slot) {
          resolve();
          return;
        }
        
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (slot.opacity !== undefined) {
            ctx.globalAlpha = slot.opacity;
          }
          ctx.drawImage(img, slot.x, slot.y, slot.width, slot.height);
          ctx.globalAlpha = 1;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = imageUrl;
      });
    };

    // Draw images - wait for all to load
    await Promise.all([
      mainImage && layout.mainImage ? drawImage(mainImage, layout.mainImage) : Promise.resolve(),
      secondaryImage && layout.secondaryImage ? drawImage(secondaryImage, layout.secondaryImage) : Promise.resolve(),
      tertiaryImage && layout.tertiaryImage ? drawImage(tertiaryImage, layout.tertiaryImage) : Promise.resolve(),
      logoUrl && layout.logo ? drawImage(logoUrl, layout.logo) : Promise.resolve(),
    ]);

    // Helper to draw text
    const drawText = (text: string, slot: any) => {
      if (!text || !slot) return;

      ctx.fillStyle = slot.color || "#000000";
      ctx.font = `${slot.fontWeight || 'normal'} ${slot.fontSize || 20}px Inter`;
      ctx.textAlign = (slot.align || 'left') as CanvasTextAlign;
      
      const x = slot.align === 'center' ? slot.x + slot.width / 2 : slot.x;
      const y = slot.y + slot.fontSize;
      
      // Word wrap
      const words = text.split(' ');
      let line = '';
      let yOffset = 0;
      
      for (const word of words) {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > slot.width && line !== '') {
          ctx.fillText(line, x, y + yOffset);
          line = word + ' ';
          yOffset += (slot.fontSize || 20) * (slot.lineHeight || 1.2);
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, x, y + yOffset);
    };

    // Draw text after images are loaded
    if (headline && layout.headline) drawText(headline, layout.headline);
    if (body && layout.body) drawText(body, layout.body);
    
    // Draw CTA button if exists
    if (ctaText && layout.cta) {
      ctx.fillStyle = layout.cta.backgroundColor || "#667eea";
      ctx.fillRect(layout.cta.x, layout.cta.y, layout.cta.width, layout.cta.height);
      
      ctx.fillStyle = layout.cta.color || "#ffffff";
      ctx.font = `${layout.cta.fontWeight || 'bold'} ${layout.cta.fontSize || 18}px Inter`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        ctaText,
        layout.cta.x + layout.cta.width / 2,
        layout.cta.y + layout.cta.height / 2
      );
    }

    // Draw text overlay if exists
    if (headline && layout.textOverlay) {
      if (layout.textOverlay.backgroundColor) {
        ctx.fillStyle = layout.textOverlay.backgroundColor;
        const padding = layout.textOverlay.padding || 0;
        ctx.fillRect(
          layout.textOverlay.x - padding,
          layout.textOverlay.y - padding,
          layout.textOverlay.width + padding * 2,
          layout.textOverlay.height + padding * 2
        );
      }
      drawText(headline, layout.textOverlay);
    }
  };

  const handleGenerate = async () => {
    if (mode === "ai") {
      // Use unified AI generation
      if (!contentPrompt.trim()) {
        toast({ title: "Error", description: "Please enter a prompt to generate content", variant: "destructive" });
        return;
      }
      
      await generateTemplate(contentPrompt, {
        layout,
        logoUrl,
        userId: user?.id,
        workspaceId: currentWorkspace?.id
      });
    } else {
      // Manual mode - just pass data to parent
      const data: TemplateRenderData = {
        layout,
        logoUrl,
        mainImageUrl: mainImage || undefined,
        secondaryImageUrl: secondaryImage || undefined,
        tertiaryImageUrl: tertiaryImage || undefined,
        headline,
        body,
        ctaText: ctaText || undefined,
        useAI: false,
        contentPrompt: undefined,
      };
      onRender(data);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Editor Panel */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading">Generation Mode</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={mode} onValueChange={(v) => setMode(v as "manual" | "ai")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="manual">
                  <Upload className="h-4 w-4 mr-2" />
                  Manual
                </TabsTrigger>
                <TabsTrigger value="ai">
                  <Wand2 className="h-4 w-4 mr-2" />
                  Generate
                </TabsTrigger>
              </TabsList>

              {/* Manual Mode */}
              <TabsContent value="manual" className="space-y-6 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-heading text-base">Content</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {layout.headline && (
                      <div>
                        <Label htmlFor="headline">Headline</Label>
                        <Input
                          id="headline"
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                          placeholder={layout.headline.placeholder}
                          className="mt-2"
                        />
                      </div>
                    )}

                    {layout.body && (
                      <div>
                        <Label htmlFor="body">Body Text</Label>
                        <Textarea
                          id="body"
                          value={body}
                          onChange={(e) => setBody(e.target.value)}
                          placeholder={layout.body.placeholder}
                          className="mt-2 min-h-[100px]"
                        />
                      </div>
                    )}

                    {layout.cta && (
                      <div>
                        <Label htmlFor="cta">Call to Action</Label>
                        <Input
                          id="cta"
                          value={ctaText}
                          onChange={(e) => setCtaText(e.target.value)}
                          placeholder={layout.cta.placeholder}
                          className="mt-2"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-heading text-base">Images</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {layout.mainImage && (
                      <div>
                        <Label htmlFor="mainImage">Main Image</Label>
                        <div className="mt-2 border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                          <Input
                            type="file"
                            id="mainImage"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(e, 'main')}
                            className="hidden"
                          />
                          <Label htmlFor="mainImage" className="cursor-pointer">
                            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              {mainImage ? "Change image" : "Click to upload"}
                            </p>
                          </Label>
                        </div>
                      </div>
                    )}

                    {layout.secondaryImage && (
                      <div>
                        <Label htmlFor="secondaryImage">Secondary Image</Label>
                        <div className="mt-2 border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                          <Input
                            type="file"
                            id="secondaryImage"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(e, 'secondary')}
                            className="hidden"
                          />
                          <Label htmlFor="secondaryImage" className="cursor-pointer">
                            <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">
                              {secondaryImage ? "Change image" : "Click to upload"}
                            </p>
                          </Label>
                        </div>
                      </div>
                    )}

                    {layout.tertiaryImage && (
                      <div>
                        <Label htmlFor="tertiaryImage">Tertiary Image</Label>
                        <div className="mt-2 border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                          <Input
                            type="file"
                            id="tertiaryImage"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(e, 'tertiary')}
                            className="hidden"
                          />
                          <Label htmlFor="tertiaryImage" className="cursor-pointer">
                            <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">
                              {tertiaryImage ? "Change image" : "Click to upload"}
                            </p>
                          </Label>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* AI Mode */}
              <TabsContent value="ai" className="space-y-6 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-heading text-base">Create from brief</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="contentPrompt">What should this post be about?</Label>
                      <Textarea
                        id="contentPrompt"
                        value={contentPrompt}
                        onChange={(e) => setContentPrompt(e.target.value)}
                        placeholder="E.g., Announce our new product launch, promote our summer sale, share a customer success story..."
                        className="mt-2 min-h-[120px]"
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        We&apos;ll generate images, headline, body text, and CTA based on your brand DNA and this prompt.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <div className="rounded-lg bg-muted/50 p-4 border border-border">
                  <div className="flex items-start gap-3">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm mb-1">We&apos;ll automatically:</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Generate images that match your brand style</li>
                        <li>• Create compelling copy using your brand voice</li>
                        <li>• Apply your brand colors to the template</li>
                        <li>• Place your logo in the layout</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Button 
          onClick={handleGenerate} 
          className="w-full shadow-glow" 
          size="lg"
          disabled={
            aiGenerating ||
            brandDNALoading ||
            (mode === "ai" && (!hasBrandDNA || !contentPrompt.trim())) ||
            (mode === "manual" && (!headline.trim() || !mainImage))
          }
        >
          {aiGenerating ? (
            <>
              <Wand2 className="h-4 w-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              {mode === "ai" ? "Generate" : "Generate Final Image"}
            </>
          )}
        </Button>
        {mode === "ai" && !hasBrandDNA && !brandDNALoading && (
          <p className="text-sm text-muted-foreground text-center">
            Please set up your Brand DNA first to generate from a brief.
          </p>
        )}
      </div>

      {/* Preview Panel */}
      <div className="lg:sticky lg:top-8 h-fit">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading">Live Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <canvas
              ref={canvasRef}
              className="w-full h-auto rounded-lg shadow-xl border border-border"
              style={{ aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}` }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
