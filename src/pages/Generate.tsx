import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Brand {
  id: string;
  brand_name: string;
  brand_dna: string;
  brand_tone: string;
}

interface Idea {
  id: string;
  idea_text: string;
}

export default function Generate() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedIdeaId, setSelectedIdeaId] = useState("");
  const [extraInstructions, setExtraInstructions] = useState("");

  useEffect(() => {
    if (user) {
      fetchBrands();
    }
  }, [user]);

  useEffect(() => {
    if (selectedBrandId) {
      fetchIdeas(selectedBrandId);
    } else {
      setIdeas([]);
      setSelectedIdeaId("");
    }
  }, [selectedBrandId]);

  const fetchBrands = async () => {
    try {
      const { data, error } = await supabase
        .from("brands")
        .select("id, brand_name, brand_dna, brand_tone")
        .order("brand_name");

      if (error) throw error;
      setBrands(data || []);
    } catch (error: any) {
      toast.error("Error loading brands");
    }
  };

  const fetchIdeas = async (brandId: string) => {
    try {
      const { data, error } = await supabase
        .from("ideas")
        .select("id, idea_text")
        .eq("brand_id", brandId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setIdeas(data || []);
    } catch (error: any) {
      toast.error("Error loading ideas");
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedBrandId || !selectedIdeaId) return;

    setLoading(true);

    try {
      // Create content request
      const { data: request, error: requestError } = await supabase
        .from("content_requests")
        .insert({
          user_id: user.id,
          brand_id: selectedBrandId,
          idea_id: selectedIdeaId,
          extra_instructions: extraInstructions,
          status: "Processing",
        })
        .select()
        .single();

      if (requestError) throw requestError;

      // Get brand and idea data
      const brand = brands.find(b => b.id === selectedBrandId);
      const idea = ideas.find(i => i.id === selectedIdeaId);

      if (!brand || !idea) throw new Error("Brand or idea not found");

      // Call edge function to generate content
      const { data: contentData, error: contentError } = await supabase.functions.invoke("generate-content", {
        body: {
          brandDNA: brand.brand_dna,
          brandTone: brand.brand_tone,
          ideaText: idea.idea_text,
          extraInstructions: extraInstructions,
        }
      });

      if (contentError) throw contentError;

      // Save generated content
      const { error: saveError } = await supabase
        .from("generated_content")
        .insert({
          user_id: user.id,
          brand_id: selectedBrandId,
          idea_id: selectedIdeaId,
          content_request_id: request.id,
          caption: contentData.caption,
          hashtags: contentData.hashtags,
          cta: contentData.cta,
          image_prompt: contentData.imagePrompt,
        });

      if (saveError) throw saveError;

      // Update request status
      await supabase
        .from("content_requests")
        .update({ status: "Done" })
        .eq("id", request.id);

      toast.success("Content generated successfully!");
      navigate("/content");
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Generate Content</h1>
          <p className="text-muted-foreground">Create AI-powered content for your brand</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Content Generator</CardTitle>
            <CardDescription>Select a brand and idea to generate content</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand *</Label>
                <Select value={selectedBrandId} onValueChange={setSelectedBrandId} required>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="idea">Idea *</Label>
                <Select 
                  value={selectedIdeaId} 
                  onValueChange={setSelectedIdeaId} 
                  required 
                  disabled={!selectedBrandId || ideas.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={ideas.length === 0 ? "No ideas available" : "Select an idea"} />
                  </SelectTrigger>
                  <SelectContent>
                    {ideas.map((idea) => (
                      <SelectItem key={idea.id} value={idea.id}>
                        {idea.idea_text.substring(0, 60)}...
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="extraInstructions">Additional Instructions (Optional)</Label>
                <Textarea
                  id="extraInstructions"
                  value={extraInstructions}
                  onChange={(e) => setExtraInstructions(e.target.value)}
                  placeholder="Any specific requirements or style preferences..."
                  rows={4}
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading || !selectedBrandId || !selectedIdeaId} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Content...
                    </>
                  ) : (
                    "Generate Content"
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
