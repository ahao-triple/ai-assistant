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
