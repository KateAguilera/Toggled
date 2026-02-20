import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Instagram, Facebook, Linkedin, RefreshCw } from "lucide-react";

const PLATFORM_ICONS: Record<string, any> = {
  Instagram: Instagram,
  Facebook: Facebook,
  LinkedIn: Linkedin,
};

interface ScheduledPostLog {
  id: string;
  platform: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  error_message: string | null;
  created_at: string;
  brands: {
    brand_name: string;
  } | null;
}

export default function PublishingLogs() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<ScheduledPostLog[]>([]);

  useEffect(() => {
    if (user) {
      fetchLogs();
    }
  }, [user]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select(`
          id,
          platform,
          scheduled_date,
          scheduled_time,
          status,
          error_message,
          created_at,
          brands (brand_name)
        `)
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setLogs(data || []);
    } catch (error: any) {
      console.error("Error fetching logs:", error);
      toast.error("Failed to load publishing logs");
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async (postId: string) => {
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .update({ status: "scheduled" })
        .eq("id", postId)
        .eq("user_id", user!.id);

      if (error) throw error;
      toast.success("Post queued for retry");
      fetchLogs();
    } catch (error: any) {
      toast.error("Failed to retry post");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent':
        return 'default';
      case 'failed':
        return 'destructive';
      case 'scheduled':
        return 'secondary';
      default:
        return 'outline';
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
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Publishing Logs</h1>
            <p className="text-muted-foreground">Monitor your scheduled post activity and status</p>
          </div>
          <Button onClick={fetchLogs} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Last 20 Scheduled Posts</CardTitle>
            <CardDescription>Recent publishing activity across all platforms</CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No scheduled posts found. Start by scheduling content from your library.
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => {
                  const PlatformIcon = PLATFORM_ICONS[log.platform];
                  return (
                    <div 
                      key={log.id} 
                      className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                        {PlatformIcon && <PlatformIcon className="h-5 w-5 text-primary" />}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-foreground">
                            {log.brands?.brand_name || 'Unknown Brand'}
                          </p>
                          <Badge variant={getStatusColor(log.status)}>
                            {log.status}
                          </Badge>
                          <Badge variant="outline">{log.platform}</Badge>
                        </div>
                        
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>
                            Scheduled: {new Date(`${log.scheduled_date}T${log.scheduled_time}`).toLocaleString()}
                          </p>
                          <p>
                            Created: {new Date(log.created_at).toLocaleString()}
                          </p>
                          {log.error_message && (
                            <p className="text-destructive mt-2 p-2 bg-destructive/10 rounded">
                              {log.error_message}
                            </p>
                          )}
                        </div>
                      </div>

                      {log.status === 'failed' && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleRetry(log.id)}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>About Publishing</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              • Posts are checked every 5-10 minutes for publishing
            </p>
            <p>
              • Publishing order: Instagram → Facebook → LinkedIn
            </p>
            <p>
              • Failed posts can be retried manually
            </p>
            <p>
              • Token refresh is attempted automatically for authentication errors
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
