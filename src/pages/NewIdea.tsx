import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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

interface Brand {
  id: string;
  brand_name: string;
}

export default function NewIdea() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>(location.state?.brandId || "");
  const [ideaText, setIdeaText] = useState("");

  useEffect(() => {
    if (user) {
      fetchBrands();
    }
  }, [user]);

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
    if (!user || !selectedBrandId) return;

    setLoading(true);

    try {
      const { error } = await supabase.from("post_ideas").insert({
        user_id: user.id,
        brand_id: selectedBrandId,
        idea_text: ideaText,
        source: 'user',
      });

      if (error) throw error;

      toast.success("Idea added successfully!");
      navigate("/ideas");
    } catch (error: any) {
      toast.error("Error adding idea");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Add Idea</h1>
          <p className="text-muted-foreground">Add a new content idea for your brand</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>New Idea</CardTitle>
            <CardDescription>Describe your content idea</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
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
                <Label htmlFor="ideaText">Idea *</Label>
                <Textarea
                  id="ideaText"
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder="Describe your content idea..."
                  rows={6}
                  required
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading || !selectedBrandId} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Adding Idea...
                    </>
                  ) : (
                    "Add Idea"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/ideas")}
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