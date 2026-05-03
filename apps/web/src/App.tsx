/**
 * 文件说明：前端根组件，负责应用级初始化、路由树、主题切换和登录态恢复。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { ConfigProvider, Spin, theme as antdTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { apiClient } from './api/client';
import { getStoredToken, getStoredUser, setStoredAuth } from './auth/auth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './layout/AppLayout';
import { AdminKnowledgePage } from './pages/AdminKnowledgePage';
import { AdminHomePage } from './pages/AdminHomePage';
import { AdminPresetsPage } from './pages/AdminPresetsPage';
import { AdminPromptsPage } from './pages/AdminPromptsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { ChatPage } from './pages/ChatPage';
import { LoginPage } from './pages/LoginPage';
import type { User } from './types';

type ThemeMode = 'light' | 'dark';

export default function App() {
  // 首屏先从本地缓存恢复用户和主题，避免刷新后页面闪回未登录状态。
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    async function bootstrap() {
      // 如果本地没有 Token，说明用户尚未登录，不需要再访问后端验证。
      if (!getStoredToken()) {
        setLoading(false);
        return;
      }

      try {
        // 页面刷新后通过 /auth/me 重新确认登录态，并同步最新用户信息到本地缓存。
        const response = await apiClient.get('/auth/me');
        setStoredAuth(getStoredToken()!, response.data);
        setUser(response.data);
      } catch {
        // Token 失效时清空本地缓存，避免前端继续持有无效登录态。
        localStorage.clear();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    void bootstrap();
  }, []);

  useEffect(() => {
    // 主题切换结果同步到 html 根节点和 localStorage，保证刷新后仍能保留用户偏好。
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  if (loading) {
    return <Spin fullscreen />;
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        // 主题配置集中放在根组件，便于整个后台页面保持统一视觉语言。
        algorithm:
          theme === 'dark'
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: theme === 'dark' ? '#fafafa' : '#18181b',
          colorInfo: theme === 'dark' ? '#fafafa' : '#18181b',
          colorBgBase: theme === 'dark' ? '#09090b' : '#fafaf9',
          colorTextBase: theme === 'dark' ? '#f4f4f5' : '#18181b',
          borderRadius: 16,
          fontFamily:
            '"SF Pro Display", "PingFang SC", "Noto Sans SC", sans-serif',
        },
        components: {
          Card: {
            borderRadiusLG: 24,
          },
          Button: {
            borderRadius: 14,
            controlHeight: 42,
          },
          Input: {
            borderRadius: 14,
            controlHeight: 44,
          },
          Select: {
            borderRadius: 14,
            controlHeight: 44,
          },
          Layout: {
            bodyBg: 'transparent',
            siderBg: 'transparent',
            headerBg: 'transparent',
          },
          Segmented: {
            trackBg: theme === 'dark' ? '#18181b' : '#f4f4f5',
            itemSelectedBg: theme === 'dark' ? '#27272a' : '#ffffff',
          },
          Table: {
            headerBg: theme === 'dark' ? 'rgba(39,39,42,0.9)' : 'rgba(255,255,255,0.9)',
          },
        },
      }}
    >
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={setUser} />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute user={user}>
              <AppLayout
                user={user!}
                theme={theme}
                onToggleTheme={() =>
                  setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'))
                }
              >
                <Routes>
                  <Route path="/chat" element={<ChatPage user={user!} />} />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute user={user} adminOnly>
                        <AdminHomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute user={user} adminOnly>
                        <AdminUsersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/prompts"
                    element={
                      <ProtectedRoute user={user} adminOnly>
                        <AdminPromptsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/presets"
                    element={
                      <ProtectedRoute user={user} adminOnly>
                        <AdminPresetsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/knowledge"
                    element={
                      <ProtectedRoute user={user} adminOnly>
                        <AdminKnowledgePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/chat" replace />} />
                </Routes>
              </AppLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </ConfigProvider>
  );
}
