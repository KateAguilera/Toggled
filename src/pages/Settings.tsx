import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import {
  Linkedin,
  CheckCircle,
  XCircle,
  User,
  Mail,
  Building,
  Moon,
  Sun,
  Monitor,
  Settings as SettingsIcon,
  Link as LinkIcon,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface Integration {
  id: string;
  platform: string;
  platform_username: string | null;
  created_at: string;
}

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [linkedinIntegration, setLinkedinIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchIntegrations();
  }, []);

  useEffect(() => {
    const integrationStatus = searchParams.get('integration');
    const platform = searchParams.get('platform');

    if (integrationStatus === 'success' && platform === 'linkedin') {
      toast({
        title: "LinkedIn Connected",
        description: "Your LinkedIn account has been successfully connected.",
      });
      setSearchParams({}, { replace: true });
      fetchIntegrations();
    }
  }, [searchParams.get('integration'), searchParams.get('platform')]);

  const fetchIntegrations = async () => {
    try {
      if (!user) return;

      const { data, error } = await supabase.rpc('get_user_integrations_safe');

      if (error) throw error;
      
      const linkedinData = data?.find((integration: Integration) => integration.platform === 'linkedin');
      setLinkedinIntegration(linkedinData || null);
    } catch {
      // Integration fetch failed silently
    } finally {
      setLoading(false);
    }
  };

  const handleConnectLinkedIn = async () => {
    try {
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to connect LinkedIn.",
          variant: "destructive",
        });
        return;
      }

      const clientId = import.meta.env.VITE_LINKEDIN_CLIENT_ID;
      if (!clientId) {
        toast({
          title: "Configuration Error",
          description: "LinkedIn client ID is not configured. Set VITE_LINKEDIN_CLIENT_ID.",
          variant: "destructive",
        });
        return;
      }
      const redirectUri = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/linkedin-oauth-callback`;
      const scope = 'openid profile email w_member_social';

      // Generate a cryptographically random CSRF token for the OAuth state parameter.
      // Include the user ID so the callback can associate the token, but prefix with
      // a random value so the state is unpredictable.
      const csrfToken = crypto.randomUUID();
      const state = `${csrfToken}:${user.id}`;
      sessionStorage.setItem('linkedin_oauth_state', state);

      const authUrl = `https://www.linkedin.com/oauth/v2/authorization?` +
        `response_type=code&` +
        `client_id=${encodeURIComponent(clientId)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${encodeURIComponent(state)}`;

      window.location.href = authUrl;
    } catch {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to LinkedIn. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDisconnect = async () => {
    if (!linkedinIntegration) return;
    
    setDisconnecting(true);
    try {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('user_integrations')
        .delete()
        .eq('id', linkedinIntegration.id)
        .eq('user_id', user.id);

      if (error) throw error;

      setLinkedinIntegration(null);
      setShowDisconnectDialog(false);
      
      toast({
        title: "LinkedIn Disconnected",
        description: "Your LinkedIn account has been disconnected.",
      });
    } catch {
      toast({
        title: "Disconnection Failed",
        description: "Failed to disconnect LinkedIn. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex h-full">
        {/* Settings Sidebar */}
        <aside className="w-64 border-r bg-card/50 p-6 space-y-6">
          <div className="flex items-center gap-2 mb-6">
            <SettingsIcon className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Settings</h2>
          </div>

          <nav className="space-y-1">
            <a href="#integrations" className="block px-3 py-2 rounded-lg hover:bg-muted transition-colors">
              <div className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Integrations</span>
              </div>
            </a>
            <a href="#account" className="block px-3 py-2 rounded-lg hover:bg-muted transition-colors">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="text-sm font-medium">Account</span>
              </div>
            </a>
            <a href="#workspace" className="block px-3 py-2 rounded-lg hover:bg-muted transition-colors">
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                <span className="text-sm font-medium">Workspace</span>
              </div>
            </a>
            <a href="#appearance" className="block px-3 py-2 rounded-lg hover:bg-muted transition-colors">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4" />
                <span className="text-sm font-medium">Appearance</span>
              </div>
            </a>
          </nav>
        </aside>

        {/* Settings Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl p-8 space-y-8">
            {/* Header */}
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
              <p className="text-muted-foreground">Manage your account and application preferences</p>
            </div>

            <Separator />

            {/* Integrations Section */}
            <section id="integrations" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold mb-2">Integrations</h2>
                <p className="text-muted-foreground">
                  Connect your social media accounts to publish content directly
                </p>
              </div>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#0A66C2] rounded-xl">
                        <Linkedin className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <CardTitle>LinkedIn</CardTitle>
                        <CardDescription>
                          {linkedinIntegration
                            ? `Connected as ${linkedinIntegration.platform_username || 'User'}`
                            : 'Connect your LinkedIn account to publish posts'}
                        </CardDescription>
                      </div>
                    </div>
                    
                    {linkedinIntegration ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                </CardHeader>
                
                <CardContent>
                  {linkedinIntegration ? (
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        Connected on {new Date(linkedinIntegration.created_at).toLocaleDateString()}
                      </div>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowDisconnectDialog(true)}
                        disabled={disconnecting}
                      >
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <Button onClick={handleConnectLinkedIn}>
                      Connect LinkedIn
                    </Button>
                  )}
                </CardContent>
              </Card>
            </section>

            <Separator />

            {/* Account Section */}
            <section id="account" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold mb-2">Account Settings</h2>
                <p className="text-muted-foreground">Manage your account information</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>Your account details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="email" className="flex items-center gap-2 mb-2">
                      <Mail className="h-4 w-4" />
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Your email cannot be changed
                    </p>
                  </div>
                </CardContent>
              </Card>
            </section>

            <Separator />

            {/* Workspace Section */}
            <section id="workspace" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold mb-2">Workspace Settings</h2>
                <p className="text-muted-foreground">Manage your workspace preferences</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Workspace Configuration</CardTitle>
                  <CardDescription>Configure workspace settings and preferences</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Workspace management features coming soon
                  </p>
                </CardContent>
              </Card>
            </section>

            <Separator />

            {/* Appearance Section */}
            <section id="appearance" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold mb-2">Appearance</h2>
                <p className="text-muted-foreground">Customize how the application looks</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Theme</CardTitle>
                  <CardDescription>Select your preferred color theme</CardDescription>
                </CardHeader>
                <CardContent>
                  <RadioGroup value={theme} onValueChange={setTheme}>
                    <div className="space-y-3">
                      <Label
                        htmlFor="light"
                        className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="light" id="light" />
                          <Sun className="h-5 w-5" />
                          <div>
                            <p className="font-medium">Light</p>
                            <p className="text-sm text-muted-foreground">Bright and clean interface</p>
                          </div>
                        </div>
                      </Label>

                      <Label
                        htmlFor="dark"
                        className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="dark" id="dark" />
                          <Moon className="h-5 w-5" />
                          <div>
                            <p className="font-medium">Dark</p>
                            <p className="text-sm text-muted-foreground">Easy on the eyes</p>
                          </div>
                        </div>
                      </Label>

                      <Label
                        htmlFor="system"
                        className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="system" id="system" />
                          <Monitor className="h-5 w-5" />
                          <div>
                            <p className="font-medium">System</p>
                            <p className="text-sm text-muted-foreground">Use system preference</p>
                          </div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </section>
          </div>
        </main>
      </div>

      <AlertDialog open={showDisconnectDialog} onOpenChange={setShowDisconnectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect LinkedIn?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove your LinkedIn integration. You won't be able to publish to LinkedIn until you reconnect.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDisconnect} disabled={disconnecting}>
              {disconnecting ? 'Disconnecting...' : 'Disconnect'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
