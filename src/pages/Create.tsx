import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";

interface Brand {
  id: string;
  brand_name: string;
}

export default function Create() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [requestText, setRequestText] = useState("");
  const [contentType, setContentType] = useState<"static" | "carousel" | "video">("static");

  useEffect(() => {
    if (user) {
      fetchBrands();
    }
    
    // Check if we have a suggested prompt from navigation
    if (location.state?.suggestedPrompt) {
      setRequestText(location.state.suggestedPrompt);
    }
  }, [user, location]);

  const fetchBrands = async () => {
    try {
      const { data, error } = await supabase
        .from("brands")
        .select("id, brand_name")
        .order("brand_name");

      if (error) throw error;
      setBrands(data || []);
    } catch (error: any) {
      toast.error("Error loading brands");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedBrandId || !requestText.trim()) return;

    // For video content, redirect to upload page
    if (contentType === "video") {
      navigate(`/upload-video?brandId=${selectedBrandId}&requestText=${encodeURIComponent(requestText)}`);
      return;
    }

    setLoading(true);

    try {
      // Create content request
      const { data: contentRequest, error: requestError } = await supabase
        .from("content_requests")
        .insert({
          user_id: user.id,
          brand_id: selectedBrandId,
          request_text: requestText,
          content_type: contentType,
          status: 'pending'
        })
        .select()
        .single();

      if (requestError) throw requestError;

      // Call edge function to generate content
      const { data: contentData, error: contentError } = await supabase.functions.invoke("generate-content", {
        body: {
          contentRequestId: contentRequest.id,
          brandId: selectedBrandId,
          requestText: requestText,
          contentType: contentType,
          userId: user.id,
        }
      });

      if (contentError) throw contentError;

      toast.success("Content generated successfully!");
      navigate(`/content/${contentData.contentId}`);
    } catch (error: any) {
      console.error("Error generating content:", error);
      toast.error(error.message || "Error generating content");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            Create Content
          </h1>
          <p className="text-muted-foreground">Describe what you want to create and let AI do the magic</p>
        </div>

        {loading && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <div>
                  <p className="font-semibold text-foreground">Generating your content...</p>
                  <p className="text-sm text-muted-foreground">This may take 30-60 seconds</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Content Request</CardTitle>
            <CardDescription>Tell us about the content you want to create</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="brand">Select Brand *</Label>
                <Select value={selectedBrandId} onValueChange={setSelectedBrandId} required disabled={loading}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Choose a brand" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border z-50">
                    {brands.map((brand) => (
                      <SelectItem key={brand.id} value={brand.id}>
                        {brand.brand_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {brands.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No brands yet. <button type="button" onClick={() => navigate("/brands/new")} className="text-primary hover:underline">Create your first brand</button>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contentType">Content Type *</Label>
                <RadioGroup value={contentType} onValueChange={(value: any) => setContentType(value)} disabled={loading}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="static" id="static" />
                    <Label htmlFor="static" className="cursor-pointer font-normal">Static Post</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="carousel" id="carousel" />
                    <Label htmlFor="carousel" className="cursor-pointer font-normal">Carousel</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="video" id="video" />
                    <Label htmlFor="video" className="cursor-pointer font-normal">Video</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requestText">What would you like to create? *</Label>
                <Textarea
                  id="requestText"
                  value={requestText}
                  onChange={(e) => setRequestText(e.target.value)}
                  placeholder="Example: A post about our new product launch that highlights sustainability and innovation..."
                  rows={6}
                  required
                  disabled={loading}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Describe the topic, message, or goal for your content. Be as detailed as you like!
                </p>
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading || !selectedBrandId} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Content...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Content
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/dashboard")}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}