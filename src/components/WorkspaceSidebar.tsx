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
  Plus,
  Settings,
  Sparkles,
  FileText,
  LayoutDashboard,
  Dna,
  LogOut,
  Moon,
  Sun,
  Image as ImageIcon,
  Heart,
  Trash2,
} from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface WorkspaceSidebarProps {
  onCreateWorkspace: () => void;
}

export function WorkspaceSidebar({ onCreateWorkspace }: WorkspaceSidebarProps) {
  const { workspaces, currentWorkspace, selectWorkspace } = useWorkspace();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({ title: "Error", description: "Error signing out", variant: "destructive" });
    } else {
      navigate("/auth");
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
      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspaceId);

      if (error) throw error;

      toast({ title: "Success", description: `"${workspaceName}" deleted successfully` });
      
      // If deleted workspace was active, switch to another one
      if (currentWorkspace?.id === workspaceId && workspaces.length > 1) {
        const nextWorkspace = workspaces.find(w => w.id !== workspaceId);
        if (nextWorkspace) {
          selectWorkspace(nextWorkspace);
        }
      }
    } catch (error: any) {
      console.error('Error deleting workspace:', error);
      toast({ title: "Error", description: `Failed to delete workspace: ${error.message}`, variant: "destructive" });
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
      icon: Heart,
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
      title: "Content Lab",
      path: workspaceBasePath ? `${workspaceBasePath}/content-lab` : null,
      matchPath: "/content-lab",
      icon: Sparkles,
      requiresWorkspace: true,
    },
    {
      title: "Content Library",
      path: "/content",
      matchPath: "/content",
      icon: FileText,
    },
    {
      title: "Settings",
      path: "/workspace-settings",
      matchPath: "/workspace-settings",
      icon: Settings,
    },
  ];

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <Briefcase className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {currentWorkspace?.name || "Select Workspace"}
                    </span>
                    <span className="truncate text-xs">
                      {workspaces.length > 1
                        ? `${workspaces.length} workspaces`
                        : "Free Plan"}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto" />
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
      <SidebarContent>
        <SidebarMenu>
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
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={toggleTheme}>
              {theme === "dark" ? <Sun /> : <Moon />}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

