import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, FileText, Calendar, Loader2, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";

interface GeneratedContent {
  id: string;
  headline: string;
  caption: string;
  created_at: string;
}

interface Stats {
  totalContent: number;
  scheduledPosts: number;
  recentContent: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const [recentContent, setRecentContent] = useState<GeneratedContent[]>([]);
  const [stats, setStats] = useState<Stats>({ totalContent: 0, scheduledPosts: 0, recentContent: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && currentWorkspace) {
      fetchDashboardData();
    }
  }, [user, currentWorkspace]);

  const fetchDashboardData = async () => {
    if (!currentWorkspace) return;

    try {
      // Fetch recent content
      const { data: contentData, error: contentError } = await supabase
        .from("generated_content")
        .select("id, headline, caption, created_at")
        .eq("workspace_id", currentWorkspace.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (contentError) throw contentError;
      setRecentContent(contentData || []);

      // Fetch stats
      const [totalContentResult, scheduledResult] = await Promise.all([
        supabase
          .from("generated_content")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", currentWorkspace.id),
        supabase
          .from("scheduled_posts")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", currentWorkspace.id)
          .eq("status", "scheduled")
      ]);

      setStats({
        totalContent: totalContentResult.count || 0,
        scheduledPosts: scheduledResult.count || 0,
        recentContent: contentData?.length || 0
      });
    } catch (error: any) {
      console.error("Dashboard error:", error);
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
          <p className="text-muted-foreground">Welcome back! Here's your content overview.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Content</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalContent}</div>
              <p className="text-xs text-muted-foreground">Content pieces created</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Scheduled Posts</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.scheduledPosts}</div>
              <p className="text-xs text-muted-foreground">Posts ready to publish</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.recentContent}</div>
              <p className="text-xs text-muted-foreground">New content this week</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/create")}>
              <CardHeader>
                <Sparkles className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Create Content</CardTitle>
                <CardDescription>Generate new AI-powered content</CardDescription>
              </CardHeader>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/content")}>
              <CardHeader>
                <FileText className="h-8 w-8 text-primary mb-2" />
                <CardTitle>View Content</CardTitle>
                <CardDescription>Browse your content library</CardDescription>
              </CardHeader>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/calendar")}>
              <CardHeader>
                <Calendar className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Calendar</CardTitle>
                <CardDescription>Schedule and manage posts</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        {/* Recent Content */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Recent Content</h2>
            <Button onClick={() => navigate("/content")} variant="outline" size="sm">
              View All
            </Button>
          </div>

          {recentContent.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No content yet. Start creating!</p>
                <Button onClick={() => navigate("/create")}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Create Your First Content
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recentContent.map((content) => (
                <Card
                  key={content.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => navigate(`/content/${content.id}`)}
                >
                  <CardHeader>
                    <CardTitle className="text-base line-clamp-2">
                      {content.headline || "Untitled"}
                    </CardTitle>
                    <CardDescription className="line-clamp-2">
                      {content.caption}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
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
