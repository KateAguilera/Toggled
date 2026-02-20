import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function WorkspaceSettings() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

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
    } catch (error: any) {
      console.error('Error updating workspace:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update workspace",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentWorkspace) return;

    try {
      setDeleting(true);

      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', currentWorkspace.id)
        .eq('owner_id', user.id);

      if (error) throw error;

      toast({
        title: "Workspace deleted",
        description: "Your workspace has been deleted"
      });

      await refreshWorkspaces();
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Error deleting workspace:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete workspace",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!currentWorkspace) {
    return (
      <AppLayout>
        <div className="container max-w-4xl py-8">
          <p>No workspace selected</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container max-w-4xl py-8">
        <h1 className="text-3xl font-bold mb-2">Workspace Settings</h1>
        <p className="text-muted-foreground mb-8">
          Manage your workspace configuration
        </p>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workspace Name</CardTitle>
              <CardDescription>Change your workspace name</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Workspace"
                />
              </div>
              <Button onClick={handleSave} disabled={loading || !name.trim()}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </CardContent>
          </Card>

          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Permanently delete this workspace and all its data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Workspace
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete your
                      workspace and remove all associated data including brand DNA, assets,
                      content, and scheduled posts.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
