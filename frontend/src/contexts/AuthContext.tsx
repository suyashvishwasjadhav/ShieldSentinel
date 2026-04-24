import React, {
  createContext, useContext, useState,
  useEffect, useCallback,
} from "react";
import { auth, User } from "../lib/auth";
import { authApi } from "../lib/api";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isLoggedIn: boolean;
  isBackendOffline: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(
    auth.getUser()
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isBackendOffline, setIsBackendOffline] = useState(false);

  const refreshUser = useCallback(async () => {
    if (!auth.isLoggedIn()) {
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await authApi.me();
      setUser(data);
      auth.saveUser(data);
      setIsBackendOffline(false);
    } catch (err: any) {
      if (!err.response) {
        // Network error (backend down)
        setIsBackendOffline(true);
      } else if (err.response?.status === 401) {
        auth.logout();
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    // Re-check periodically if offline
    const interval = setInterval(() => {
        if (isBackendOffline) refreshUser();
    }, 10000);
    return () => clearInterval(interval);
  }, [refreshUser, isBackendOffline]);

  const login = useCallback((token: string, u: User) => {
    auth.saveToken(token);
    auth.saveUser(u);
    setUser(u);
    setIsBackendOffline(false);
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch {}
    auth.logout();
    setUser(null);
    window.location.href = "/";
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLoggedIn: !!user,
        isBackendOffline,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error(
    "useAuth must be used inside AuthProvider"
  );
  return ctx;
}
