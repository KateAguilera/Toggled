import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function NewBrand() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    brandName: "",
    websiteUrl: "",
    brandColours: "",
    brandTone: "",
    brandStory: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);

    try {
      // Call edge function to generate brand DNA
      const { data: dnaData, error: dnaError } = await supabase.functions.invoke("generate-brand-dna", {
        body: {
          brandName: formData.brandName,
          websiteUrl: formData.websiteUrl,
          brandColours: formData.brandColours,
          brandTone: formData.brandTone,
          brandStory: formData.brandStory,
        }
      });

      if (dnaError) throw dnaError;

      // Insert brand with generated DNA
      const { data: brand, error: brandError } = await supabase
        .from("brands")
        .insert({
          user_id: user.id,
          brand_name: formData.brandName,
          website_url: formData.websiteUrl,
          brand_colours: formData.brandColours,
          brand_tone: formData.brandTone,
          brand_story: formData.brandStory,
          brand_dna: dnaData.brandDNA,
        })
        .select()
        .single();

      if (brandError) throw brandError;

      toast.success("Brand created successfully!");
      navigate(`/brands/${brand.id}`);
    } catch (error: any) {
      console.error("Error creating brand:", error);
      toast.error(error.message || "Error creating brand");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Create Brand</h1>
          <p className="text-muted-foreground">Tell us about your brand and we'll generate a unique DNA profile.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Brand Information</CardTitle>
            <CardDescription>Fill in the details about your brand</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="brandName">Brand Name *</Label>
                <Input
                  id="brandName"
                  value={formData.brandName}
                  onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
                  placeholder="Your Brand Name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="websiteUrl">Website URL</Label>
                <Input
                  id="websiteUrl"
                  type="url"
                  value={formData.websiteUrl}
                  onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                  placeholder="https://yourbrand.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandColours">Brand Colors</Label>
                <Input
                  id="brandColours"
                  value={formData.brandColours}
                  onChange={(e) => setFormData({ ...formData, brandColours: e.target.value })}
                  placeholder="e.g., #FF0000, #00FF00, #0000FF"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandTone">Brand Tone</Label>
                <Input
                  id="brandTone"
                  value={formData.brandTone}
                  onChange={(e) => setFormData({ ...formData, brandTone: e.target.value })}
                  placeholder="e.g., Professional, Casual, Playful"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandStory">Brand Story</Label>
                <Textarea
                  id="brandStory"
                  value={formData.brandStory}
                  onChange={(e) => setFormData({ ...formData, brandStory: e.target.value })}
                  placeholder="Tell us about your brand's story, mission, and values..."
                  rows={6}
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Brand...
                    </>
                  ) : (
                    "Create Brand"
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
