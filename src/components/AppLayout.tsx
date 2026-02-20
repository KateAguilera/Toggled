import { ReactNode, useState } from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { CreateWorkspaceModal } from "@/components/CreateWorkspaceModal";
import { Separator } from "@/components/ui/separator";

interface AppLayoutProps {
  children: ReactNode;
  header?: ReactNode | null;
  sidebarCollapsible?: "none" | "offcanvas" | "icon";
  sidebarDefaultOpen?: boolean;
  sidebarUseCookie?: boolean;
}

export function AppLayout({ children, header, sidebarCollapsible = "offcanvas", sidebarDefaultOpen = true, sidebarUseCookie = true }: AppLayoutProps) {
  const [createModalOpen, setCreateModalOpen] = useState(false);

  return (
    <SidebarProvider defaultOpen={sidebarDefaultOpen} useCookie={sidebarUseCookie}>
      <WorkspaceSidebar
        onCreateWorkspace={() => setCreateModalOpen(true)}
        collapsible={sidebarCollapsible}
      />
      <SidebarInset>
        {header !== null && (
          <header className="sticky top-0 z-10">
            {header ?? (
              <div className="flex h-14 items-center gap-3 border-b border-border/70 bg-card/90 px-4 shadow-sm backdrop-blur lg:h-[60px]">
                <SidebarTrigger className="-ml-1 rounded-[12px] border border-border/60 bg-muted/40 text-foreground hover:bg-muted/60" />
                <Separator orientation="vertical" className="mr-2 h-4" />
              </div>
            )}
          </header>
        )}
        <main
          className="flex-1 p-6"
          style={{
            backgroundImage: "var(--gradient-primary)",
            backgroundRepeat: "no-repeat",
            backgroundSize: "120% 55%",
            backgroundPosition: "50% -20%",
          }}
        >
          {children}
        </main>
      </SidebarInset>
      <CreateWorkspaceModal open={createModalOpen} onOpenChange={setCreateModalOpen} />
    </SidebarProvider>
  );
}
