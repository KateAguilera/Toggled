import { ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, Sparkles, FileText, FolderOpen, LayoutTemplate, LogOut, CalendarDays, Settings, Moon, Sun, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";
import { useTheme } from "next-themes";
import { WorkspaceDrawer } from "./WorkspaceDrawer";

interface AppLayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Create", href: "/create", icon: Sparkles },
  { name: "Content", href: "/content", icon: FileText },
  { name: "Calendar", href: "/calendar", icon: CalendarDays },
  { name: "Templates", href: "/templates", icon: LayoutTemplate },
  { name: "My Requests", href: "/requests", icon: FolderOpen },
  { name: "Settings", href: "/settings", icon: Settings },
];

const workspaceItem = { name: "Workspace", icon: Briefcase };

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [workspaceDrawerOpen, setWorkspaceDrawerOpen] = useState(false);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Error signing out");
    } else {
      navigate("/auth");
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <div className="min-h-screen flex w-full bg-gradient-to-br from-background via-background to-accent/5">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card/80 backdrop-blur-sm flex flex-col shadow-lg">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Toggled</h1>
          <p className="text-sm text-muted-foreground mt-1">AI Content Creator</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {/* Workspace Button */}
          <button
            onClick={() => setWorkspaceDrawerOpen(true)}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 w-full",
              "text-foreground hover:bg-muted/50 hover:scale-[1.01]"
            )}
          >
            <workspaceItem.icon className="h-4 w-4" />
            <span className="font-medium text-sm">{workspaceItem.name}</span>
          </button>

          {/* Navigation Links */}
          {navigation.map((item) => {
            const isActive = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md hover:bg-primary/90 scale-[1.02]" 
                    : "text-foreground hover:bg-muted/50 hover:scale-[1.01]"
                )}
              >
                <item.icon className="h-4 w-4" />
                <span className="font-medium text-sm">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-2">
          <Button
            variant="ghost"
            onClick={toggleTheme}
            className="w-full justify-start gap-3 rounded-xl"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4" />
                <span className="text-sm">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4" />
                <span className="text-sm">Dark Mode</span>
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            onClick={handleSignOut}
            className="w-full justify-start gap-3 rounded-xl"
          >
            <LogOut className="h-4 w-4" />
            <span className="text-sm">Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>

      {/* Workspace Drawer */}
      <WorkspaceDrawer open={workspaceDrawerOpen} onOpenChange={setWorkspaceDrawerOpen} />
    </div>
  );
}
