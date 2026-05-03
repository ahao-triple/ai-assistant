/**
 * 文件说明：路由守卫组件，根据登录态和角色控制页面是否允许访问。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Navigate } from 'react-router-dom';
import type { User } from '../types';

export function ProtectedRoute({
  user,
  adminOnly = false,
  children,
}: {
  user: User | null;
  adminOnly?: boolean;
  children: React.ReactNode;
}) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/chat" replace />;
  }

  return <>{children}</>;
}
