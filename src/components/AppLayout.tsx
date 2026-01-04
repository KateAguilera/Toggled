import { ReactNode, useState } from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { CreateWorkspaceModal } from "@/components/CreateWorkspaceModal";
import { Separator } from "@/components/ui/separator";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [createModalOpen, setCreateModalOpen] = useState(false);

  return (
    <SidebarProvider>
      <WorkspaceSidebar onCreateWorkspace={() => setCreateModalOpen(true)} />
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4 lg:h-[60px] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
        </header>
        <main className="flex-1 p-6">
          {children}
        </main>
      </SidebarInset>
      <CreateWorkspaceModal open={createModalOpen} onOpenChange={setCreateModalOpen} />
    </SidebarProvider>
  );
}
