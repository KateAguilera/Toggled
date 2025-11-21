import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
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
import UploadVideo from "./pages/UploadVideo";
import VideoContentDetail from "./pages/VideoContentDetail";
import Calendar from "./pages/Calendar";
import Settings from "./pages/Settings";
import PublishingLogs from "./pages/PublishingLogs";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
            <Route path="/brands/new" element={<ProtectedRoute><AppLayout><NewBrand /></AppLayout></ProtectedRoute>} />
            <Route path="/brands/:id" element={<ProtectedRoute><AppLayout><BrandDetail /></AppLayout></ProtectedRoute>} />
            <Route path="/brands/:id/kit" element={<ProtectedRoute><AppLayout><BrandKit /></AppLayout></ProtectedRoute>} />
            <Route path="/create" element={<ProtectedRoute><AppLayout><Create /></AppLayout></ProtectedRoute>} />
            <Route path="/content" element={<ProtectedRoute><AppLayout><Content /></AppLayout></ProtectedRoute>} />
            <Route path="/content/:id" element={<ProtectedRoute><AppLayout><ContentDetail /></AppLayout></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute><AppLayout><MyRequests /></AppLayout></ProtectedRoute>} />
            <Route path="/templates" element={<ProtectedRoute><AppLayout><Templates /></AppLayout></ProtectedRoute>} />
            <Route path="/templates/:id" element={<ProtectedRoute><AppLayout><TemplateDetail /></AppLayout></ProtectedRoute>} />
            <Route path="/upload-video" element={<ProtectedRoute><AppLayout><UploadVideo /></AppLayout></ProtectedRoute>} />
            <Route path="/video/:id" element={<ProtectedRoute><AppLayout><VideoContentDetail /></AppLayout></ProtectedRoute>} />
            <Route path="/calendar" element={<ProtectedRoute><AppLayout><Calendar /></AppLayout></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
            <Route path="/logs" element={<ProtectedRoute><AppLayout><PublishingLogs /></AppLayout></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;