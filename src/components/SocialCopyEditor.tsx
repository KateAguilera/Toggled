import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Instagram, Facebook, Linkedin, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { SocialCopy } from "@/types/campaign";

interface SocialCopyEditorProps {
  campaignId: string;
  workspaceId: string;
  socialCopy: SocialCopy[];
  onUpdate?: () => void;
}

const PLATFORM_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  linkedin: Linkedin,
};

const PLATFORM_LABELS = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

const PLATFORM_COLORS = {
  instagram: "bg-gradient-to-r from-purple-500 to-pink-500",
  facebook: "bg-blue-600",
  linkedin: "bg-blue-700",
};

export function SocialCopyEditor({ campaignId, workspaceId, socialCopy, onUpdate }: SocialCopyEditorProps) {
  const { toast } = useToast();
  const [editedCopy, setEditedCopy] = useState<SocialCopy[]>(socialCopy);
  const [saving, setSaving] = useState(false);

  const handleTextChange = (id: string, newText: string) => {
    setEditedCopy((prev) =>
      prev.map((copy) => (copy.id === id ? { ...copy, text: newText } : copy))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("campaigns")
        .update({ social_copy: editedCopy })
        .eq("id", campaignId)
        .eq("workspace_id", workspaceId);

      if (error) throw error;

      toast({
        title: "Social copy saved",
        description: "Your social media captions have been updated",
      });

      onUpdate?.();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save social copy";
      toast({
        title: "Failed to save",
        description: message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Group by platform
  const groupedByPlatform = editedCopy.reduce((acc, copy) => {
    if (!acc[copy.platform]) {
      acc[copy.platform] = [];
    }
    acc[copy.platform].push(copy);
    return acc;
  }, {} as Record<string, SocialCopy[]>);

  const hasChanges = JSON.stringify(editedCopy) !== JSON.stringify(socialCopy);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Social Media Copy</CardTitle>
            <CardDescription>
              Edit captions for each platform (separate from on-image text)
            </CardDescription>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="instagram" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            {Object.keys(groupedByPlatform).map((platform) => {
              const Icon = PLATFORM_ICONS[platform as keyof typeof PLATFORM_ICONS];
              return (
                <TabsTrigger key={platform} value={platform} className="gap-2">
                  <Icon className="h-4 w-4" />
                  {PLATFORM_LABELS[platform as keyof typeof PLATFORM_LABELS]}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {Object.entries(groupedByPlatform).map(([platform, copies]) => (
            <TabsContent key={platform} value={platform} className="space-y-4 mt-4">
              {copies.map((copy) => (
                <div key={copy.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {copy.variant}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {copy.text.length} characters
                    </span>
                  </div>
                  <Textarea
                    value={copy.text}
                    onChange={(e) => handleTextChange(copy.id, e.target.value)}
                    placeholder={`Enter caption for ${PLATFORM_LABELS[platform as keyof typeof PLATFORM_LABELS]} (${copy.variant})...`}
                    rows={6}
                    className="font-sans"
                  />
                </div>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}


