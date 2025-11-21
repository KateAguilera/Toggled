import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import NewBrand from "./pages/NewBrand";
import BrandDetail from "./pages/BrandDetail";
import BrandKit from "./pages/BrandKit";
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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <WorkspaceProvider>
            <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/brands/new" element={<ProtectedRoute><NewBrand /></ProtectedRoute>} />
            <Route path="/brands/:id" element={<ProtectedRoute><BrandDetail /></ProtectedRoute>} />
            <Route path="/brands/:id/kit" element={<ProtectedRoute><BrandKit /></ProtectedRoute>} />
            <Route path="/create" element={<ProtectedRoute><Create /></ProtectedRoute>} />
            <Route path="/content" element={<ProtectedRoute><Content /></ProtectedRoute>} />
            <Route path="/content/:id" element={<ProtectedRoute><ContentDetail /></ProtectedRoute>} />
            <Route path="/requests" element={<Navigate to="/content" replace />} />
            <Route path="/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
            <Route path="/templates/:id" element={<ProtectedRoute><TemplateDetail /></ProtectedRoute>} />
            <Route path="/visual-templates" element={<ProtectedRoute><VisualTemplates /></ProtectedRoute>} />
            <Route path="/visual-templates/:id" element={<ProtectedRoute><VisualTemplateDetail /></ProtectedRoute>} />
            <Route path="/video-content/:id" element={<ProtectedRoute><VideoContentDetail /></ProtectedRoute>} />
            <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/logs" element={<ProtectedRoute><PublishingLogs /></ProtectedRoute>} />
            <Route path="/brand-dna" element={<ProtectedRoute><BrandDNA /></ProtectedRoute>} />
            <Route path="/workspace-settings" element={<ProtectedRoute><WorkspaceSettings /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
            </Routes>
          </WorkspaceProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;