import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Briefcase,
  ChevronsUpDown,
  LogOut,
  Plus,
  Settings,
  LayoutDashboard,
  Dna,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface WorkspaceSidebarProps {
  onCreateWorkspace: () => void;
  collapsible?: "none" | "offcanvas" | "icon";
}

export function WorkspaceSidebar({ onCreateWorkspace, collapsible = "none" }: WorkspaceSidebarProps) {
  const { workspaces, currentWorkspace, selectWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const handleSignOut = async () => {
    try {
      localStorage.removeItem('currentWorkspaceId');
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/auth", { replace: true });
    } catch {
      toast({ title: "Error", description: "Error signing out", variant: "destructive" });
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleDeleteWorkspace = async (workspaceId: string, workspaceName: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent workspace selection
    
    if (!confirm(`Are you sure you want to delete "${workspaceName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspaceId)
        .eq('owner_id', user.id);

      if (error) throw error;

      toast({ title: "Success", description: `"${workspaceName}" deleted successfully` });
      
      // If deleted workspace was active, switch to another one
      if (currentWorkspace?.id === workspaceId && workspaces.length > 1) {
        const nextWorkspace = workspaces.find(w => w.id !== workspaceId);
        if (nextWorkspace) {
          selectWorkspace(nextWorkspace);
        }
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast({ title: "Error", description: `Failed to delete workspace: ${message}`, variant: "destructive" });
    }
  };

  const workspaceBasePath = currentWorkspace ? `/workspaces/${currentWorkspace.id}` : null;

  const menuItems = [
    {
      title: "Dashboard",
      path: "/dashboard",
      matchPath: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Campaigns",
      path: workspaceBasePath ? `${workspaceBasePath}/home` : null,
      matchPath: "/home",
      icon: LayoutDashboard,
      requiresWorkspace: true,
    },
    {
      title: "Brand DNA",
      path: workspaceBasePath ? `${workspaceBasePath}/brand-dna` : null,
      matchPath: "/brand-dna",
      icon: Dna,
      requiresWorkspace: true,
    },
    {
      title: "Settings",
      path: "/workspace-settings",
      matchPath: "/workspace-settings",
      icon: Settings,
    },
  ];

  return (
    <Sidebar
      collapsible={collapsible}
      style={{ "--sidebar-width": "140px" } as React.CSSProperties}
      className="border-r border-border/60 bg-sidebar py-5 px-[5px]"
      variant="sidebar"
    >
      <SidebarHeader>
        <SidebarMenu className="gap-6 items-center">
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="sm"
                  className="w-[104px] h-auto bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border/40 shadow-[var(--shadow-sm)] data-[state=open]:bg-primary data-[state=open]:text-primary-foreground flex-row items-center justify-between gap-1.5 px-2 py-1.5 mx-auto"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="flex-shrink-0 flex size-[18px] items-center justify-center rounded bg-primary text-primary-foreground">
                      <Briefcase className="size-3" />
                    </div>
                    <span className="truncate text-xs font-medium">
                      {currentWorkspace?.name || "Select"}
                    </span>
                  </div>
                  <ChevronsUpDown className="flex-shrink-0 size-3 opacity-60" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                align="start"
                side="bottom"
                sideOffset={4}
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Workspaces
                </DropdownMenuLabel>
                {workspaces.map((workspace) => (
                  <DropdownMenuItem
                    key={workspace.id}
                    onClick={() => selectWorkspace(workspace)}
                    className="gap-2 p-2"
                  >
                    <div className="flex size-6 items-center justify-center rounded-sm border">
                      <Briefcase className="size-4" />
                    </div>
                    <span className="flex-1">{workspace.name}</span>
                    {currentWorkspace?.id === workspace.id && (
                      <span className="text-xs text-muted-foreground">
                        Active
                      </span>
                    )}
                    <button
                      onClick={(e) => handleDeleteWorkspace(workspace.id, workspace.name, e)}
                      className="ml-2 p-1 hover:bg-destructive/10 rounded transition-colors"
                      title={`Delete ${workspace.name}`}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </button>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2 p-2" onClick={onCreateWorkspace}>
                  <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                    <Plus className="size-4" />
                  </div>
                  <div className="font-medium text-muted-foreground">
                    Create Workspace
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="overflow-y-auto">
        <SidebarMenu className="gap-6 items-center">
          {menuItems.map((item) => {
            const disabled = item.requiresWorkspace && !workspaceBasePath;
            const resolvedPath = disabled ? location.pathname : (item.path ?? location.pathname);
            const isActive = item.matchPath
              ? location.pathname.includes(item.matchPath)
              : location.pathname === resolvedPath;

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.title}
                  size="lg"
                  className="w-[104px] bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border/40 shadow-[var(--shadow-sm)] data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                >
                  <Link
                    to={resolvedPath}
                    onClick={(event) => {
                      if (disabled) {
                        event.preventDefault();
                        toast({ title: "Error", description: "Create or select a workspace first", variant: "destructive" });
                      }
                    }}
                    className={disabled ? "opacity-60 cursor-not-allowed" : undefined}
                    aria-disabled={disabled}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
        <SidebarMenu className="gap-6 items-center">
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleTheme}
              size="lg"
              className="w-[104px] h-[80px] bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border/40 shadow-[var(--shadow-sm)] flex-col items-center justify-center gap-2 text-center mx-auto"
            >
              {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className="gap-2 items-center">
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              size="lg"
              className="w-[104px] bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border/40 shadow-[var(--shadow-sm)] hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
            >
              <LogOut className="size-4" />
              <span>Log Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

