import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PANEL_ROLES, useAuth } from './AuthContext';
import { FullPageLoader } from '@/components/ui/Loader';

/** Requires a signed-in admin/manager. */
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user || !PANEL_ROLES.includes(user.role)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Login/forgot pages: bounce signed-in users to the dashboard. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
