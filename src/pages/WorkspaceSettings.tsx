import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, KeyRound } from "lucide-react";
import "@/styles/campaignsHome.css";

export default function WorkspaceSettings() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (currentWorkspace) {
      setName(currentWorkspace.name);
    }
  }, [currentWorkspace]);

  const handleSave = async () => {
    if (!currentWorkspace || !name.trim()) return;

    try {
      setLoading(true);

      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('workspaces')
        .update({ name: name.trim() })
        .eq('id', currentWorkspace.id)
        .eq('owner_id', user.id);

      if (error) throw error;

      await refreshWorkspaces();

      toast({
        title: "Success",
        description: "Workspace name updated"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update workspace';
      console.error('Error updating workspace:', error);
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;

    try {
      setResettingPassword(true);

      const { error } = await supabase.auth.resetPasswordForEmail(user.email);

      if (error) throw error;

      toast({
        title: "Password reset email sent",
        description: "Check your inbox for the reset link"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send reset email';
      console.error('Error sending password reset:', error);
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
    } finally {
      setResettingPassword(false);
    }
  };

  if (!currentWorkspace) {
    return (
      <AppLayout>
        <div
          className="campaigns-home"
          style={{ minHeight: "100%", background: "var(--c3)", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <p style={{ color: "var(--text-2)" }}>No workspace selected</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout mainPadding={false}>
      <div
        className="campaigns-home"
        style={{ minHeight: "100%", background: "var(--c3)", flex: 1 }}
      >
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "2.5rem 1.25rem" }}>
          {/* Page header */}
          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 700, color: "var(--text)", lineHeight: 1.2, marginBottom: "0.35rem" }}>
              Settings
            </h1>
            <p style={{ color: "var(--text-2)", fontSize: "0.9rem" }}>
              Manage your account and workspace
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Workspace name card */}
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r)",
                padding: "1.5rem",
              }}
            >
              <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-2)", marginBottom: "0.75rem" }}>
                Workspace
              </p>
              <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text)", marginBottom: "0.25rem" }}>
                Workspace name
              </p>
              <p style={{ fontSize: "0.85rem", color: "var(--text-2)", marginBottom: "1rem" }}>
                Change the name of your current workspace
              </p>
              <div style={{ marginBottom: "1rem" }}>
                <label
                  htmlFor="ws-name"
                  style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text)", marginBottom: "0.4rem" }}
                >
                  Name
                </label>
                <input
                  id="ws-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Workspace"
                  style={{
                    width: "100%",
                    background: "var(--input)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-sm)",
                    color: "var(--text)",
                    padding: "0.5rem 0.75rem",
                    fontSize: "0.9rem",
                    outline: "none",
                    fontFamily: "inherit",
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={loading || !name.trim()}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background: loading || !name.trim() ? "var(--border)" : "var(--lime)",
                  color: "#1a1820",
                  border: "none",
                  borderRadius: "var(--r-pill)",
                  padding: "0.5rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  cursor: loading || !name.trim() ? "not-allowed" : "pointer",
                  opacity: loading || !name.trim() ? 0.6 : 1,
                  fontFamily: "inherit",
                  transition: "opacity 0.15s",
                }}
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save changes
              </button>
            </div>

            {/* Security card */}
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r)",
                padding: "1.5rem",
              }}
            >
              <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-2)", marginBottom: "0.75rem" }}>
                Security
              </p>
              <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text)", marginBottom: "0.25rem" }}>
                Password
              </p>
              <p style={{ fontSize: "0.85rem", color: "var(--text-2)", marginBottom: "1rem" }}>
                A reset link will be sent to <span style={{ color: "var(--text)", fontWeight: 500 }}>{user?.email}</span>
              </p>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={resettingPassword}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background: "transparent",
                  color: "var(--text)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-pill)",
                  padding: "0.5rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  cursor: resettingPassword ? "not-allowed" : "pointer",
                  opacity: resettingPassword ? 0.6 : 1,
                  fontFamily: "inherit",
                  transition: "opacity 0.15s",
                }}
              >
                {resettingPassword
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <KeyRound className="h-3.5 w-3.5" />
                }
                Reset password
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
