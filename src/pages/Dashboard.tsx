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

  const fetchPostSuggestions = async (forceRefresh?: boolean) => {
    if (!currentWorkspace) return;

    const CACHE_KEY = `suggestions_${currentWorkspace.id}`;
    const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

    if (!forceRefresh) {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const { suggestions: cachedSuggestions, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_TTL && cachedSuggestions?.length > 0) {
            setSuggestions(cachedSuggestions);
            return; // Use cache, skip API call
          }
        } catch {}
      }
    }

    setLoadingSuggestions(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-post-suggestions', {
        body: { workspace_id: currentWorkspace.id }
      });

      if (error) throw error;
      setSuggestions(data?.suggestions || []);
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        suggestions: data?.suggestions || [],
        timestamp: Date.now()
      }));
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
      <div className="p-8 max-w-7xl mx-auto space-y-10 animate-fade-in">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-heading font-extrabold tracking-tight mb-3">
                Dashboard
              </h1>
              <p className="text-lg text-muted-foreground">
                Your LinkedIn content hub
              </p>
            </div>
            <Button 
              onClick={() => navigate('/create')}
              size="lg"
              className="gap-2 shadow-glow"
            >
              <Sparkles className="h-5 w-5" />
              Create Content
            </Button>
          </div>
        </div>

        {/* LinkedIn Analytics Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#0A66C2]/10 rounded-lg">
              <Linkedin className="h-6 w-6 text-[#0A66C2]" />
            </div>
            <h2 className="text-2xl font-heading font-bold">LinkedIn Analytics</h2>
          </div>

          {!linkedInAnalytics?.connected ? (
            <Card className="hover:shadow-lg hover:border-primary/30 transition-all duration-300">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <div className="p-4 bg-primary/10 rounded-full mb-6">
                  <Linkedin className="h-12 w-12 text-primary" />
                </div>
                <p className="text-foreground font-medium mb-2">Connect your LinkedIn account</p>
                <p className="text-sm text-muted-foreground mb-6 text-center max-w-sm">
                  See real-time analytics and performance metrics for your posts
                </p>
                <Button onClick={() => navigate('/settings')} size="lg">
                  Connect LinkedIn
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-4">
              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold">Profile</CardTitle>
                  <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-heading font-bold mb-1">{linkedInAnalytics.profile?.name || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground font-medium">Connected Account</p>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold">Followers</CardTitle>
                  <div className="p-2 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition-colors">
                    <Users className="h-4 w-4 text-accent" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold mb-1">{linkedInAnalytics.metrics?.followers || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground font-medium">Total followers</p>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold">Impressions</CardTitle>
                  <div className="p-2 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors">
                    <Eye className="h-4 w-4 text-blue-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold mb-1">{linkedInAnalytics.metrics?.impressions || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground font-medium">Recent posts</p>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold">Engagement</CardTitle>
                  <div className="p-2 bg-green-500/10 rounded-lg group-hover:bg-green-500/20 transition-colors">
                    <ThumbsUp className="h-4 w-4 text-green-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold mb-1">{linkedInAnalytics.metrics?.reactions || 'N/A'}</div>
                  <p className="text-xs text-muted-foreground font-medium">Total reactions</p>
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
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <h2 className="text-2xl font-heading font-bold">Upcoming Posts</h2>
            </div>
            <Button onClick={() => navigate("/calendar")} variant="outline" size="sm" className="gap-2">
              View Calendar
              <ArrowRight className="h-4 w-4" />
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
                <Card key={post.id} className="group hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                  <CardContent className="flex items-center justify-between p-5">
                    <div className="flex items-center gap-5 flex-1">
                      <div className="flex flex-col items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl p-4 min-w-[90px] group-hover:scale-110 transition-transform">
                        <div className="text-xs font-bold text-primary uppercase tracking-wide">
                          {new Date(post.scheduled_date).toLocaleDateString('en-US', { month: 'short' })}
                        </div>
                        <div className="text-3xl font-heading font-extrabold text-primary">
                          {new Date(post.scheduled_date).getDate()}
                        </div>
                        <div className="text-xs text-muted-foreground font-medium">
                          {post.scheduled_time}
                        </div>
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <Linkedin className="h-4 w-4 text-[#0A66C2]" />
                          <Badge variant="secondary" className="font-semibold">{post.content_type}</Badge>
                        </div>
                        <p className="font-semibold text-base line-clamp-1">
                          {post.generated_content?.headline || post.video_content?.ai_hook || 'Scheduled Post'}
                        </p>
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          {post.generated_content?.caption || post.video_content?.ai_caption || ''}
                        </p>
                      </div>
                    </div>

                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => navigate("/calendar")}
                      className="group-hover:bg-primary/10 transition-colors"
                    >
                      View
                      <ExternalLink className="h-4 w-4 ml-2" />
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
              onClick={() => fetchPostSuggestions(true)} 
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
