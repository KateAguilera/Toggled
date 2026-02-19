/**
 * SwapLayoutPicker
 *
 * A dialog that shows the allowed template alternatives for a given
 * weekly-pack slot.  The user picks one and the parent handles the
 * layout_type update.
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check } from "lucide-react";
import { getAllowedTemplatesForSlot } from "@/config/weeklyPacks";

// Minimal shape we need from the JSON template file
interface TemplateMeta {
  id: string;
  name: string;
  format: string;
  size: string;
}

interface SwapLayoutPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packId: string;
  slotId: string;
  currentTemplateId: string;
  onSelect: (templateId: string) => void;
}

/**
 * Fetch template metadata from the public JSON files.
 * These live at /Campaigns/design-system/templates/<id>.template.json
 */
async function fetchTemplateMeta(templateId: string): Promise<TemplateMeta | null> {
  try {
    const res = await fetch(`/Campaigns/design-system/templates/${templateId}.template.json`);
    if (!res.ok) return null;
    const json = await res.json();
    return {
      id: json.id ?? templateId,
      name: json.name ?? templateId,
      format: json.format ?? "post",
      size: json.size ?? "",
    };
  } catch {
    return null;
  }
}

/** Prettify a template ID into a readable label (fallback if JSON fetch fails). */
function prettifyId(id: string): string {
  return id
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function SwapLayoutPicker({
  open,
  onOpenChange,
  packId,
  slotId,
  currentTemplateId,
  onSelect,
}: SwapLayoutPickerProps) {
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<TemplateMeta[]>([]);

  const allowedIds = getAllowedTemplatesForSlot(packId, slotId);

  useEffect(() => {
    if (!open || allowedIds.length === 0) return;

    let cancelled = false;
    setLoading(true);

    Promise.all(allowedIds.map(fetchTemplateMeta)).then((results) => {
      if (cancelled) return;
      const metas = results.map((r, idx) =>
        r ?? { id: allowedIds[idx], name: prettifyId(allowedIds[idx]), format: "post", size: "" },
      );
      setTemplates(metas);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [open, packId, slotId]);

  const handleSelect = (templateId: string) => {
    onSelect(templateId);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Swap layout</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            No alternative templates available for this slot.
          </p>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {templates.map((tpl) => {
              const isCurrent = tpl.id === currentTemplateId;
              return (
                <Card
                  key={tpl.id}
                  className={`cursor-pointer transition-shadow hover:shadow-md ${
                    isCurrent ? "border-primary ring-1 ring-primary/40" : "border-muted/40"
                  }`}
                  onClick={() => handleSelect(tpl.id)}
                >
                  <CardContent className="flex items-center justify-between gap-3 py-3 px-4">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{tpl.name}</p>
                      <p className="text-xs text-muted-foreground">{tpl.id}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="text-xs">
                        {tpl.format} {tpl.size && `· ${tpl.size}`}
                      </Badge>
                      {isCurrent && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
