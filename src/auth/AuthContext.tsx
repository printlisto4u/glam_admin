import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  api,
  refreshAccessToken,
  setAccessToken,
  setAuthFailureHandler,
  type ApiEnvelope,
  type AuthUser,
} from '@/lib/api';

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Roles allowed inside the admin panel (employees use the portal on the website). */
export const PANEL_ROLES: AuthUser['role'][] = ['admin', 'manager'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clear);
    // Restore session from the httpOnly refresh cookie
    (async () => {
      try {
        await refreshAccessToken();
        const { data } = await api.get<ApiEnvelope<{ user: AuthUser }>>('/auth/me');
        setUser(data.data.user);
      } catch {
        clear();
      } finally {
        setLoading(false);
      }
    })();
  }, [clear]);

  const login = useCallback(async (identifier: string, password: string) => {
    const { data } = await api.post<ApiEnvelope<{ accessToken: string; user: AuthUser }>>('/auth/login', {
      identifier,
      password,
    });
    const { accessToken, user: u } = data.data;
    if (!PANEL_ROLES.includes(u.role)) {
      // Employees must use the portal; make sure no session is left behind
      await api.post('/auth/logout').catch(() => undefined);
      throw new Error('This panel is for administrators. Employees can sign in at the Employee Portal on the website.');
    }
    setAccessToken(accessToken);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clear();
    }
  }, [clear]);

  const reload = useCallback(async () => {
    const { data } = await api.get<ApiEnvelope<{ user: AuthUser }>>('/auth/me');
    setUser(data.data.user);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, reload }), [user, loading, login, logout, reload]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
