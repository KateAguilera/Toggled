import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Brand {
  id: string;
  brand_name: string;
  tone_of_voice: string;
  colours: string;
  created_at: string;
}

interface GeneratedContent {
  id: string;
  headline: string;
  caption: string;
  created_at: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [recentContent, setRecentContent] = useState<GeneratedContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const [brandsResult, contentResult] = await Promise.all([
        supabase
          .from("brands")
          .select("id, brand_name, tone_of_voice, colours, created_at")
          .order("created_at", { ascending: false })
          .limit(4),
        supabase
          .from("generated_content")
          .select("id, headline, caption, created_at")
          .order("created_at", { ascending: false })
          .limit(3)
      ]);

      if (brandsResult.error) throw brandsResult.error;
      if (contentResult.error) throw contentResult.error;

      setBrands(brandsResult.data || []);
      setRecentContent(contentResult.data || []);
    } catch (error: any) {
      toast.error("Error loading dashboard data");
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

  return (
    <AppLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening with your content.</p>
        </div>

        {/* Brands Section */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Your Brands</h2>
            <Button onClick={() => navigate("/brands/new")} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Create Brand
            </Button>
          </div>
          
          {brands.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">No brands yet. Create your first brand to get started!</p>
                <Button onClick={() => navigate("/brands/new")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Brand
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {brands.map((brand) => (
                <Card key={brand.id} className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate(`/brands/${brand.id}`)}>
                  <CardHeader>
                    <CardTitle className="text-lg">{brand.brand_name}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {brand.tone_of_voice && `Tone: ${brand.tone_of_voice}`}
                    </CardDescription>
                  </CardHeader>
                  {brand.colours && (
                    <CardContent>
                      <div className="flex gap-2">
                        {brand.colours.split(',').slice(0, 3).map((color, idx) => (
                          <div
                            key={idx}
                            className="w-8 h-8 rounded-full border"
                            style={{ backgroundColor: color.trim() }}
                          />
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Recent Content Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Recent Content</h2>
            <Button variant="outline" size="sm" onClick={() => navigate("/content")}>
              View All
            </Button>
          </div>
          
          {recentContent.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">No content generated yet.</p>
                <Button onClick={() => navigate("/generate")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Content
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {recentContent.map((content) => (
                <Card key={content.id}>
                  <CardContent className="pt-6">
                    {content.headline && <h3 className="font-semibold mb-2">{content.headline}</h3>}
                    <p className="text-sm line-clamp-2">{content.caption}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(content.created_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}