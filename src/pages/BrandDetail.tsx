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

interface Idea {
  id: string;
  idea_text: string;
  source: string;
  created_at: string;
}

export default function BrandDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchBrandDetails();
    }
  }, [id]);

  const fetchBrandDetails = async () => {
    try {
      const [brandResult, ideasResult] = await Promise.all([
        supabase.from("brands").select("*").eq("id", id).single(),
        supabase.from("post_ideas").select("*").eq("brand_id", id).order("created_at", { ascending: false })
      ]);

      if (brandResult.error) throw brandResult.error;
      
      setBrand(brandResult.data);
      setIdeas(ideasResult.data || []);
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
      const { error } = await supabase.from("brands").delete().eq("id", id);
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
          {brand.brand_kit_json && (
            <Card>
              <CardHeader>
                <CardTitle>Brand Kit</CardTitle>
                <CardDescription>AI-generated brand profile</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{brand.brand_kit_json}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Brand Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {brand.logo_url && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Logo</p>
                  <img src={brand.logo_url} alt="Brand logo" className="max-w-xs rounded-lg" />
                </div>
              )}
              {brand.tone_of_voice && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tone of Voice</p>
                  <p>{brand.tone_of_voice}</p>
                </div>
              )}
              {brand.colours && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Colors</p>
                  <div className="flex gap-2">
                    {brand.colours.split(',').map((color, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div
                          className="w-10 h-10 rounded border"
                          style={{ backgroundColor: color.trim() }}
                        />
                        <span className="text-sm">{color.trim()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {brand.brand_story && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Story</p>
                  <p className="text-sm leading-relaxed">{brand.brand_story}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Ideas</CardTitle>
                  <CardDescription>Content ideas for this brand</CardDescription>
                </div>
                <Button size="sm" onClick={() => navigate("/ideas/new", { state: { brandId: id } })}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Idea
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {ideas.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No ideas yet. Add your first idea!</p>
              ) : (
                <div className="space-y-3">
                  {ideas.map((idea) => (
                    <div key={idea.id} className="p-4 border rounded-lg">
                      <p className="text-sm">{idea.idea_text}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Source: {idea.source} • {new Date(idea.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}