import { ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, Sparkles, FileText, LayoutTemplate, LogOut, CalendarDays, Settings, Moon, Sun, Briefcase } from "lucide-react";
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
    <div className="min-h-screen flex w-full relative overflow-hidden">
      {/* Clean background with subtle gradient */}
      <div className="fixed inset-0 bg-background" />
      <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
      
      {/* Dark navy sidebar */}
      <aside className="relative w-64 border-r border-sidebar-border bg-sidebar flex flex-col shadow-xl z-10">
        <div className="p-6 border-b border-sidebar-border">
          <h1 className="text-2xl font-heading font-extrabold text-sidebar-foreground">
            Toggled
          </h1>
          <p className="text-xs text-sidebar-foreground/60 mt-1 font-medium tracking-wide">AI Content Creator</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {/* Workspace Button */}
          <button
            onClick={() => setWorkspaceDrawerOpen(true)}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 w-full",
              "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
                  "group flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                <span className="font-medium text-sm">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-2">
          <Button
            variant="ghost"
            onClick={toggleTheme}
            className="w-full justify-start gap-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
            className="w-full justify-start gap-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="h-4 w-4" />
            <span className="text-sm">Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative flex-1 overflow-auto z-0">
        <div className="relative z-10">
          {children}
        </div>
      </main>

      {/* Workspace Drawer */}
      <WorkspaceDrawer open={workspaceDrawerOpen} onOpenChange={setWorkspaceDrawerOpen} />
    </div>
  );
}
