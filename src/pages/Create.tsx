import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VisualTemplateEditor, TemplateRenderData } from "@/components/VisualTemplateEditor";
import { TemplateSelectionDialog } from "@/components/TemplateSelectionDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import { Loader2, Sparkles, Upload, Image, Film, Layers, LayoutTemplate } from "lucide-react";

interface Brand {
  id: string;
  brand_name: string;
  logo_url?: string;
}

interface VisualTemplate {
  id: string;
  name: string;
  category: string;
  layout: any;
}

export default function Create() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [contentType, setContentType] = useState<"static" | "carousel" | "video">("static");
  const [requestText, setRequestText] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [templateName, setTemplateName] = useState<string | null>(null);
  const [visualTemplate, setVisualTemplate] = useState<VisualTemplate | null>(null);
  const [useVisualEditor, setUseVisualEditor] = useState(false);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);

  useEffect(() => {
    if (user) {
      fetchBrands();
    }
    // Pre-fill from visual template
    if (location.state?.visualTemplate) {
      setVisualTemplate(location.state.visualTemplate);
      setUseVisualEditor(true);
      setContentType("static");
    }
    // Pre-fill from AI template or suggestions
    else if (location.state?.templatePrompt) {
      setRequestText(location.state.templatePrompt);
      setTemplateName(location.state.templateName || null);
      if (location.state.contentType) {
        setContentType(location.state.contentType);
      }
    } else if (location.state?.suggestedPrompt) {
      setRequestText(location.state.suggestedPrompt);
    }
  }, [user, location.state]);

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

  useEffect(() => {
    if (selectedBrandId) {
      const brand = brands.find(b => b.id === selectedBrandId);
      setSelectedBrand(brand || null);
    }
  }, [selectedBrandId, brands]);

  const handleVisualTemplateRender = async (renderData: TemplateRenderData) => {
    if (!selectedBrandId) {
      toast.error("Please select a brand first");
      return;
    }

    setLoading(true);
    try {
      // Call render function
      const { data, error } = await supabase.functions.invoke("render-template", {
        body: {
          ...renderData,
          userId: user?.id,
          brandId: selectedBrandId,
          workspaceId: currentWorkspace?.id,
        },
      });

      if (error) throw error;

      console.log("Render result:", data);

      if (data.contentId) {
        if (data.generatedImages && Object.keys(data.generatedImages).length > 0) {
          const generatedCount = Object.keys(data.generatedImages).length;
          toast.success(`Content created with ${generatedCount} AI-generated image${generatedCount > 1 ? 's' : ''}!`);
        } else {
          toast.success("Content created successfully!");
        }
        
        // Navigate to the created content
        navigate(`/content/${data.contentId}`);
      } else {
        toast.success("Template rendered successfully!");
        navigate("/content");
      }
    } catch (error: any) {
      console.error("Error rendering template:", error);
      toast.error(error.message || "Failed to render template");
    } finally {
      setLoading(false);
    }
  };

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      toast.error("Please select a video file");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      toast.error("Video must be less than 100MB");
      return;
    }

    setVideoFile(file);
    toast.success("Video selected!");
  };

  const uploadVideo = async (brandId: string): Promise<string> => {
    if (!videoFile) throw new Error("No video file");

    setUploading(true);
    try {
      const fileExt = videoFile.name.split(".").pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(fileName, videoFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("videos")
        .getPublicUrl(fileName);

      // Save to video_content table
      const { data: videoData, error: insertError } = await supabase
        .from("video_content")
        .insert({
          user_id: user?.id,
          brand_id: brandId,
          file_url: publicUrl,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      return videoData.id;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedBrandId) {
      toast.error("Please select a brand");
      return;
    }

    if (!requestText.trim() && contentType !== "video") {
      toast.error("Please describe what you want to create");
      return;
    }

    if (contentType === "video" && !videoFile) {
      toast.error("Please upload a video file");
      return;
    }

    setLoading(true);

    try {
      if (contentType === "video") {
        // Upload video
        const videoContentId = await uploadVideo(selectedBrandId);

        // Trigger AI enhancement
        const { error: functionError } = await supabase.functions.invoke("enhance-video", {
          body: {
            videoContentId,
            brandId: selectedBrandId,
            requestText: requestText.trim() || "Enhance this video",
            userId: user?.id,
          },
        });

        if (functionError) throw functionError;

        toast.success("Video uploaded! AI is enhancing it...");
        navigate(`/video-content/${videoContentId}`);
      } else {
        // Create content request
        const { data: requestData, error: requestError } = await supabase
          .from("content_requests")
          .insert({
            user_id: user?.id,
            brand_id: selectedBrandId,
            content_type: contentType,
            request_text: requestText,
            status: "pending",
          })
          .select()
          .single();

        if (requestError) throw requestError;

        toast.success("Request submitted! Generating content...");

        // Invoke edge function
        const { data: contentData, error: functionError } = await supabase.functions.invoke("generate-content", {
          body: {
            contentRequestId: requestData.id,
            brandId: selectedBrandId,
            requestText,
            contentType,
            userId: user?.id,
          },
        });

        if (functionError) throw functionError;

        toast.success("Content generated successfully!");
        navigate(`/content/${contentData.contentId}`);
      }
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to create content");
    } finally {
      setLoading(false);
    }
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "static": return <Image className="h-5 w-5" />;
      case "carousel": return <Layers className="h-5 w-5" />;
      case "video": return <Film className="h-5 w-5" />;
      default: return <Image className="h-5 w-5" />;
    }
  };

  const handleSelectTemplate = (template: VisualTemplate) => {
    setVisualTemplate(template);
    setUseVisualEditor(true);
    setContentType("static");
  };

  return (
    <>
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto animate-fade-in">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-heading font-extrabold text-foreground mb-2 flex items-center gap-2 tracking-tight">
                <Sparkles className="h-8 w-8 text-primary" />
                Create Content
              </h1>
              <p className="text-muted-foreground">Generate AI-powered social media content for your brand</p>
            </div>
            {templateName && (
              <Badge variant="secondary" className="text-sm px-4 py-2">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Using: {templateName}
              </Badge>
            )}
            {visualTemplate && (
              <Badge variant="secondary" className="text-sm px-4 py-2">
                <LayoutTemplate className="h-3.5 w-3.5 mr-1.5" />
                Layout: {visualTemplate.name}
              </Badge>
            )}
          </div>
        </div>

        {loading && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
            <Card className="p-8">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">
                  {uploading ? "Uploading video..." : "Generating content..."}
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

          {/* Visual Template Editor */}
          {useVisualEditor && visualTemplate && selectedBrand && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUseVisualEditor(false)}
                className="mb-4"
              >
                Switch to AI Generation
              </Button>
              <VisualTemplateEditor
                layout={visualTemplate.layout}
                logoUrl={selectedBrand.logo_url}
                onRender={handleVisualTemplateRender}
              />
            </>
          )}

          {/* AI Generation Flow (only show if not using visual editor) */}
          {!useVisualEditor && (
            <>
              {/* Template Selection Button */}
              <div className="mb-4">
                <Button
                  type="button"
                  onClick={() => setShowTemplateDialog(true)}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  <LayoutTemplate className="h-5 w-5 mr-2" />
                  Select Visual Template
                </Button>
              </div>

              {/* Content Type */}
              <Card>
                <CardHeader>
                  <CardTitle>Content Type</CardTitle>
                  <CardDescription>Select the type of content to generate</CardDescription>
                </CardHeader>
                <CardContent>
              <RadioGroup value={contentType} onValueChange={(v) => setContentType(v as any)}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Label
                    htmlFor="static"
                    className={`flex flex-col items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                      contentType === "static" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <RadioGroupItem value="static" id="static" className="sr-only" />
                    <Image className="h-8 w-8" />
                    <div className="text-center">
                      <p className="font-medium">Static Post</p>
                      <p className="text-xs text-muted-foreground">Single image + caption</p>
                    </div>
                  </Label>

                  <Label
                    htmlFor="carousel"
                    className={`flex flex-col items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                      contentType === "carousel" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <RadioGroupItem value="carousel" id="carousel" className="sr-only" />
                    <Layers className="h-8 w-8" />
                    <div className="text-center">
                      <p className="font-medium">Carousel</p>
                      <p className="text-xs text-muted-foreground">Multiple slides</p>
                    </div>
                  </Label>

                  <Label
                    htmlFor="video"
                    className={`flex flex-col items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                      contentType === "video" ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <RadioGroupItem value="video" id="video" className="sr-only" />
                    <Film className="h-8 w-8" />
                    <div className="text-center">
                      <p className="font-medium">Video</p>
                      <p className="text-xs text-muted-foreground">Upload & enhance</p>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Video Upload (if video type selected) */}
          {contentType === "video" && (
            <Card>
              <CardHeader>
                <CardTitle>Upload Video</CardTitle>
                <CardDescription>Select an MP4 video file (max 100MB)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      videoFile ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <Input
                      type="file"
                      accept="video/mp4,video/quicktime"
                      onChange={handleVideoSelect}
                      className="hidden"
                      id="video-upload"
                    />
                    <Label htmlFor="video-upload" className="cursor-pointer">
                      <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      {videoFile ? (
                        <div>
                          <p className="font-medium text-foreground">{videoFile.name}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {(videoFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium text-foreground">Click to upload video</p>
                          <p className="text-sm text-muted-foreground mt-1">MP4 or MOV, max 100MB</p>
                        </div>
                      )}
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Content Instructions</CardTitle>
              <CardDescription>
                {contentType === "video"
                  ? "Describe what you want the AI to emphasize (optional)"
                  : "Describe what you want to create, or let AI use your Brand DNA"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder={
                  contentType === "video"
                    ? "E.g., Focus on the product features, add energetic music suggestions..."
                    : "E.g., Create a post about our new product launch highlighting sustainability..."
                }
                className="min-h-[120px]"
              />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  {getContentTypeIcon(contentType)}
                  <span className="ml-2">Generate Content</span>
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate("/content")}>
              Cancel
            </Button>
          </div>
            </>
          )}
        </form>
      </div>
    </AppLayout>

    <TemplateSelectionDialog
      open={showTemplateDialog}
      onOpenChange={setShowTemplateDialog}
      onSelectTemplate={handleSelectTemplate}
    />
    </>
  );
}
