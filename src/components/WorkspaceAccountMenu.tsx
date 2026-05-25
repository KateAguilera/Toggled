import { Link, useNavigate } from "react-router-dom";
import { LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { signOutUser } from "@/lib/signOutUser";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

function userInitials(user: { email?: string | null; user_metadata?: { full_name?: string } } | null): string {
  if (!user) return "?";
  const name = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  const email = user.email ?? "";
  return email.slice(0, 2).toUpperCase() || "?";
}

type WorkspaceAccountMenuProps = {
  /** Merged onto the menu trigger (e.g. campaigns home avatar circle). */
  triggerClassName?: string;
};

export function WorkspaceAccountMenu({ triggerClassName }: WorkspaceAccountMenuProps) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();

  const basePath = currentWorkspace ? `/workspaces/${currentWorkspace.id}` : "";

  const handleSignOut = async () => {
    const result = await signOutUser();
    if (!result.ok) {
      console.error("Sign out failed:", result.error);
      toast({ title: "Error", description: "Error signing out", variant: "destructive" });
      return;
    }
    navigate("/auth", { replace: true });
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center justify-center rounded-full border-0 bg-muted text-sm font-semibold text-foreground outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "shrink-0 cursor-pointer",
            !triggerClassName && "h-9 w-9",
            triggerClassName,
          )}
          aria-label="Account and workspace menu"
        >
          {userInitials(user)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52 border-[#cac8ce]/80 bg-[#DDDCDD] dark:border-[#6b677a]/80 dark:bg-[#575464]"
        sideOffset={6}
      >
        <DropdownMenuItem asChild>
          <Link to="/workspace-settings" className="flex cursor-pointer items-center">
            <Settings className="mr-2 size-4 opacity-70" aria-hidden />
            Workspace settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            void handleSignOut();
          }}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 inline size-4" aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
