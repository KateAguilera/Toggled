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
  LayoutDashboard,
  Dna,
  Moon,
  Sun,
  Trash2,
  Calendar,
  Sparkles,
  LogOut,
} from "lucide-react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface WorkspaceSidebarProps {
  onCreateWorkspace: () => void;
  collapsible?: "none" | "offcanvas" | "icon";
}

export function WorkspaceSidebar({ onCreateWorkspace, collapsible = "offcanvas" }: WorkspaceSidebarProps) {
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
    event.stopPropagation();
    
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
      title: "Brand DNA",
      // Use workspace-scoped path when available, fall back to global route
      path: workspaceBasePath ? `${workspaceBasePath}/brand-dna` : "/brand-dna",
      matchPath: "/brand-dna",
      icon: Dna,
    },
    {
      title: "Create",
      path: "/create",
      matchPath: "/create",
      icon: Sparkles,
    },
    {
      title: "Calendar",
      path: "/calendar",
      matchPath: "/calendar",
      icon: Calendar,
    },
    {
      title: "Settings",
      path: "/settings",
      matchPath: "/settings",
      icon: Settings,
    },
  ];

  return (
    <Sidebar
      collapsible={collapsible}
      style={{ "--sidebar-width": "140px" } as React.CSSProperties}
      className="w-[140px] rounded-[20px] border border-border/60 bg-white py-5 px-[5px] shadow-[var(--shadow-lg)] overflow-auto
        group-data-[collapsible=offcanvas]:w-0
        group-data-[collapsible=offcanvas]:px-0
        group-data-[collapsible=offcanvas]:py-0
        group-data-[collapsible=offcanvas]:border-0
        group-data-[collapsible=offcanvas]:shadow-none
        group-data-[collapsible=offcanvas]:bg-transparent
        [&_[data-sidebar=sidebar]]:rounded-[20px]
        [&_[data-sidebar=sidebar]]:bg-white
        [&_[data-sidebar=sidebar]]:border
        [&_[data-sidebar=sidebar]]:border-border/60
        [&_[data-sidebar=sidebar]]:shadow-[var(--shadow-lg)]
        [&_[data-sidebar=sidebar]]:py-5
        [&_[data-sidebar=sidebar]]:px-[5px]
      "
      variant="floating"
    >
      <SidebarHeader>
        <SidebarMenu className="gap-6 items-center">
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="w-[104px] h-[80px] bg-[rgba(230,238,255,0.46)] text-[#101214] border border-sidebar-border/40 shadow-[var(--shadow-sm)] data-[state=open]:bg-primary data-[state=open]:text-primary-foreground flex-col items-center justify-center gap-2 text-center mx-auto"
                >
                  <div className="flex aspect-square size-[30px] items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                    <Briefcase className="size-4" />
                  </div>
                  <div className="grid text-center text-sm leading-tight">
                    <span className="truncate font-semibold max-w-[84px] mx-auto">
                      {currentWorkspace?.name || "Select Workspace"}
                    </span>
                    <span className="truncate text-xs max-w-[84px] mx-auto">
                      {workspaces.length > 1
                        ? `${workspaces.length} workspaces`
                        : "Free Plan"}
                    </span>
                  </div>
                  <ChevronsUpDown className="size-4" />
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
        <SidebarMenu className="gap-4 items-center">
          {menuItems.map((item) => {
            const resolvedPath = item.path;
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
                  className="w-[104px] bg-[rgba(230,238,255,0.46)] text-[#101214] border border-sidebar-border/40 shadow-[var(--shadow-sm)] data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                >
                  <Link to={resolvedPath}>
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
        <SidebarMenu className="gap-3 items-center">
          {/* Dark mode toggle */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleTheme}
              size="sm"
              tooltip={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className="w-[104px] bg-[rgba(230,238,255,0.46)] text-[#101214] border border-sidebar-border/40 shadow-[var(--shadow-sm)] flex-col items-center justify-center gap-1 text-center mx-auto"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span className="text-xs">{theme === "dark" ? "Light" : "Dark"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Logout button */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              size="sm"
              tooltip="Sign Out"
              className="w-[104px] bg-[rgba(255,230,230,0.46)] text-destructive border border-destructive/20 shadow-[var(--shadow-sm)] flex-col items-center justify-center gap-1 text-center mx-auto hover:bg-destructive/10"
            >
              <LogOut className="size-4" />
              <span className="text-xs">Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
