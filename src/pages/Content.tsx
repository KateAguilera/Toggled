import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Image, Video, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { ContentDetailModal } from "@/components/ContentDetailModal";

interface StaticContent {
  id: string;
  headline: string;
  caption: string;
  hashtags: string;
  cta: string;
  generated_image_url: string;
  created_at: string;
  brand_id: string;
  brands: { brand_name: string };
}

interface VideoContent {
  id: string;
  file_url: string;
  ai_caption: string;
  ai_hashtags: string;
  ai_hook: string;
  cover_image_url: string;
  created_at: string;
  brand_id: string;
  brands: { brand_name: string };
}

interface ContentRequest {
  id: string;
  request_text: string;
  content_type: string;
  status: string;
  created_at: string;
  brands: { brand_name: string };
}

export default function Content() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [staticContent, setStaticContent] = useState<StaticContent[]>([]);
  const [videoContent, setVideoContent] = useState<VideoContent[]>([]);
  const [requests, setRequests] = useState<ContentRequest[]>([]);
  const [selectedContent, setSelectedContent] = useState<any>(null);
  const [selectedType, setSelectedType] = useState<"static" | "video">("static");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchAllContent();
    }
  }, [user]);

  const fetchAllContent = async () => {
    try {
      const [staticRes, videoRes, requestsRes] = await Promise.all([
        supabase
          .from("generated_content")
          .select("id, headline, caption, generated_image_url, created_at, brand_id, brands(brand_name)")
          .eq("user_id", user?.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("video_content")
          .select("id, file_url, ai_caption, ai_hashtags, ai_hook, cover_image_url, created_at, brand_id, brands(brand_name)")
          .eq("user_id", user?.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("content_requests")
          .select("id, request_text, content_type, status, created_at, brands(brand_name)")
          .eq("user_id", user?.id)
          .order("created_at", { ascending: false }),
      ]);

      if (staticRes.error) throw staticRes.error;
      if (videoRes.error) throw videoRes.error;
      if (requestsRes.error) throw requestsRes.error;

      if (import.meta.env.DEV) {
        console.log('Content loaded:', {
          static: staticRes.data?.length || 0,
          video: videoRes.data?.length || 0,
          requests: requestsRes.data?.length || 0
        });
      }

      setStaticContent(staticRes.data || []);
      setVideoContent(videoRes.data || []);
      setRequests(requestsRes.data || []);
    } catch (error: any) {
      console.error('Error loading content:', error);
      toast.error("Error loading content");
    } finally {
      setLoading(false);
    }
  };

  const openContentModal = (content: any, type: "static" | "video") => {
    setSelectedContent(content);
    setSelectedType(type);
    setModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-500 border-green-500/20";
      case "processing": return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "failed": return "bg-red-500/10 text-red-500 border-red-500/20";
      default: return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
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

  const allContent = [...staticContent, ...videoContent];
  const hasContent = allContent.length > 0;
  const hasRequests = requests.length > 0;

  return (
    <AppLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Content Library</h1>
            <p className="text-muted-foreground">Manage your generated content and history</p>
          </div>
          <Button onClick={() => navigate("/create")}>
            <Plus className="h-4 w-4 mr-2" />
            Create Content
          </Button>
        </div>

        <Tabs defaultValue="all" className="space-y-6">
          <TabsList>
            <TabsTrigger value="all">All Content ({allContent.length})</TabsTrigger>
            <TabsTrigger value="history">Generation History ({requests.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {!hasContent ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground mb-4">No content generated yet.</p>
                  <Button onClick={() => navigate("/create")}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Content
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {staticContent.map((item) => (
                  <Card
                    key={item.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden"
                    onClick={() => openContentModal(item, "static")}
                  >
                    {item.generated_image_url && (
                      <div className="aspect-video w-full overflow-hidden bg-muted">
                        <img
                          src={item.generated_image_url}
                          alt={item.headline}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Image className="h-3 w-3" />
                          Static
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm mb-1 line-clamp-2">
                        {item.headline || item.caption}
                      </h3>
                      <p className="text-xs text-muted-foreground">{item.brands?.brand_name}</p>
                    </CardContent>
                  </Card>
                ))}

                {videoContent.map((item) => (
                  <Card
                    key={item.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden"
                    onClick={() => openContentModal(item, "video")}
                  >
                    {item.cover_image_url ? (
                      <div className="aspect-video w-full overflow-hidden bg-muted relative">
                        <img
                          src={item.cover_image_url}
                          alt="Video cover"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Video className="h-12 w-12 text-white" />
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-video w-full overflow-hidden bg-muted flex items-center justify-center">
                        <Video className="h-12 w-12 text-muted-foreground" />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Video className="h-3 w-3" />
                          Video
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm mb-1 line-clamp-2">
                        {item.ai_hook || item.ai_caption || "Video Content"}
                      </h3>
                      <p className="text-xs text-muted-foreground">{item.brands?.brand_name}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {!hasRequests ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground mb-4">No generation history yet.</p>
                  <Button onClick={() => navigate("/create")}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Content
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <Card key={request.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={getStatusColor(request.status)}>
                              {request.status}
                            </Badge>
                            <Badge variant="outline">{request.content_type}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(request.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm font-medium mb-1">{request.brands?.brand_name}</p>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {request.request_text}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <ContentDetailModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        content={selectedContent}
        type={selectedType}
      />
    </AppLayout>
  );
}
