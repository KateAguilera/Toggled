import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Trash2, Plus } from "lucide-react";

interface Brand {
  id: string;
  brand_name: string;
  logo_url: string;
  colours: string;
  tone_of_voice: string;
  brand_story: string;
  brand_kit_json: string;
  brand_images: string;
}

export default function BrandDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchBrandDetails();
    }
  }, [id]);

  const fetchBrandDetails = async () => {
    try {
      const { data: brandData, error: brandError } = await supabase
        .from("brands")
        .select("*")
        .eq("id", id)
        .single();

      if (brandError) throw brandError;
      
      setBrand(brandData);
    } catch (error: any) {
      toast.error("Error loading brand details");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this brand?")) return;

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Not authenticated');

      const { error } = await supabase.from("brands").delete().eq("id", id).eq("user_id", authUser.id);
      if (error) throw error;
      
      toast.success("Brand deleted successfully");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error("Error deleting brand");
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

  return (
    <AppLayout>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">{brand.brand_name}</h1>
            <p className="text-muted-foreground">Brand details and ideas</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex gap-4">
            <Button onClick={() => navigate(`/brands/${id}/kit`)} className="flex-1">
              View Brand Kit & DNA
            </Button>
            <Button onClick={() => navigate("/create")} variant="outline" className="flex-1">
              <Plus className="h-4 w-4 mr-2" />
              Create Content
            </Button>
          </div>

          {/* Brand Overview Card */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {brand.logo_url && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-3">Logo</p>
                  <div className="bg-muted/30 rounded-lg p-4 inline-block">
                    <img 
                      src={brand.logo_url} 
                      alt="Brand logo" 
                      className="max-h-24 w-auto"
                    />
                  </div>
                </div>
              )}

              {brand.colours && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Brand Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {brand.colours.split(',').map((color, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div
                          className="w-10 h-10 rounded border shadow-sm"
                          style={{ backgroundColor: color.trim() }}
                        />
                        <span className="text-sm font-mono">{color.trim()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {brand.tone_of_voice && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Tone of Voice</p>
                  <p className="text-foreground">{brand.tone_of_voice}</p>
                </div>
              )}

              {brand.brand_story && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Brand Story</p>
                  <p className="text-foreground leading-relaxed">{brand.brand_story}</p>
                </div>
              )}

              {brand.brand_images && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-3">Brand Images</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {brand.brand_images.split(',').map((imageUrl, idx) => (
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

        </div>
      </div>
    </AppLayout>
  );
}