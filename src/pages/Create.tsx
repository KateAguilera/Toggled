import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import { Loader2, Sparkles, Upload, Image as ImageIcon, Palette } from "lucide-react";

interface Brand {
  id: string;
  brand_name: string;
  logo_url?: string;
}

interface BrandAssets {
  logo_url?: string;
  colours?: string[];
  fonts?: string[];
  images?: string[];
}

interface BrandVoice {
  tone?: string;
  bio?: string;
  keywords?: string[];
  audience?: string;
}

export default function Create() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [brandAssets, setBrandAssets] = useState<BrandAssets | null>(null);
  const [brandVoice, setBrandVoice] = useState<BrandVoice | null>(null);
  
  // Mode: manual or ai
  const [mode, setMode] = useState<'manual' | 'ai'>('ai');
  
  // Manual mode state
  const [manualImage, setManualImage] = useState<File | null>(null);
  const [manualImagePreview, setManualImagePreview] = useState<string | null>(null);
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [ctaText, setCtaText] = useState('');
  
  // AI mode state
  const [contentPrompt, setContentPrompt] = useState('');

  useEffect(() => {
    if (user) {
      fetchBrands();
    }
  }, [user]);

  useEffect(() => {
    if (selectedBrandId) {
      const brand = brands.find(b => b.id === selectedBrandId);
      setSelectedBrand(brand || null);
      loadBrandData(selectedBrandId);
    }
  }, [selectedBrandId, brands]);

  const fetchBrands = async () => {
    try {
      const { data, error } = await supabase
        .from("brands")
        .select("id, brand_name, logo_url")
        .eq("user_id", user?.id);

      if (error) throw error;
      setBrands(data || []);
    } catch (error: any) {
      toast.error("Error loading brands");
    }
  };

  const loadBrandData = async (brandId: string) => {
    try {
      // Use workspace ID if available, otherwise fall back to brand ID
      const lookupId = currentWorkspace?.id || brandId;
      
      // Load brand assets
      const { data: assetsData } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('workspace_id', lookupId)
        .maybeSingle();

      setBrandAssets(assetsData);

      // Load brand voice
      const { data: voiceData } = await supabase
        .from('brand_voice')
        .select('*')
        .eq('workspace_id', lookupId)
        .maybeSingle();

      setBrandVoice(voiceData);
      
      console.log('Brand data loaded:', { hasAssets: !!assetsData, hasVoice: !!voiceData });
    } catch (error) {
      console.error('Error loading brand data:', error);
    }
  };

  const handleManualImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be less than 10MB");
      return;
    }

    setManualImage(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setManualImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    
    toast.success("Image selected!");
  };

  const uploadManualImage = async (): Promise<string> => {
    if (!manualImage) throw new Error("No image file");

    const fileExt = manualImage.name.split(".").pop();
    const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("brand-assets")
      .upload(fileName, manualImage);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from("brand-assets")
      .getPublicUrl(fileName);

    return publicUrl;
  };

  const handleManualSubmit = async () => {
    if (!selectedBrandId) {
      toast.error("Please select a brand");
      return;
    }

    if (!manualImage) {
      toast.error("Please upload an image");
      return;
    }

    if (!headline.trim()) {
      toast.error("Please add a headline");
      return;
    }

    setLoading(true);

    try {
      // Upload the manual image
      const uploadedImageUrl = await uploadManualImage();

      // Call the render function in manual mode
      const { data, error } = await supabase.functions.invoke("generate-brand-post", {
        body: {
          mode: 'manual',
          brandId: selectedBrandId,
          userId: user?.id,
          workspaceId: currentWorkspace?.id,
          mainImageUrl: uploadedImageUrl,
          headline: headline.trim(),
          body: body.trim() || null,
          ctaText: ctaText.trim() || null,
        },
      });

      if (error) throw error;

      toast.success("Content created successfully!");
      navigate(`/content/${data.contentId}`);
    } catch (error: any) {
      console.error("Error creating content:", error);
      toast.error(error.message || "Failed to create content");
    } finally {
      setLoading(false);
    }
  };

  const handleAISubmit = async () => {
    if (!selectedBrandId) {
      toast.error("Please select a brand");
      return;
    }

    if (!contentPrompt.trim()) {
      toast.error("Please describe what you want to create");
      return;
    }

    setLoading(true);

    try {
      // Call the AI generation function
      const { data, error } = await supabase.functions.invoke("generate-brand-post", {
        body: {
          mode: 'ai',
          brandId: selectedBrandId,
          userId: user?.id,
          workspaceId: currentWorkspace?.id,
          contentPrompt: contentPrompt.trim(),
        },
      });

      if (error) throw error;

      toast.success("Content generated successfully!");
      navigate(`/content/${data.contentId}`);
    } catch (error: any) {
      console.error("Error generating content:", error);
      toast.error(error.message || "Failed to generate content");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (mode === 'manual') {
      handleManualSubmit();
    } else {
      handleAISubmit();
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto animate-fade-in">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-heading font-extrabold text-foreground mb-2 flex items-center gap-2 tracking-tight">
                <Sparkles className="h-8 w-8 text-primary" />
                Create Content
              </h1>
              <p className="text-muted-foreground">Generate branded marketing visuals</p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
            <Card className="p-8">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">
                  {mode === 'ai' ? 'Generating your branded content...' : 'Creating your post...'}
                </p>
                <p className="text-sm text-muted-foreground">This may take a moment</p>
              </div>
            </Card>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Brand Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Select Brand</CardTitle>
              <CardDescription>Choose which brand this content is for</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={selectedBrandId} onValueChange={setSelectedBrandId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a brand" />
                </SelectTrigger>
                <SelectContent>
                  {brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      {brand.brand_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Brand Preview Strip */}
          {selectedBrand && (brandAssets || brandVoice) && (
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Palette className="h-5 w-5" />
                  Brand DNA Preview
                </CardTitle>
                <CardDescription className="text-xs">
                  Your content will use these brand elements
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {brandAssets?.logo_url && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Logo</p>
                      <div className="bg-background/50 rounded-lg p-4 border border-border/50 backdrop-blur-sm flex items-center justify-center h-20">
                        <img 
                          src={brandAssets.logo_url} 
                          alt="Logo" 
                          className="max-h-12 max-w-full object-contain"
                        />
                      </div>
                    </div>
                  )}
                  
                  {brandAssets?.colours && brandAssets.colours.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Brand Colors</p>
                      <div className="flex flex-wrap gap-2">
                        {brandAssets.colours.slice(0, 5).map((color, i) => (
                          <div 
                            key={i}
                            className="group relative"
                          >
                            <div 
                              className="w-12 h-12 rounded-lg border-2 border-background shadow-md transition-transform hover:scale-110" 
                              style={{ backgroundColor: color }}
                              title={color}
                            />
                            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[10px] font-mono bg-popover text-popover-foreground px-2 py-1 rounded whitespace-nowrap shadow-lg">
                                {color}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {brandAssets?.fonts && brandAssets.fonts.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Typography</p>
                      <div className="bg-background/50 rounded-lg p-3 border border-border/50 backdrop-blur-sm">
                        <p className="font-semibold text-sm text-foreground truncate" style={{ fontFamily: brandAssets.fonts[0] }}>
                          {brandAssets.fonts[0]}
                        </p>
                        {brandAssets.fonts[1] && (
                          <p className="text-xs text-muted-foreground mt-1 truncate" style={{ fontFamily: brandAssets.fonts[1] }}>
                            {brandAssets.fonts[1]}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {brandVoice?.tone && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Brand Voice</p>
                      <div className="bg-background/50 rounded-lg p-3 border border-border/50 backdrop-blur-sm">
                        <p className="text-sm font-medium text-foreground capitalize line-clamp-2">
                          {brandVoice.tone}
                        </p>
                        {brandVoice.keywords && brandVoice.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {brandVoice.keywords.slice(0, 3).map((keyword, i) => (
                              <span 
                                key={i} 
                                className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-full"
                              >
                                {keyword}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mode Toggle */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex gap-2 p-1 bg-muted rounded-lg w-fit">
                <Button
                  type="button"
                  variant={mode === 'manual' ? 'default' : 'ghost'}
                  onClick={() => setMode('manual')}
                  className="flex-1"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Manual Image
                </Button>
                <Button
                  type="button"
                  variant={mode === 'ai' ? 'default' : 'ghost'}
                  onClick={() => setMode('ai')}
                  className="flex-1"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  AI Brand Example
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-3">
                {mode === 'manual' 
                  ? 'Upload your image and add text - we\'ll compose it with your brand assets'
                  : 'AI generates a fully branded marketing visual based on your Brand DNA'
                }
              </p>
            </CardContent>
          </Card>

          {/* Manual Mode */}
          {mode === 'manual' && (
            <>
              {/* Image Upload */}
              <Card>
                <CardHeader>
                  <CardTitle>Upload Image</CardTitle>
                  <CardDescription>Your hero image for this post</CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      manualImagePreview ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleManualImageSelect}
                      className="hidden"
                      id="manual-image-upload"
                    />
                    <Label htmlFor="manual-image-upload" className="cursor-pointer">
                      {manualImagePreview ? (
                        <div>
                          <img 
                            src={manualImagePreview} 
                            alt="Preview" 
                            className="max-h-48 mx-auto mb-4 rounded"
                          />
                          <p className="font-medium text-foreground">{manualImage?.name}</p>
                          <p className="text-sm text-muted-foreground mt-1">Click to change</p>
                        </div>
                      ) : (
                        <div>
                          <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                          <p className="font-medium text-foreground">Click to upload image</p>
                          <p className="text-sm text-muted-foreground mt-1">PNG, JPG, WEBP - max 10MB</p>
                        </div>
                      )}
                    </Label>
                  </div>
                </CardContent>
              </Card>

              {/* Text Fields */}
              <Card>
                <CardHeader>
                  <CardTitle>Text Content</CardTitle>
                  <CardDescription>Add headline, body text, and call-to-action</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="headline">Headline *</Label>
                    <Input
                      id="headline"
                      placeholder="Your main headline..."
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      maxLength={80}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{headline.length}/80 characters</p>
                  </div>

                  <div>
                    <Label htmlFor="body">Body Text (optional)</Label>
                    <Textarea
                      id="body"
                      placeholder="Supporting text or description..."
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      rows={3}
                      maxLength={200}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{body.length}/200 characters</p>
                  </div>

                  <div>
                    <Label htmlFor="cta">Call-to-Action (optional)</Label>
                    <Input
                      id="cta"
                      placeholder="Learn More, Shop Now, etc."
                      value={ctaText}
                      onChange={(e) => setCtaText(e.target.value)}
                      maxLength={20}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{ctaText.length}/20 characters</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* AI Mode */}
          {mode === 'ai' && (
            <Card>
              <CardHeader>
                <CardTitle>Content Description</CardTitle>
                <CardDescription>
                  Describe what you want to create - AI will generate everything (image, text, composition)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={contentPrompt}
                  onChange={(e) => setContentPrompt(e.target.value)}
                  placeholder="E.g., Create a launch announcement for our new eco-friendly product line, featuring nature imagery and emphasizing sustainability..."
                  className="min-h-[120px]"
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-2">{contentPrompt.length}/500 characters</p>
                
                <div className="mt-4 text-xs text-muted-foreground bg-muted p-3 rounded-md">
                  <strong>AI will automatically:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Generate a hero image based on your description</li>
                    <li>Create headline, body text, and CTA matching your brand tone</li>
                    <li>Apply your brand colors and fonts</li>
                    <li>Add your logo in a consistent position</li>
                    <li>Compose everything into a polished marketing visual</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Button 
              type="submit" 
              disabled={(() => {
                const isLoading = loading;
                const noBrand = !selectedBrandId;
                const aiModeEmpty = mode === 'ai' && !contentPrompt.trim();
                const manualModeIncomplete = mode === 'manual' && (!manualImage || !headline.trim());
                
                console.log('=== BUTTON STATE DEBUG ===');
                console.log('Mode:', mode);
                console.log('Loading:', isLoading);
                console.log('Selected Brand ID:', selectedBrandId);
                console.log('Content Prompt:', contentPrompt);
                console.log('Content Prompt Length:', contentPrompt.length);
                console.log('AI Mode Empty:', aiModeEmpty);
                console.log('Manual Mode Incomplete:', manualModeIncomplete);
                console.log('Final Disabled:', isLoading || noBrand || aiModeEmpty || manualModeIncomplete);
                console.log('========================');
                
                return isLoading || noBrand || aiModeEmpty || manualModeIncomplete;
              })()}
              className="flex-1"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {mode === 'ai' ? 'Generating...' : 'Creating...'}
                </>
              ) : (
                <>
                  {mode === 'ai' ? <Sparkles className="mr-2 h-5 w-5" /> : <Upload className="mr-2 h-5 w-5" />}
                  {mode === 'ai' ? 'Generate with AI' : 'Create Post'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate("/content")} size="lg">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
