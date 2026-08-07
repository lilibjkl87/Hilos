"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { clearRoleCookie, setRoleCookie } from "@/lib/auth-cookie";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "CUSTOMER" | "PROVIDER" | "ADMIN";
  supplierId?: string | null;
  supplierStatus?: string | null;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);
const TOKEN_KEY = "hilo-connect-token";
const USER_KEY = "hilo-connect-user";

function readStoredAuth() {
  if (typeof window === "undefined") {
    return { token: null, user: null, hydrated: false };
  }
  try {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    if (!storedToken || !storedUser) {
      return { token: null, user: null, hydrated: true };
    }
    return {
      token: storedToken,
      user: JSON.parse(storedUser) as AuthUser,
      hydrated: true,
    };
  } catch {
    return { token: null, user: null, hydrated: true };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialAuth = useMemo(() => readStoredAuth(), []);
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);
  const [hydrated, setHydrated] = useState(initialAuth.hydrated);

  useEffect(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY);
      const u = localStorage.getItem(USER_KEY);
      if (t && u) {
        const parsed = JSON.parse(u) as AuthUser;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setToken(t);
        setUser(parsed);
        setRoleCookie(parsed.role);
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (token && user) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      clearRoleCookie();
    }
  }, [token, user, hydrated]);

  const value = useMemo<AuthState>(
    () => ({
      token,
      user,
      hydrated,
      setAuth: (t, u) => {
        setToken(t);
        setUser(u);
        setRoleCookie(u.role);
      },
      logout: () => {
        setToken(null);
        setUser(null);
        clearRoleCookie();
      },
    }),
    [token, user, hydrated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
