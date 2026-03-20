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
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Create from "./pages/Create";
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
import ContentLab from "./pages/ContentLab";
import Home from "./pages/Home";
import CampaignDetail from "./pages/CampaignDetail";
import CreativeEditor from "./pages/CreativeEditor";
import PublicCampaigns from "./pages/PublicCampaigns";
import PublicCreativeDraft from "./pages/PublicCreativeDraft";
import TemplatePreviewPage from "./pages/TemplatePreviewPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

/** Safe redirect that uses React Router params instead of raw window.location */
function VideoContentRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/video/${id ?? ''}`} replace />;
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <BrowserRouter>
          <AuthProvider>
            <WorkspaceProvider>
              <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              
              {/* Content Creation & Management */}
              <Route path="/create" element={<ProtectedRoute><Create /></ProtectedRoute>} />
              <Route path="/content" element={<ProtectedRoute><Content /></ProtectedRoute>} />
              <Route path="/content/:id" element={<ProtectedRoute><ContentDetail /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
              <Route path="/requests" element={<Navigate to="/history" replace />} />
              
              {/* Templates */}
              <Route path="/templates" element={<ProtectedRoute><VisualTemplates /></ProtectedRoute>} />
              <Route path="/templates/:id" element={<ProtectedRoute><VisualTemplateDetail /></ProtectedRoute>} />
              <Route path="/ai-templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
              <Route path="/ai-templates/:id" element={<ProtectedRoute><TemplateDetail /></ProtectedRoute>} />
              
              {/* Video */}
              <Route path="/upload-video" element={<ProtectedRoute><UploadVideo /></ProtectedRoute>} />
              <Route path="/video/:id" element={<ProtectedRoute><VideoContentDetail /></ProtectedRoute>} />
              <Route path="/video-content/:id" element={<VideoContentRedirect />} />

              {/* Planning & Settings */}
              <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/logs" element={<ProtectedRoute><PublishingLogs /></ProtectedRoute>} />
              <Route path="/brand-dna" element={<ProtectedRoute><BrandDNA /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/brand-dna" element={<ProtectedRoute><BrandDNA /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/content-lab" element={<ProtectedRoute><ContentLab /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/public-campaigns" element={<ProtectedRoute><PublicCampaigns /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/public-campaigns/draft/:draftId" element={<ProtectedRoute><PublicCreativeDraft /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/campaigns/:campaignId" element={<ProtectedRoute><CampaignDetail /></ProtectedRoute>} />
              <Route path="/workspaces/:workspaceId/campaigns/:campaignId/creatives/:creativeId" element={<ProtectedRoute><CreativeEditor /></ProtectedRoute>} />
              <Route path="/workspace-settings" element={<ProtectedRoute><WorkspaceSettings /></ProtectedRoute>} />
              <Route path="/template-preview" element={<ProtectedRoute><TemplatePreviewPage /></ProtectedRoute>} />
              
              <Route path="*" element={<NotFound />} />
              </Routes>
            </WorkspaceProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
