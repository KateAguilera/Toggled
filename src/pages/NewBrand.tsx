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
import { Loader2, Upload, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";

export default function NewBrand() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    brandName: "",
    colours: "",
    toneOfVoice: "",
    brandStory: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [brandImageFiles, setBrandImageFiles] = useState<File[]>([]);
  const [brandImagePreviews, setBrandImagePreviews] = useState<string[]>([]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBrandImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setBrandImageFiles(prev => [...prev, ...files]);
      
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setBrandImagePreviews(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeBrandImage = (index: number) => {
    setBrandImageFiles(prev => prev.filter((_, i) => i !== index));
    setBrandImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFile = async (file: File, path: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${path}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('brand-assets')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('brand-assets')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);

    try {
      // Upload logo if provided
      let logoUrl = "";
      if (logoFile) {
        logoUrl = await uploadFile(logoFile, 'logos');
      }

      // Upload brand images if provided
      let brandImagesUrls: string[] = [];
      if (brandImageFiles.length > 0) {
        brandImagesUrls = await Promise.all(
          brandImageFiles.map(file => uploadFile(file, 'brand-images'))
        );
      }

      // Insert brand first
      const { data: brand, error: brandError } = await supabase
        .from("brands")
        .insert({
          user_id: user.id,
          brand_name: formData.brandName,
          logo_url: logoUrl,
          brand_story: formData.brandStory,
          tone_of_voice: formData.toneOfVoice,
          colours: formData.colours,
          brand_images: brandImagesUrls.join(','),
        })
        .select()
        .single();

      if (brandError) throw brandError;

      // Build structured object for AI
      const brandData = {
        brandName: formData.brandName,
        logoUrl,
        colours: formData.colours,
        toneOfVoice: formData.toneOfVoice,
        brandStory: formData.brandStory,
        brandImages: brandImagesUrls,
      };

      // Call edge function to generate brand DNA
      const { error: dnaError } = await supabase.functions.invoke("generate-brand-dna", {
        body: {
          brandId: brand.id,
          ...brandData,
        }
      });

      if (dnaError) {
        console.error('Error generating brand DNA:', dnaError);
        toast.error("Brand created but DNA generation failed");
      }

      toast.success("Brand created successfully!");
      navigate(`/brands/${brand.id}/kit`);
    } catch (error: any) {
      console.error("Error creating brand:", error);
      toast.error(error.message || "Error creating brand");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <PageShell variant="narrow">
        <div className="mb-8">
          <h1 className="text-2xl font-heading font-bold text-foreground">Create Brand</h1>
          <p className="text-muted-foreground">Tell us about your brand and we'll generate a unique Brand DNA.</p>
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
                <Label htmlFor="logo">Brand Logo</Label>
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('logo')?.click()}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {logoFile ? 'Change Logo' : 'Upload Logo'}
                  </Button>
                  <input
                    id="logo"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </div>
                {logoPreview && (
                  <div className="mt-2 relative w-32 h-32 border rounded-lg overflow-hidden">
                    <img src={logoPreview} alt="Logo preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="colours">Brand Colors *</Label>
                <Input
                  id="colours"
                  value={formData.colours}
                  onChange={(e) => setFormData({ ...formData, colours: e.target.value })}
                  placeholder="e.g., #FF0000, #00FF00, #0000FF"
                  required
                />
                <p className="text-xs text-muted-foreground">Enter comma-separated hex color codes</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="toneOfVoice">Tone of Voice *</Label>
                <Input
                  id="toneOfVoice"
                  value={formData.toneOfVoice}
                  onChange={(e) => setFormData({ ...formData, toneOfVoice: e.target.value })}
                  placeholder="e.g., Professional, Casual, Playful"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandStory">Brand Story *</Label>
                <Textarea
                  id="brandStory"
                  value={formData.brandStory}
                  onChange={(e) => setFormData({ ...formData, brandStory: e.target.value })}
                  placeholder="Tell us about your brand's story, mission, and values..."
                  rows={6}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandImages">Brand Images</Label>
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('brandImages')?.click()}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Brand Images
                  </Button>
                  <input
                    id="brandImages"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleBrandImagesUpload}
                    className="hidden"
                  />
                </div>
                {brandImagePreviews.length > 0 && (
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {brandImagePreviews.map((preview, index) => (
                      <div key={index} className="relative aspect-square border rounded-lg overflow-hidden group">
                        <img src={preview} alt={`Brand image ${index + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeBrandImage(index)}
                          className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Brand...
                    </>
                  ) : (
                    "Create Brand & Generate DNA"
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
      </PageShell>
    </AppLayout>
  );
}