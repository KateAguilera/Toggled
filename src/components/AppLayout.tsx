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
  { name: "AI Templates", href: "/templates", icon: LayoutTemplate },
  { name: "Visual Layouts", href: "/visual-templates", icon: LayoutTemplate },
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
      {/* Animated gradient background */}
      <div className="fixed inset-0 bg-gradient-to-br from-[hsl(220,20%,20%)] via-background to-[hsl(210,80%,45%)] opacity-95" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.1),transparent_50%)]" />
      
      {/* Sidebar */}
      <aside className="relative w-64 border-r border-border/50 bg-card/95 backdrop-blur-xl flex flex-col shadow-elegant z-10">
        <div className="p-6 border-b border-border/50">
          <h1 className="text-2xl font-heading font-extrabold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-shimmer bg-[length:200%_auto]">
            Toggled
          </h1>
          <p className="text-xs text-muted-foreground mt-1 font-medium tracking-wide">AI Content Creator</p>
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
                  "group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ease-out",
                  isActive 
                    ? "bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]" 
                    : "text-foreground hover:bg-muted/70 hover:scale-[1.02] hover:shadow-md"
                )}
              >
                <item.icon className={cn(
                  "h-4 w-4 transition-transform duration-300",
                  isActive ? "scale-110" : "group-hover:scale-110"
                )} />
                <span className="font-semibold text-sm">{item.name}</span>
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
