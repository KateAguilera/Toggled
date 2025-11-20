import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Idea {
  id: string;
  idea_text: string;
  source: string;
  created_at: string;
  brands: {
    brand_name: string;
  };
}

export default function Ideas() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchIdeas();
    }
  }, [user]);

  const fetchIdeas = async () => {
    try {
      const { data, error } = await supabase
        .from("post_ideas")
        .select(`
          id,
          idea_text,
          source,
          created_at,
          brands (
            brand_name
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setIdeas(data || []);
    } catch (error: any) {
      toast.error("Error loading ideas");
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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Ideas</h1>
            <p className="text-muted-foreground">Manage your content ideas</p>
          </div>
          <Button onClick={() => navigate("/ideas/new")}>
            <Plus className="h-4 w-4 mr-2" />
            Add Idea
          </Button>
        </div>

        {ideas.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No ideas yet. Create your first idea!</p>
              <Button onClick={() => navigate("/ideas/new")}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Idea
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ideas.map((idea) => (
              <Card key={idea.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">
                    {idea.brands?.brand_name || "Unknown Brand"}
                  </CardTitle>
                  <CardDescription className="text-base text-foreground font-normal line-clamp-3">
                    {idea.idea_text}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {idea.source} • {new Date(idea.created_at).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}