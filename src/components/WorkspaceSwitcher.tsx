import { type MouseEvent } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Briefcase, ChevronsUpDown, Trash2 } from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export type WorkspaceSwitcherVariant = "appHeader" | "campaignsNav" | "creativeBar";

const triggerClassByVariant: Record<WorkspaceSwitcherVariant, string> = {
  appHeader:
    "h-9 max-w-[min(220px,calc(100vw-12rem))] shrink-0 rounded-[12px] border border-border/60 bg-muted/40 px-2.5 text-sm font-medium text-foreground hover:bg-muted/60",
  campaignsNav: "ch-nav-workspace-trigger",
  creativeBar: "cep-workspace-trigger",
};

type WorkspaceSwitcherProps = {
  variant: WorkspaceSwitcherVariant;
};

export function WorkspaceSwitcher({ variant }: WorkspaceSwitcherProps) {
  const { workspaces, currentWorkspace, selectWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { toast } = useToast();

  // Workspace switching is hidden — single-workspace mode enforced via UI
  return null;

  const handleDeleteWorkspace = async (workspaceId: string, workspaceName: string, event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();

    if (!confirm(`Are you sure you want to delete "${workspaceName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("workspaces").delete().eq("id", workspaceId).eq("owner_id", user.id);

      if (error) throw error;

      toast({ title: "Success", description: `"${workspaceName}" deleted successfully` });

      if (currentWorkspace?.id === workspaceId && workspaces.length > 1) {
        const nextWorkspace = workspaces.find((w) => w.id !== workspaceId);
        if (nextWorkspace) {
          selectWorkspace(nextWorkspace);
        }
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast({ title: "Error", description: `Failed to delete workspace: ${message}`, variant: "destructive" });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex min-w-0 items-center justify-between gap-1.5 rounded-md text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            triggerClassByVariant[variant],
          )}
          aria-label="Switch workspace"
        >
          <div className="flex min-w-0 flex-1">
            <span className="truncate">{currentWorkspace?.name || "Select workspace"}</span>
          </div>
          <ChevronsUpDown className="size-3 shrink-0 opacity-60" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
        align="start"
        side="bottom"
        sideOffset={4}
      >
        <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
        {workspaces.map((workspace) => (
          <DropdownMenuItem key={workspace.id} onClick={() => selectWorkspace(workspace)} className="gap-2 p-2">
            <div className="flex size-6 items-center justify-center rounded-sm border">
              <Briefcase className="size-4" />
            </div>
            <span className="flex-1">{workspace.name}</span>
            {currentWorkspace?.id === workspace.id && <span className="text-xs text-muted-foreground">Active</span>}
            <button
              type="button"
              onClick={(e) => void handleDeleteWorkspace(workspace.id, workspace.name, e)}
              className="ml-2 rounded p-1 transition-colors hover:bg-destructive/10"
              title={`Delete ${workspace.name}`}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </button>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
