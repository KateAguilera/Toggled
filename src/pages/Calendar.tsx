import { useState, useEffect, useMemo, useCallback } from "react";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { AppLayout } from "@/components/AppLayout";
import { Calendar as BigCalendar, momentLocalizer, View, Views } from "react-big-calendar";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Instagram, Facebook, Clock, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EventDetailModal } from "@/components/EventDetailModal";
import "./calendar.css";

const localizer = momentLocalizer(moment);
const DragAndDropCalendar = withDragAndDrop(BigCalendar);

const PLATFORM_ICONS: Record<string, typeof Instagram> = {
  instagram: Instagram,
  facebook: Facebook,
};

const STATUS_CONFIG = {
  scheduled: { icon: Clock, color: "bg-blue-500/10 text-blue-500 border-blue-500/20", label: "Scheduled" },
  sent: { icon: CheckCircle, color: "bg-green-500/10 text-green-500 border-green-500/20", label: "Sent" },
  failed: { icon: XCircle, color: "bg-red-500/10 text-red-500 border-red-500/20", label: "Failed" },
  pending: { icon: Clock, color: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20", label: "Pending" },
};

interface Brand {
  id: string;
  brand_name: string;
  colours: string | null;
}

interface ScheduledPost {
  id: string;
  platform: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  error_message: string | null;
  content_type: string;
  brand_id: string;
  generated_content_id: string | null;
  video_content_id: string | null;
}

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: {
    scheduledPost: ScheduledPost;
    brand: Brand | null;
    content: any;
  };
}

export default function Calendar() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [contents, setContents] = useState<Map<string, any>>(new Map());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [view, setView] = useState<View>(Views.MONTH);
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: brandsData, error: brandsError } = await supabase
        .from("brands")
        .select("id, brand_name, colours")
        .eq("user_id", user!.id)
        .order("brand_name");

      if (brandsError) throw brandsError;
      setBrands(brandsData || []);

      const { data: postsData, error: postsError } = await supabase
        .from("scheduled_posts")
        .select("id, platform, scheduled_date, scheduled_time, status, error_message, content_type, brand_id, generated_content_id, video_content_id")
        .eq("user_id", user!.id)
        .order("scheduled_date", { ascending: true });

      if (postsError) throw postsError;
      setScheduledPosts(postsData || []);

      const contentMap = new Map();
      
      const generatedIds = postsData?.filter(p => p.generated_content_id).map(p => p.generated_content_id) || [];
      if (generatedIds.length > 0) {
        const { data: generatedData } = await supabase
          .from("generated_content")
          .select("id, headline, caption, generated_image_url")
          .in("id", generatedIds);
        
        generatedData?.forEach(item => contentMap.set(item.id, item));
      }

      const videoIds = postsData?.filter(p => p.video_content_id).map(p => p.video_content_id) || [];
      if (videoIds.length > 0) {
        const { data: videoData } = await supabase
          .from("video_content")
          .select("id, cover_image_url, ai_caption")
          .in("id", videoIds);
        
        videoData?.forEach(item => contentMap.set(item.id, item));
      }

      setContents(contentMap);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Error loading calendar data");
    } finally {
      setLoading(false);
    }
  };

  const events: CalendarEvent[] = useMemo(() => {
    return scheduledPosts.map(post => {
      const [year, month, day] = post.scheduled_date.split('-').map(Number);
      const [hour, minute] = post.scheduled_time.split(':').map(Number);
      const startDate = new Date(year, month - 1, day, hour, minute);
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

      const brand = brands.find(b => b.id === post.brand_id) || null;
      const contentId = post.generated_content_id || post.video_content_id;
      const content = contentId ? contents.get(contentId) : null;

      return {
        id: post.id,
        title: `${post.platform} - ${brand?.brand_name || 'Unknown'}`,
        start: startDate,
        end: endDate,
        resource: {
          scheduledPost: post,
          brand,
          content,
        },
      };
    });
  }, [scheduledPosts, brands, contents]);

  const eventStyleGetter = (event: CalendarEvent) => {
    const status = event.resource.scheduledPost.status;
    
    let backgroundColor = '#3b82f6';
    
    if (status === 'sent') {
      backgroundColor = '#10b981';
    } else if (status === 'failed') {
      backgroundColor = '#ef4444';
    } else if (status === 'scheduled') {
      backgroundColor = '#3b82f6';
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '12px',
        padding: '2px 5px',
      },
    };
  };

  const handleEventDrop = useCallback(async ({ event, start, end }: any) => {
    try {
      const newDate = moment(start).format('YYYY-MM-DD');
      const newTime = moment(start).format('HH:mm:ss');

      const { error } = await supabase
        .from("scheduled_posts")
        .update({
          scheduled_date: newDate,
          scheduled_time: newTime,
        })
        .eq("id", event.id)
        .eq("user_id", user!.id);

      if (error) throw error;

      toast.success("Post rescheduled successfully!");
      fetchData();
    } catch (error: any) {
      console.error("Error rescheduling:", error);
      toast.error("Failed to reschedule post");
    }
  }, [user]);

  const handleEventResize = useCallback(async ({ event, start, end }: any) => {
    handleEventDrop({ event, start, end });
  }, [handleEventDrop]);

  const handleSelectEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;

    try {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from("scheduled_posts")
        .delete()
        .eq("id", selectedEvent.id)
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("Schedule deleted successfully");
      setSelectedEvent(null);
      fetchData();
    } catch (error: any) {
      console.error("Error deleting schedule:", error);
      toast.error("Failed to delete schedule");
    }
  };

  const handleStatusChange = async (postId: string, newStatus: string) => {
    try {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from("scheduled_posts")
        .update({ status: newStatus })
        .eq("id", postId)
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("Status updated!");
      fetchData();
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const CustomEvent = ({ event }: { event: CalendarEvent }) => {
    const PlatformIcon = PLATFORM_ICONS[event.resource.scheduledPost.platform.toLowerCase()];
    const statusConfig = STATUS_CONFIG[event.resource.scheduledPost.status as keyof typeof STATUS_CONFIG];
    const StatusIcon = statusConfig?.icon;

    return (
      <div className="flex items-center gap-1 text-xs">
        {PlatformIcon && <PlatformIcon className="h-3 w-3 flex-shrink-0" />}
        {StatusIcon && <StatusIcon className="h-3 w-3 flex-shrink-0" />}
        <span className="truncate">{event.resource.brand?.brand_name}</span>
      </div>
    );
  };

  const postsByStatus = useMemo(() => {
    return scheduledPosts.reduce((acc, post) => {
      const status = post.status;
      if (!acc[status]) acc[status] = [];
      acc[status].push(post);
      return acc;
    }, {} as Record<string, ScheduledPost[]>);
  }, [scheduledPosts]);

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-8 flex gap-6">
        {/* Status Panels */}
        <div className="w-80 flex-shrink-0 space-y-4">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-foreground mb-1">Status Panels</h2>
            <p className="text-sm text-muted-foreground">Drag posts to change status</p>
          </div>

          {Object.entries(STATUS_CONFIG).map(([status, config]) => {
            const posts = postsByStatus[status] || [];
            const StatusIcon = config.icon;

            return (
              <Card key={status} className="border-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <StatusIcon className="h-4 w-4" />
                    {config.label}
                    <Badge variant="secondary" className="ml-auto">
                      {posts.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {posts.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">No posts</p>
                  ) : (
                    posts.map((post) => {
                      const brand = brands.find(b => b.id === post.brand_id);
                      const PlatformIcon = PLATFORM_ICONS[post.platform.toLowerCase()];
                      
                      return (
                        <div
                          key={post.id}
                          className="p-2 bg-muted/50 rounded border cursor-pointer hover:bg-muted transition-colors"
                          onClick={() => {
                            const event = events.find(e => e.id === post.id);
                            if (event) handleSelectEvent(event);
                          }}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {PlatformIcon && <PlatformIcon className="h-3 w-3" />}
                            <span className="text-xs font-medium truncate">
                              {brand?.brand_name || 'Unknown'}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {moment(`${post.scheduled_date} ${post.scheduled_time}`).format('MMM D, h:mm A')}
                          </p>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Calendar */}
        <div className="flex-1">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-foreground mb-2">Content Calendar</h1>
            <p className="text-muted-foreground">Drag posts to reschedule or change status</p>
          </div>

          <div className="bg-card rounded-lg border p-4" style={{ height: 'calc(100vh - 250px)', minHeight: '600px' }}>
            <DragAndDropCalendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              view={view}
              onView={setView}
              date={date}
              onNavigate={setDate}
              eventPropGetter={eventStyleGetter}
              onSelectEvent={handleSelectEvent}
              onEventDrop={handleEventDrop}
              onEventResize={handleEventResize}
              views={[Views.MONTH, Views.WEEK, Views.DAY]}
              popup
              resizable
              draggableAccessor={() => true}
              className="calendar-custom"
              components={{
                event: CustomEvent,
              }}
            />
          </div>
        </div>
      </div>

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          open={!!selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onDelete={handleDeleteEvent}
          onUpdate={fetchData}
          onStatusChange={(newStatus) => handleStatusChange(selectedEvent.id, newStatus)}
        />
      )}
    </AppLayout>
  );
}
