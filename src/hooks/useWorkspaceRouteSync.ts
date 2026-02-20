import { useEffect } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";

/**
 * Keeps the workspace context aligned with the workspaceId present in the route.
 * If the workspace is already selected or the id is missing, no action is taken.
 */
export function useWorkspaceRouteSync(workspaceId?: string) {
  const { workspaces, currentWorkspace, selectWorkspace } = useWorkspace();

  useEffect(() => {
    if (!workspaceId || !workspaces?.length) return;
    if (currentWorkspace?.id === workspaceId) return;

    const targetWorkspace = workspaces.find((workspace) => workspace.id === workspaceId);
    if (targetWorkspace) {
      selectWorkspace(targetWorkspace);
    }
  }, [workspaceId, workspaces, currentWorkspace?.id, selectWorkspace]);
}


