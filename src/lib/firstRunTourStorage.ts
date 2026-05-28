const COMPLETE_KEY = (workspaceId: string) => `toggled:first-run-tour:${workspaceId}`;
const SESSION_KEY = (workspaceId: string) => `toggled:first-run-tour-session:${workspaceId}`;

export function isFirstRunTourCompleted(workspaceId: string): boolean {
  return localStorage.getItem(COMPLETE_KEY(workspaceId)) === "1";
}

export function markFirstRunTourCompleted(workspaceId: string): void {
  localStorage.setItem(COMPLETE_KEY(workspaceId), "1");
  sessionStorage.removeItem(SESSION_KEY(workspaceId));
}

export function saveFirstRunTourStep(workspaceId: string, step: number): void {
  sessionStorage.setItem(SESSION_KEY(workspaceId), String(step));
}

export function getSavedFirstRunTourStep(workspaceId: string): number | null {
  const raw = sessionStorage.getItem(SESSION_KEY(workspaceId));
  if (raw == null) return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 0 || n > 8) return null;
  return n;
}

export function clearFirstRunTourSession(workspaceId: string): void {
  sessionStorage.removeItem(SESSION_KEY(workspaceId));
}
