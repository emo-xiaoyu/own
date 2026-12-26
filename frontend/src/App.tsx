import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

import { AdminLayout } from "@/components/layout/AdminLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";

import { BlindBagPage } from "@/pages/public/BlindBagPage";
import { DexPage } from "@/pages/public/DexPage";
import { SkinImporterPage } from "@/pages/dev/SkinImporterPage";
import { BlogPage } from "@/pages/public/BlogPage";
import { HomePage } from "@/pages/public/HomePage";
import { NoteDetailPage } from "@/pages/public/NoteDetailPage";
import { NotesPage as PublicNotesPage } from "@/pages/public/NotesPage";
import { PostDetailPage } from "@/pages/public/PostDetailPage";
import { MobileBotPage } from "@/pages/mobile/MobileBotPage";
import { LoginPage } from "@/pages/LoginPage";
import { ChatPage } from "@/pages/admin/ChatPage";
import { CodingAgentPage } from "@/pages/admin/CodingAgentPage";
import { DashboardPage } from "@/pages/admin/DashboardPage";
import { DigestsPage } from "@/pages/admin/DigestsPage";
import { LearningPage } from "@/pages/admin/LearningPage";
import { MailPage } from "@/pages/admin/MailPage";
import { MediaStudioPage } from "@/pages/admin/MediaStudioPage";
import { NotesPage } from "@/pages/admin/NotesPage";
import { PostsPage } from "@/pages/admin/PostsPage";
import { ProjectsPage } from "@/pages/admin/ProjectsPage";
import { SettingsPage } from "@/pages/admin/SettingsPage";
import { TodosPage } from "@/pages/admin/TodosPage";
import { VaultPage } from "@/pages/admin/VaultPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

/** 已登录才能访问工作台 */
function RequireAuth() {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** 启动时校验 token 有效性，顺便拿到用户信息 */
function SessionBootstrap() {
  const token = useAuth((s) => s.token);
  const setUser = useAuth((s) => s.setUser);
  const logout = useAuth((s) => s.logout);

  useEffect(() => {
    if (!token) return;
    api
      .get<{ id: number; username: string }>("/auth/me")
      .then((resp) => setUser(resp.data))
      .catch(() => logout());
  }, [token, setUser, logout]);

  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <SessionBootstrap />
        <BrowserRouter>
          <Routes>
            {/* 免安装手机端 Bot H5 指挥台（独立全屏，适配手机单手操作 / PWA） */}
            <Route path="/m" element={<MobileBotPage />} />

            {/* 公开区 */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<PostDetailPage />} />
              <Route path="/notes" element={<PublicNotesPage />} />
              <Route path="/notes/:id" element={<NoteDetailPage />} />
              <Route path="/bag" element={<BlindBagPage />} />
              <Route path="/dex" element={<DexPage />} />
              {import.meta.env.DEV && <Route path="/skin-importer" element={<SkinImporterPage />} />}
            </Route>

            <Route path="/login" element={<LoginPage />} />

            {/* 工作台（需登录） */}
            <Route element={<RequireAuth />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<DashboardPage />} />
                <Route path="/admin/notes" element={<NotesPage />} />
                <Route path="/admin/todos" element={<TodosPage />} />
                <Route path="/admin/projects" element={<ProjectsPage />} />
                <Route path="/admin/digests" element={<DigestsPage />} />
                <Route path="/admin/learning" element={<LearningPage />} />
                <Route path="/admin/media" element={<MediaStudioPage />} />
                <Route path="/admin/coding" element={<CodingAgentPage />} />
                <Route path="/admin/mail" element={<MailPage />} />
                <Route path="/admin/vault" element={<VaultPage />} />
                <Route path="/admin/posts" element={<PostsPage />} />
                <Route path="/admin/chat" element={<ChatPage />} />
                <Route path="/admin/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
