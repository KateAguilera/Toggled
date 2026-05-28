import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { ToggledWordmark } from "@/components/ToggledWordmark";

function isUnconfirmedEmailError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes("email not confirmed") || lower.includes("not confirmed");
}

function friendlyAuthError(message: string): string {
  if (isUnconfirmedEmailError(message)) {
    return "Sign-in didn't work yet — wait a few seconds and try again. No email verification is required for Toggled beta.";
  }
  return message;
}

async function trySignIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export default function Auth() {
  const [searchParams] = useSearchParams();
  const signupRequested = searchParams.get("signup") === "1";
  const [isLogin, setIsLogin] = useState(!signupRequested);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupComplete, setSignupComplete] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (signupRequested) {
      setIsLogin(false);
    }
  }, [signupRequested]);

  useEffect(() => {
    if (user) {
      navigate("/app");
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        let { error } = await trySignIn(email, password);

        // Auto-confirm runs on signup; retry once if the first attempt races the DB trigger.
        if (error && isUnconfirmedEmailError(error.message)) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          ({ error } = await trySignIn(email, password));
        }

        if (error) throw error;
        toast.success("Signed in successfully!");
        navigate("/app");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/app`,
          },
        });
        if (error) throw error;

        if (data.session) {
          toast.success("Welcome to Toggled!");
          navigate("/app");
          return;
        }

        // No session from signUp — auto-confirm trigger should allow immediate sign-in.
        const { data: signInData, error: signInError } = await trySignIn(email, password);
        if (!signInError && signInData.session) {
          toast.success("Welcome to Toggled!");
          navigate("/app");
          return;
        }

        if (signInError && !isUnconfirmedEmailError(signInError.message)) {
          throw signInError;
        }

        setSignupComplete(true);
      }
    } catch (error: unknown) {
      const raw = error instanceof Error ? error.message : "Authentication failed";
      toast.error(friendlyAuthError(raw));
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToSignIn = () => {
    setSignupComplete(false);
    setIsLogin(true);
    setPassword("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex flex-col items-center gap-1">
            <ToggledWordmark size="lg" />
            <p className="text-sm text-muted-foreground mt-1">On-brand content for your business</p>
          </div>
          {signupComplete ? (
            <>
              <CardTitle>Your account is ready</CardTitle>
              <CardDescription>
                Sign in with the email and password you just created — no inbox step needed.
              </CardDescription>
            </>
          ) : (
            <>
              <CardTitle>{isLogin ? "Welcome Back" : "Create Account"}</CardTitle>
              <CardDescription>
                {isLogin ? "Sign in to continue" : "Sign up to get started"}
              </CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent>
          {signupComplete ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Use <span className="font-medium text-foreground">{email}</span> to sign in.
              </p>
              <Button type="button" className="w-full" onClick={handleContinueToSignIn}>
                Sign in
              </Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? isLogin
                      ? "Signing in…"
                      : "Creating account…"
                    : isLogin
                      ? "Sign In"
                      : "Sign Up"}
                </Button>
              </form>
              <div className="mt-4 text-center text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setSignupComplete(false);
                  }}
                  className="text-primary hover:underline"
                >
                  {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                </button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
