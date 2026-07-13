/*
 * URL Structure — UUID vs Slug Assessment
 * ========================================
 * Routes like /workspaces/:workspaceId/home use UUID v4 identifiers, e.g.
 *   /workspaces/f148c0dd-6eea-467e-9e72-d73ac92410f8/home
 *
 * Security: NOT an issue. UUID v4 values are 122 bits of randomness — not sequential
 * and not guessable by enumeration. All workspace routes are additionally protected by
 * <ProtectedRoute>, so even knowing a UUID grants no access without authentication.
 *
 * UX: Minor aesthetic issue only. These are authenticated app routes (not public pages),
 * so SEO and link-sharing are not concerns. Users rarely see or type these URLs directly.
 *
 * Future improvement (not urgent): Human-readable slugs (e.g. /workspaces/acme-inc/home)
 * would be nicer for bookmarks, support tickets, and debugging. This would require:
 *   1. A unique 'slug' column on the workspaces table (with DB uniqueness constraint)
 *   2. A slug-generation strategy on workspace creation (handle collisions)
 *   3. Lookup-by-slug in WorkspaceContext instead of lookup-by-id
 *   4. A migration that backfills slugs for existing workspaces
 * Recommend tackling this as a dedicated feature ticket, not as part of a bug fix.
 */
import { ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { OnboardingCompleteGate } from "@/components/OnboardingCompleteGate";
import { SubscriptionGate } from "@/components/SubscriptionGate";
import { PostAuthRedirect } from "@/components/PostAuthRedirect";
import { AdminProtectedRoute } from "@/components/AdminProtectedRoute";
import { WorkspaceAccessGate } from "@/components/WorkspaceAccessGate";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Auth from "./pages/Auth";
import Content from "./pages/Content";
import ContentDetail from "./pages/ContentDetail";
import MyRequests from "./pages/MyRequests";
import Templates from "./pages/Templates";
import TemplateDetail from "./pages/TemplateDetail";
import VisualTemplates from "./pages/VisualTemplates";
import VisualTemplateDetail from "./pages/VisualTemplateDetail";
import UploadVideo from "./pages/UploadVideo";
import VideoContentDetail from "./pages/VideoContentDetail";
import Calendar from "./pages/Calendar";
import Settings from "./pages/Settings";
import PublishingLogs from "./pages/PublishingLogs";
import BrandDNA from "./pages/BrandDNA";
import WorkspaceSettings from "./pages/WorkspaceSettings";
import Home from "./pages/Home";
import Campaigns from "./pages/Campaigns";
import CampaignLibraryDetail from "./pages/CampaignLibraryDetail";
import BrandTemplateSetup from "./pages/BrandTemplateSetup";
import CampaignEditorRedirect from "./pages/CampaignEditorRedirect";
import CreativeEditor from "./pages/CreativeEditor";
import PublicCampaigns from "./pages/PublicCampaigns";
import PublicCreativeDraft from "./pages/PublicCreativeDraft";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Pricing from "./pages/Pricing";
import Landing from "./pages/Landing";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import { AdminLayout } from "./layouts/AdminLayout";
import { FirstRunTourProvider } from "@/contexts/FirstRunTourContext";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";

const queryClient = new QueryClient();

function Gate({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <OnboardingCompleteGate>
        <SubscriptionGate>{children}</SubscriptionGate>
      </OnboardingCompleteGate>
    </ProtectedRoute>
  );
}

function OnboardingGate({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <OnboardingCompleteGate>{children}</OnboardingCompleteGate>
    </ProtectedRoute>
  );
}

/** Safe redirect that uses React Router params instead of raw window.location */
function VideoContentRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/video/${id ?? ""}`} replace />;
}

/** Main app routes; wrapped in WorkspaceProvider (admin at `/admin` is outside this tree). */
function WorkspaceAppRoutes() {
  return (
    <WorkspaceProvider>
      <FirstRunTourProvider>
        <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <PostAuthRedirect />
            </ProtectedRoute>
          }
        />
        <Route path="/auth" element={<Auth />} />
        <Route
          path="/onboarding/:workspaceId"
          element={
            <ProtectedRoute>
              <WorkspaceAccessGate>
                <Onboarding />
              </WorkspaceAccessGate>
            </ProtectedRoute>
          }
        />

        <Route
          path="/pricing"
          element={
            SUBSCRIPTION_GATE_ENABLED ? (
              <OnboardingGate>
                <Pricing />
              </OnboardingGate>
            ) : (
              <Navigate to="/app" replace />
            )
          }
        />

        {/* Content Creation & Management */}
        <Route
          path="/content"
          element={
            <Gate>
              <Content />
            </Gate>
          }
        />
        <Route
          path="/content/:id"
          element={
            <Gate>
              <ContentDetail />
            </Gate>
          }
        />
        <Route
          path="/history"
          element={
            <Gate>
              <MyRequests />
            </Gate>
          }
        />
        <Route path="/requests" element={<Navigate to="/history" replace />} />

        {/* Templates */}
        <Route
          path="/templates"
          element={
            <Gate>
              <VisualTemplates />
            </Gate>
          }
        />
        <Route
          path="/templates/:id"
          element={
            <Gate>
              <VisualTemplateDetail />
            </Gate>
          }
        />
        <Route
          path="/ai-templates"
          element={
            <Gate>
              <Templates />
            </Gate>
          }
        />
        <Route
          path="/ai-templates/:id"
          element={
            <Gate>
              <TemplateDetail />
            </Gate>
          }
        />

        {/* Video */}
        <Route
          path="/upload-video"
          element={
            <Gate>
              <UploadVideo />
            </Gate>
          }
        />
        <Route
          path="/video/:id"
          element={
            <Gate>
              <VideoContentDetail />
            </Gate>
          }
        />
        <Route path="/video-content/:id" element={<VideoContentRedirect />} />

        {/* Planning & Settings — Calendar kept for future Instagram scheduling; hidden from sidebar */}
        <Route
          path="/calendar"
          element={
            <Gate>
              <Calendar />
            </Gate>
          }
        />
        <Route
          path="/settings"
          element={
            <OnboardingGate>
              <Settings />
            </OnboardingGate>
          }
        />
        <Route
          path="/logs"
          element={
            <Gate>
              <PublishingLogs />
            </Gate>
          }
        />
        <Route
          path="/brand-dna"
          element={
            <Gate>
              <BrandDNA />
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/brand-dna"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <BrandDNA />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/brand-templates"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <BrandTemplateSetup />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/content-lab"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <Navigate to="../home" replace />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/this-week"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <Navigate to="../home" replace />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/home"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <Home />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/campaigns"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <Campaigns />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/campaign-library/:definitionId"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <CampaignLibraryDetail />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/create-content"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <Navigate to="../home" replace />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/public-campaigns"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <PublicCampaigns />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/public-campaigns/draft/:draftId"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <PublicCreativeDraft />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/campaigns/:campaignId"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <CampaignEditorRedirect />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspaces/:workspaceId/campaigns/:campaignId/creatives/:creativeId"
          element={
            <Gate>
              <WorkspaceAccessGate>
                <CreativeEditor />
              </WorkspaceAccessGate>
            </Gate>
          }
        />
        <Route
          path="/workspace-settings"
          element={
            <Gate>
              <WorkspaceSettings />
            </Gate>
          }
        />
        <Route
          path="/template-preview"
          element={<Navigate to="/admin" replace />}
        />
        <Route
          path="/feed-preview"
          element={<Navigate to="/admin" replace />}
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
      </FirstRunTourProvider>
    </WorkspaceProvider>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <SonnerToaster />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route
                path="/admin"
                element={
                  <AdminProtectedRoute>
                    <AdminLayout />
                  </AdminProtectedRoute>
                }
              />
              <Route path="*" element={<WorkspaceAppRoutes />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
