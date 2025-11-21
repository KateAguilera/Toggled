import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Linkedin, CheckCircle, XCircle } from "lucide-react";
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

interface Integration {
  id: string;
  platform: string;
  platform_username: string | null;
  created_at: string;
}

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [linkedinIntegration, setLinkedinIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchIntegrations();
    
    // Check for success callback
    const integrationStatus = searchParams.get('integration');
    const platform = searchParams.get('platform');
    
    if (integrationStatus === 'success' && platform === 'linkedin') {
      toast({
        title: "LinkedIn Connected",
        description: "Your LinkedIn account has been successfully connected.",
      });
      // Clear the query params
      setSearchParams({});
      // Refresh integrations
      fetchIntegrations();
    }
  }, [searchParams]);

  const fetchIntegrations = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Use the secure RPC function that doesn't expose access tokens
      const { data, error } = await supabase.rpc('get_user_integrations_safe');

      if (error) throw error;
      
      // Find the LinkedIn integration from the safe data
      const linkedinData = data?.find((integration: any) => integration.platform === 'linkedin');
      setLinkedinIntegration(linkedinData || null);
    } catch (error) {
      console.error('Error fetching integrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectLinkedIn = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to connect LinkedIn.",
          variant: "destructive",
        });
        return;
      }

      const clientId = '78fh5zcxm5bwq5'; // LinkedIn OAuth Client ID (public)
      const redirectUri = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/linkedin-oauth-callback`;
      const scope = 'openid profile email w_member_social';
      const state = user.id;

      // Construct the authorization URL
      const authUrl = `https://www.linkedin.com/oauth/v2/authorization?` +
        `response_type=code&` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      console.log('LinkedIn OAuth Configuration:', {
        clientId,
        redirectUri,
        scope,
        authUrl: authUrl.substring(0, 100) + '...' // Log partial URL for debugging
      });

      // Redirect to LinkedIn authorization
      window.location.href = authUrl;
    } catch (error) {
      console.error('Error initiating LinkedIn OAuth:', error);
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
      const { error } = await supabase
        .from('user_integrations')
        .delete()
        .eq('id', linkedinIntegration.id);

      if (error) throw error;

      setLinkedinIntegration(null);
      setShowDisconnectDialog(false);
      
      toast({
        title: "LinkedIn Disconnected",
        description: "Your LinkedIn account has been disconnected.",
      });
    } catch (error) {
      console.error('Error disconnecting:', error);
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
        <div className="container max-w-4xl py-8">
          <h1 className="text-3xl font-bold mb-8">Settings</h1>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container max-w-4xl py-8">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>
        
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-semibold mb-4">Integrations</h2>
            <p className="text-muted-foreground mb-6">
              Connect your social media accounts to publish content directly from this platform.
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
      </div>
    </AppLayout>
  );
}
