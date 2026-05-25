import { Fragment, useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { CampaignDefinition, CampaignDefinitionCreative } from "@/config/campaignDefinitions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ChevronDown, ChevronRight } from "lucide-react";

function layoutSummary(creatives: CampaignDefinitionCreative[]): string {
  if (!creatives.length) return "—";
  return creatives.map((c) => c.layout_type).join(", ");
}

function truncateOneLine(text: string, max = 96): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

export function AdminCampaignsTab() {
  const { toast } = useToast();
  const [rows, setRows] = useState<CampaignDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CampaignDefinition | null>(null);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [draftDirection, setDraftDirection] = useState("");
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ definitions: CampaignDefinition[] }>("admin-api", {
        body: { action: "listCampaignDefinitions" },
      });
      if (error) throw new Error(error.message);
      if (!data?.definitions) throw new Error("Invalid response");
      setRows(data.definitions);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load";
      toast({ title: "Load failed", description: msg, variant: "destructive" });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selected) {
      setDraftPrompt("");
      setDraftDirection("");
      return;
    }
    setDraftPrompt(selected.ai_prompt ?? "");
    setDraftDirection(selected.creative_direction ?? "");
  }, [selected]);

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        id: selected.id,
        ai_prompt: draftPrompt,
        creative_direction: draftDirection.trim() === "" ? null : draftDirection,
      };

      const { data, error } = await supabase.functions.invoke<{ definition: CampaignDefinition }>("admin-api", {
        body: { action: "updateCampaignDefinition", payload },
      });
      if (error) throw new Error(error.message);
      if (!data?.definition) throw new Error("Invalid save response");

      setRows((prev) => prev.map((r) => (r.id === data.definition.id ? { ...r, ...data.definition } : r)));
      setSelected(data.definition);
      toast({ title: "Saved", description: `Updated “${data.definition.title}”.` });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Save failed";
      toast({ title: "Save failed", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
        <Loader2 className="h-6 w-6 animate-spin" />
        Loading recipe definitions…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      <div className="rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[220px]">Name</TableHead>
              <TableHead className="w-[120px]">Type</TableHead>
              <TableHead>Layouts</TableHead>
              <TableHead className="min-w-[280px]">Prompt preview</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const expanded = expandedId === row.id;
              return (
                <Fragment key={row.id}>
                  <TableRow className="cursor-pointer" onClick={() => setSelected(row)}>
                    <TableCell className="font-medium">{row.title}</TableCell>
                    <TableCell className="text-muted-foreground capitalize">{row.category}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {layoutSummary(row.creatives)}
                    </TableCell>
                    <TableCell className="max-w-md">
                      <span className={expanded ? "text-sm whitespace-pre-wrap" : "text-sm line-clamp-1"}>
                        {expanded ? row.ai_prompt : truncateOneLine(row.ai_prompt)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId((id) => (id === row.id ? null : row.id));
                        }}
                      >
                        {expanded ? (
                          <>
                            <ChevronDown className="h-4 w-4 mr-1" />
                            Collapse
                          </>
                        ) : (
                          <>
                            <ChevronRight className="h-4 w-4 mr-1" />
                            Expand
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent
          side="right"
          className="flex h-full w-full flex-col gap-6 overflow-y-auto sm:max-w-xl"
        >
          {selected && (
            <>
              <SheetHeader className="shrink-0">
                <SheetTitle>{selected.title}</SheetTitle>
                <SheetDescription className="font-mono text-xs">{selected.id}</SheetDescription>
              </SheetHeader>

              <div className="shrink-0 space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Category:</span> {selected.category}
                </p>
                <p>
                  <span className="text-muted-foreground">Priority:</span> {selected.priority}
                </p>
                <p>
                  <span className="text-muted-foreground">Layouts:</span>{" "}
                  <span className="font-mono text-xs">{layoutSummary(selected.creatives)}</span>
                </p>
                {selected.description ? (
                  <p className="text-muted-foreground pt-2">{selected.description}</p>
                ) : null}
              </div>

              <div className="min-h-0 shrink-0 space-y-2">
                <Label htmlFor="drawer-prompt">ai_prompt</Label>
                <Textarea
                  id="drawer-prompt"
                  className="min-h-[200px] max-h-[min(45vh,28rem)] resize-y overflow-y-auto font-mono text-xs"
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                />
              </div>

              <div className="min-h-0 shrink-0 space-y-2">
                <Label htmlFor="drawer-direction">creative_direction</Label>
                <Textarea
                  id="drawer-direction"
                  className="min-h-[100px] max-h-[min(30vh,14rem)] resize-y overflow-y-auto text-sm"
                  value={draftDirection}
                  onChange={(e) => setDraftDirection(e.target.value)}
                  placeholder="Optional creative direction for this preset"
                />
              </div>

              <Button type="button" className="shrink-0" onClick={() => void handleSave()} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2 inline" />
                    Saving…
                  </>
                ) : (
                  "Save"
                )}
              </Button>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
