import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import { Loader2, Upload, Video } from "lucide-react";

export default function UploadVideo() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const brandId = searchParams.get("brandId");
  const requestText = searchParams.get("requestText");
  
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        toast.error("Please select a valid video file");
        return;
      }
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        toast.error("File size must be less than 100MB");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!user || !selectedFile || !brandId || !requestText) return;

    setUploading(true);
    try {
      // Upload video to storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('videos')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('videos')
        .getPublicUrl(fileName);

      // Save video record
      const { data: videoContent, error: videoError } = await supabase
        .from('video_content')
        .insert({
          user_id: user.id,
          brand_id: brandId,
          file_url: publicUrl,
        })
        .select()
        .single();

      if (videoError) throw videoError;

      toast.success("Video uploaded successfully!");
      
      // Call AI enhancement
      setProcessing(true);
      const { data: enhancedData, error: enhanceError } = await supabase.functions.invoke("enhance-video", {
        body: {
          videoContentId: videoContent.id,
          brandId,
          requestText,
          userId: user.id,
        }
      });

      if (enhanceError) throw enhanceError;

      toast.success("Video enhanced!");
      navigate(`/video/${videoContent.id}`);
    } catch (error: unknown) {
      console.error("Error uploading video:", error);
      toast.error(
        sanitizeUserFacingMessage(
          error instanceof Error ? error.message : "Error uploading video",
        ),
      );
    } finally {
      setUploading(false);
      setProcessing(false);
    }
  };

  if (!brandId || !requestText) {
    return (
      <AppLayout>
        <div className="p-8 max-w-3xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">Missing required information. Please start from the Create page.</p>
              <Button onClick={() => navigate("/create")} className="mt-4">
                Go to Create
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Video className="h-8 w-8 text-primary" />
            Upload Video
          </h1>
          <p className="text-muted-foreground">Upload your MP4 video file for enhancement</p>
        </div>

        {(uploading || processing) && (
          <Card className="mb-6 border-accent/20 bg-accent/5">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-accent" />
                <div>
                  <p className="font-semibold text-foreground">
                    {uploading ? "Uploading video..." : "Enhancing..."}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {uploading ? "Please wait while we upload your video" : "Generating caption, hashtags, and cover image"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Video File</CardTitle>
            <CardDescription>Select an MP4 file to upload (max 100MB)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-primary/50 transition-colors">
              <input
                type="file"
                id="video-upload"
                accept="video/mp4,video/quicktime"
                onChange={handleFileSelect}
                disabled={uploading || processing}
                className="hidden"
              />
              <label htmlFor="video-upload" className="cursor-pointer">
                <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-foreground font-medium mb-2">
                  {selectedFile ? selectedFile.name : "Click to select video"}
                </p>
                <p className="text-sm text-muted-foreground">
                  MP4 files only, up to 100MB
                </p>
              </label>
            </div>

            {selectedFile && (
              <div className="flex items-center gap-2 p-4 bg-muted/50 rounded-lg">
                <Video className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="font-medium text-sm">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-4">
              <Button 
                onClick={handleUpload} 
                disabled={!selectedFile || uploading || processing}
                className="flex-1"
              >
                {(uploading || processing) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {uploading ? "Uploading..." : "Processing..."}
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload & Enhance
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/create")}
                disabled={uploading || processing}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}