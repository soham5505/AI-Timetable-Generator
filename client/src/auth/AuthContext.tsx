import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import api from '../services/api';

export type AuthUser = { id: number; name: string; email: string; role: 'ADMIN' | 'VIEWER' };

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const USER_KEY = 'timetable_user';
const TOKEN_KEY = 'timetable_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) as AuthUser : null;
  });

  const value = useMemo<AuthContextValue>(() => ({
    user,
    login: async (email, password) => {
      const response = await api.login(email, password);
      const result = response.data.data;
      localStorage.setItem(TOKEN_KEY, result.token);
      localStorage.setItem(USER_KEY, JSON.stringify(result.user));
      setUser(result.user);
    },
    logout: () => {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setUser(null);
    },
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
