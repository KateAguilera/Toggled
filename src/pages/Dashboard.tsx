import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Calendar, Loader2, TrendingUp, Users, Eye, ThumbsUp, Linkedin, ArrowRight, Lightbulb, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";

interface LinkedInAnalytics {
  connected: boolean;
  profile?: {
    name: string;
    email: string;
    picture: string | null;
  };
  metrics?: {
    followers: string | number;
    impressions: string | number;
    reactions: string | number;
    engagementRate: string | number;
  };
  limitedAccess?: boolean;
  message?: string;
}

interface ScheduledPost {
  id: string;
  scheduled_date: string;
  scheduled_time: string;
  platform: string;
  content_type: string;
  generated_content?: {
    headline: string;
    caption: string;
  };
  video_content?: {
    ai_hook: string;
    ai_caption: string;
  };
}

interface PostSuggestion {
  title: string;
  description: string;
  hook: string;
  category: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const [linkedInAnalytics, setLinkedInAnalytics] = useState<LinkedInAnalytics | null>(null);
  const [upcomingPosts, setUpcomingPosts] = useState<ScheduledPost[]>([]);
  const [suggestions, setSuggestions] = useState<PostSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    if (user && currentWorkspace) {
      fetchDashboardData();
    }
  }, [user, currentWorkspace]);

  const fetchDashboardData = async () => {
    if (!currentWorkspace) return;

    try {
      // Fetch LinkedIn analytics
      fetchLinkedInAnalytics();

      // Fetch upcoming scheduled posts
      const { data: postsData, error: postsError } = await supabase
        .from("scheduled_posts")
        .select(`
          *,
          generated_content (headline, caption),
          video_content (ai_hook, ai_caption)
        `)
        .eq("workspace_id", currentWorkspace.id)
        .eq("status", "scheduled")
        .order("scheduled_date", { ascending: true })
        .order("scheduled_time", { ascending: true })
        .limit(5);

      if (postsError) throw postsError;
      setUpcomingPosts(postsData || []);

      // Fetch AI suggestions
      fetchPostSuggestions();

    } catch (error: any) {
      console.error("Dashboard error:", error);
      toast.error("Error loading dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const fetchLinkedInAnalytics = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('linkedin-analytics');
      
      if (error) throw error;
      setLinkedInAnalytics(data);
    } catch (error: any) {
      console.error("LinkedIn analytics error:", error);
      setLinkedInAnalytics({ connected: false });
    }
  };

  const fetchPostSuggestions = async () => {
    if (!currentWorkspace) return;
    
    setLoadingSuggestions(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-post-suggestions', {
        body: { workspace_id: currentWorkspace.id }
      });
      
      if (error) throw error;
      setSuggestions(data?.suggestions || []);
    } catch (error: any) {
      console.error("Suggestions error:", error);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const generateContentFromSuggestion = (suggestion: PostSuggestion) => {
    navigate('/create', { 
      state: { 
        suggestedPrompt: `Create a LinkedIn post about: ${suggestion.title}. ${suggestion.description}. Start with: ${suggestion.hook}` 
      }
    });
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
      <div className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Your LinkedIn content hub</p>
        </div>

        {/* LinkedIn Analytics Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Linkedin className="h-5 w-5 text-[#0A66C2]" />
            <h2 className="text-xl font-semibold">LinkedIn Analytics</h2>
          </div>

          {!linkedInAnalytics?.connected ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Linkedin className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">Connect your LinkedIn account to see analytics</p>
                <Button onClick={() => navigate('/settings')}>
                  Connect LinkedIn
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Profile</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold">{linkedInAnalytics.profile?.name || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground">Connected Account</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Followers</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{linkedInAnalytics.metrics?.followers || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground">Total followers</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Impressions</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{linkedInAnalytics.metrics?.impressions || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground">Recent posts</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Engagement</CardTitle>
                  <ThumbsUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{linkedInAnalytics.metrics?.reactions || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground">Total reactions</p>
                </CardContent>
              </Card>
            </div>
          )}

          {linkedInAnalytics?.limitedAccess && (
            <Card className="mt-4 bg-muted/50">
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground">
                  ℹ️ {linkedInAnalytics.message}
                </p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Upcoming Scheduled Posts */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <h2 className="text-xl font-semibold">Upcoming Posts</h2>
            </div>
            <Button onClick={() => navigate("/calendar")} variant="outline" size="sm">
              View Calendar
            </Button>
          </div>

          {upcomingPosts.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No scheduled posts yet</p>
                <Button onClick={() => navigate("/calendar")}>
                  Schedule Your First Post
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {upcomingPosts.map((post) => (
                <Card key={post.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex flex-col items-center justify-center bg-primary/10 rounded-lg p-3 min-w-[80px]">
                        <div className="text-xs font-medium text-primary">
                          {new Date(post.scheduled_date).toLocaleDateString('en-US', { month: 'short' })}
                        </div>
                        <div className="text-2xl font-bold text-primary">
                          {new Date(post.scheduled_date).getDate()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {post.scheduled_time}
                        </div>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Linkedin className="h-4 w-4 text-[#0A66C2]" />
                          <Badge variant="outline">{post.content_type}</Badge>
                        </div>
                        <p className="font-medium text-sm line-clamp-1">
                          {post.generated_content?.headline || post.video_content?.ai_hook || 'Scheduled Post'}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {post.generated_content?.caption || post.video_content?.ai_caption || ''}
                        </p>
                      </div>
                    </div>

                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => navigate("/calendar")}
                    >
                      View
                      <ExternalLink className="h-4 w-4 ml-1" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* AI Post Suggestions */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              <h2 className="text-xl font-semibold">AI Post Suggestions</h2>
            </div>
            <Button 
              onClick={fetchPostSuggestions} 
              variant="outline" 
              size="sm"
              disabled={loadingSuggestions}
            >
              {loadingSuggestions ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Refresh Ideas
                </>
              )}
            </Button>
          </div>

          {loadingSuggestions ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Generating personalized post ideas...</p>
              </CardContent>
            </Card>
          ) : suggestions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Lightbulb className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No suggestions yet</p>
                <Button onClick={fetchPostSuggestions}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Ideas
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {suggestions.map((suggestion, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <Badge variant="secondary" className="mb-2">
                        {suggestion.category}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">{suggestion.title}</CardTitle>
                    <CardDescription className="line-clamp-3">
                      {suggestion.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-4 p-3 bg-muted/50 rounded-md">
                      <p className="text-sm italic text-muted-foreground">
                        "{suggestion.hook}"
                      </p>
                    </div>
                    <Button 
                      onClick={() => generateContentFromSuggestion(suggestion)}
                      className="w-full"
                      size="sm"
                    >
                      Generate This Post
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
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
