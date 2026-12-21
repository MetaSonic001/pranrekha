"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, clearSession, getStoredUser, getToken, onUnauthorised, storeSession, type Principal, type Role } from "./api";

interface AuthCtx {
  user: Principal | null;
  ready: boolean;
  login: (userId: string, pin: string) => Promise<Principal>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export const HOME_FOR: Record<Role, string> = {
  operator: "/control",
  admin: "/control",
  hospital: "/hospital",
  ambulance_crew: "/crew",
  planner: "/planning",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Principal | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setUser(getToken() ? getStoredUser() : null);
    setReady(true);
    return onUnauthorised(() => {
      clearSession();
      setUser(null);
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}&expired=1`);
    });
  }, [router]);

  const login = useCallback(async (userId: string, pin: string) => {
    const r = await api<{ token: string; user: Principal }>("/auth/login", { body: { user_id: userId, pin }, auth: false });
    storeSession(r.token, r.user);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    router.replace("/login");
  }, [router]);

  const v = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}

/** Client-side gate (the API enforces the same rules server-side). */
export function useRequireRole(roles: Role[]): Principal | null {
  const { user, ready } = useAuth();
  const router = useRouter();
  const allowed = !!user && (user.role === "admin" || roles.includes(user.role));
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    else if (!allowed) router.replace(HOME_FOR[user.role] ?? "/");
  }, [ready, user, allowed, router]);
  return allowed ? user : null;
}
