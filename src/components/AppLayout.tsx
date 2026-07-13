import { ReactNode } from "react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { WorkspaceChromeNav } from "@/components/WorkspaceChromeNav";

interface AppLayoutProps {
  children: ReactNode;
  /** Pass null to hide the top bar (e.g. full-screen creative editor). Omit for workspace chrome nav. */
  header?: ReactNode | null;
  sidebarDefaultOpen?: boolean;
  sidebarUseCookie?: boolean;
  /** When false, main content is full-bleed (no p-6) for pages that manage their own padding. */
  mainPadding?: boolean;
}

export function AppLayout({
  children,
  header,
  sidebarDefaultOpen = false,
  sidebarUseCookie = false,
  mainPadding = true,
}: AppLayoutProps) {
  return (
    <SidebarProvider defaultOpen={sidebarDefaultOpen} useCookie={sidebarUseCookie} className="min-w-0 h-svh max-h-svh overflow-hidden">
      <SidebarInset className="flex h-full min-h-0 w-full min-w-0 max-w-none flex-col overflow-hidden">
        {header !== null && (
          <header className="sticky top-0 z-30 w-full shrink-0 border-b border-[#cac8ce]/80 bg-[#DDDCDD] dark:bg-[#575464] dark:border-[#6b677a]/80">
            {header ?? <WorkspaceChromeNav />}
          </header>
        )}
        <main
          className={
            mainPadding
              ? "flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-y-auto p-6"
              : "flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden p-0"
          }
          style={
            mainPadding
              ? {
                  backgroundImage: "var(--gradient-primary)",
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "120% 55%",
                  backgroundPosition: "50% -20%",
                }
              : undefined
          }
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
