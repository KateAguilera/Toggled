import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { storageUploadResult } from "@/lib/storageSignedUrl";

interface ReferenceImageSelectorProps {
  brandImages?: string[]; // Images from brand settings
  selectedImage: string | null;
  onImageSelect: (imageUrl: string | null) => void;
  workspaceId: string;
}

export function ReferenceImageSelector({
  brandImages = [],
  selectedImage,
  onImageSelect,
  workspaceId,
}: ReferenceImageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user?.id) {
      toast({
        title: "Not signed in",
        description: "Sign in to upload a reference image.",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);

      // Upload to Supabase storage
      const fileExt = file.name.split(".").pop();
      const filename = `${user.id}/reference-images/${workspaceId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("generated-content")
        .upload(filename, file);

      if (uploadError) throw uploadError;

      const { displayUrl } = await storageUploadResult("generated-content", filename);
      onImageSelect(displayUrl);
      setIsOpen(false);

      toast({
        title: "Reference image uploaded",
        description: "Image uploaded successfully and selected for generation.",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload image";
      toast({
        title: "Upload failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      e.target.value = ""; // Reset input
    }
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        <ImageIcon className="h-4 w-4" />
        Reference Image (Optional)
      </Label>
      <div className="flex gap-2">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="flex-1">
              {selectedImage ? "Change Reference" : "Add Reference Image"}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Select Reference Image</DialogTitle>
              <DialogDescription>
                Choose a style reference from your brand images or upload a new one.
                Toggled will match the layout and style of this image.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Upload new image */}
              <div className="space-y-2">
                <Label htmlFor="ref-upload">Upload New Reference</Label>
                <Input
                  id="ref-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
                {uploading && (
                  <p className="text-sm text-muted-foreground">Uploading...</p>
                )}
              </div>

              {/* Select from brand images */}
              {brandImages.length > 0 && (
                <div className="space-y-2">
                  <Label>Or Choose from Brand Images</Label>
                  <div className="grid grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                    {brandImages.map((url, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          onImageSelect(url);
                          setIsOpen(false);
                        }}
                        className={`relative group rounded-lg overflow-hidden border-2 transition-all ${
                          selectedImage === url
                            ? "border-primary ring-2 ring-primary"
                            : "border-transparent hover:border-primary/50"
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Brand reference ${index + 1}`}
                          className="w-full aspect-square object-cover"
                        />
                        {selectedImage === url && (
                          <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
                            <div className="bg-primary text-primary-foreground rounded-full p-2">
                              ✓
                            </div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {brandImages.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No brand images available. Upload a new reference or add images to your Brand DNA.
                </p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {selectedImage && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onImageSelect(null)}
            title="Clear reference"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Preview of selected reference */}
      {selectedImage && (
        <div className="relative group rounded-lg overflow-hidden border">
          <img
            src={selectedImage}
            alt="Selected reference"
            className="w-full max-h-32 object-contain bg-muted"
          />
          <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-xs">
            Reference Selected
          </div>
        </div>
      )}
      
      {selectedImage && (
        <p className="text-xs text-muted-foreground">
          Toggled will match the layout and style of this reference image.
        </p>
      )}
    </div>
  );
}




