import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, clearStoredSession, readStoredSession, writeStoredSession } from '../lib/api';
import type { Role, Session, User } from '../lib/types';

type AuthContextValue = {
  user: User | null;
  role: Role | undefined;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const stored = readStoredSession();
    if (!stored) {
      setLoading(false);
      return;
    }
    api
      .get<User>('/auth/me')
      .then(({ data }) => {
        if (cancelled) return;
        if (data.role === 'USER') {
          clearStoredSession();
          setUser(null);
          return;
        }
        const current = readStoredSession();
        if (current) writeStoredSession({ ...current, user: data });
        setUser(data);
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredSession();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('ubuntupay:session-expired', onExpired);
    return () => window.removeEventListener('ubuntupay:session-expired', onExpired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<Session>('/auth/login', { email, password }, { skipAuth: true });
    if (data.user.role === 'USER') {
      await api.post('/auth/logout', { refreshToken: data.refreshToken }, { skipAuth: true }).catch(() => undefined);
      throw new Error('This dashboard is for UbuntuPay staff accounts only.');
    }
    writeStoredSession({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    const stored = readStoredSession();
    if (stored) {
      await api.post('/auth/logout', { refreshToken: stored.refreshToken }, { skipAuth: true }).catch(() => undefined);
    }
    clearStoredSession();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, role: user?.role, loading, login, logout }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
