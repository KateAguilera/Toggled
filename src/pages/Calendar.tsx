import { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Calendar as BigCalendar, momentLocalizer, View, Views } from "react-big-calendar";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Instagram, Facebook, Linkedin } from "lucide-react";
import { EventDetailModal } from "@/components/EventDetailModal";
import "./calendar.css";

const localizer = momentLocalizer(moment);

const PLATFORM_ICONS: Record<string, any> = {
  Instagram: Instagram,
  Facebook: Facebook,
  LinkedIn: Linkedin,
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
      // Fetch brands
      const { data: brandsData, error: brandsError } = await supabase
        .from("brands")
        .select("id, brand_name, colours")
        .order("brand_name");

      if (brandsError) throw brandsError;
      setBrands(brandsData || []);

      // Fetch scheduled posts
      const { data: postsData, error: postsError } = await supabase
        .from("scheduled_posts")
        .select("*")
        .order("scheduled_date", { ascending: true });

      if (postsError) throw postsError;
      setScheduledPosts(postsData || []);

      // Fetch content details
      const contentMap = new Map();
      
      // Fetch generated content
      const generatedIds = postsData?.filter(p => p.generated_content_id).map(p => p.generated_content_id) || [];
      if (generatedIds.length > 0) {
        const { data: generatedData } = await supabase
          .from("generated_content")
          .select("id, headline, caption, generated_image_url")
          .in("id", generatedIds);
        
        generatedData?.forEach(item => contentMap.set(item.id, item));
      }

      // Fetch video content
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
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration

      const brand = brands.find(b => b.id === post.brand_id) || null;
      const contentId = post.generated_content_id || post.video_content_id;
      const content = contentId ? contents.get(contentId) : null;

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
    const brand = event.resource.brand;
    const status = event.resource.scheduledPost.status;
    
    let backgroundColor = '#3174ad';
    
    if (brand?.colours) {
      const colors = brand.colours.split(',').map(c => c.trim());
      backgroundColor = colors[0] || backgroundColor;
    }

    // Status-based colors
    if (status === 'sent') {
      backgroundColor = '#10b981'; // green
    } else if (status === 'failed') {
      backgroundColor = '#ef4444'; // red
    } else if (status === 'scheduled') {
      backgroundColor = '#3b82f6'; // blue
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
      },
    };
  };

  const handleSelectEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;

    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .delete()
        .eq("id", selectedEvent.id);

      if (error) throw error;

      toast.success("Schedule deleted successfully");
      setSelectedEvent(null);
      fetchData();
    } catch (error: any) {
      console.error("Error deleting schedule:", error);
      toast.error("Failed to delete schedule");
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
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Content Calendar</h1>
          <p className="text-muted-foreground">View and manage all your scheduled posts</p>
        </div>

        <div className="bg-card rounded-lg border p-4" style={{ height: 'calc(100vh - 250px)', minHeight: '600px' }}>
          <BigCalendar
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
            views={[Views.MONTH, Views.WEEK, Views.DAY]}
            popup
            className="calendar-custom"
          />
        </div>

        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            open={!!selectedEvent}
            onClose={() => setSelectedEvent(null)}
            onDelete={handleDeleteEvent}
            onUpdate={fetchData}
          />
        )}
      </div>
    </AppLayout>
  );
}
