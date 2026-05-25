import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface DownloadButtonProps {
  imageUrl?: string | null;
  filename?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

/**
 * DownloadButton Component
 * 
 * Downloads creative images. For now, this directly downloads the background image URL.
 * Future enhancement: Use html2canvas to render the full creative with text overlays and logo.
 */
export function DownloadButton({
  imageUrl,
  filename = "creative",
  variant = "default",
  size = "default",
  className,
}: DownloadButtonProps) {
  const { toast } = useToast();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!imageUrl) {
      toast({
        title: "No image to download",
        description: "This creative doesn't have an image yet",
        variant: "destructive",
      });
      return;
    }

    try {
      setDownloading(true);

      // Fetch the image
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Download started",
        description: "Your creative is being downloaded",
      });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to download creative";
      toast({
        title: "Download failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleDownload}
      disabled={!imageUrl || downloading}
      className={className}
    >
      {downloading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Downloading...
        </>
      ) : (
        <>
          <Download className="mr-2 h-4 w-4" />
          Download
        </>
      )}
    </Button>
  );
}
