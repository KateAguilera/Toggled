import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Sparkles } from "lucide-react";
import { PageShell } from "@/components/PageShell";

interface Brand {
  id: string;
  brand_name: string;
  logo_url: string;
  colours: string;
  tone_of_voice: string;
  brand_story: string;
  brand_images: string;
  brand_kit_json: string;
}

export default function BrandKit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchBrand();
    }
  }, [id]);

  const fetchBrand = async () => {
    try {
      const { data, error } = await supabase
        .from("brands")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setBrand(data);
    } catch (error: any) {
      toast.error("Error loading brand");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!brand) return null;

  const brandImages = brand.brand_images ? brand.brand_images.split(',') : [];

  return (
    <AppLayout>
      <PageShell>
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/brands/${id}`)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Brand
          </Button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-heading font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-primary" />
                Brand Kit: {brand.brand_name}
              </h1>
              <p className="text-muted-foreground">Your AI-generated brand DNA and guidelines</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Brand DNA Section */}
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Brand DNA
              </CardTitle>
              <CardDescription>AI-generated brand essence and guidelines</CardDescription>
            </CardHeader>
            <CardContent>
              {brand.brand_kit_json ? (
                <div className="prose prose-sm max-w-none">
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                    {brand.brand_kit_json}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Generating your brand DNA...
                </div>
              )}
            </CardContent>
          </Card>

          {/* Brand Overview */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {brand.logo_url && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Logo</h3>
                  <div className="bg-muted/30 rounded-lg p-6 inline-block">
                    <img 
                      src={brand.logo_url} 
                      alt={`${brand.brand_name} logo`} 
                      className="max-h-32 w-auto"
                    />
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold mb-2">Brand Colors</h3>
                <div className="flex flex-wrap gap-3">
                  {brand.colours.split(',').map((color, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div
                        className="w-12 h-12 rounded-lg border-2 border-border shadow-sm"
                        style={{ backgroundColor: color.trim() }}
                      />
                      <span className="text-sm font-mono">{color.trim()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Tone of Voice</h3>
                <p className="text-foreground">{brand.tone_of_voice}</p>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Brand Story</h3>
                <p className="text-foreground leading-relaxed">{brand.brand_story}</p>
              </div>

              {brandImages.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Brand Images</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {brandImages.map((imageUrl, idx) => (
                      <div key={idx} className="aspect-square rounded-lg overflow-hidden border">
                        <img 
                          src={imageUrl.trim()} 
                          alt={`Brand image ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button onClick={() => navigate(`/brands/${id}`)} variant="outline" className="flex-1">
              View Full Brand Details
            </Button>
            <Button onClick={() => navigate("/create")} className="flex-1">
              Start Creating Content
            </Button>
          </div>
        </div>
      </PageShell>
    </AppLayout>
  );
}