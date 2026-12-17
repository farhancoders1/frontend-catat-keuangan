import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { get, post, refreshSession, setAccessToken, setUnauthorizedHandler } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Pulihkan sesi dari refresh cookie saat aplikasi dibuka.
  useEffect(() => {
    setUnauthorizedHandler(() => { setUser(null); qc.clear(); });
    (async () => {
      if (await refreshSession()) {
        try { setUser((await get<{ data: User }>("/me")).data); } catch { /* sesi tidak valid */ }
      }
      setLoading(false);
    })();
  }, [qc]);

  const apply = useCallback((r: { data: { user: User; accessToken: string } }) => {
    setAccessToken(r.data.accessToken);
    setUser(r.data.user);
  }, []);

  const value = useMemo<AuthState>(() => ({
    user, loading,
    login: async (email, password) => apply(await post("/auth/login", { email, password })),
    register: async (name, email, password) => apply(await post("/auth/register", { name, email, password })),
    refreshUser: async () => setUser((await get<{ data: User }>("/me")).data),
    logout: async () => {
      await post("/auth/logout").catch(() => undefined);
      setAccessToken(null); setUser(null); qc.clear();
    },
  }), [user, loading, apply, qc]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return v;
}
