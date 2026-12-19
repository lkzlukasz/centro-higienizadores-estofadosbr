"use client";
import { createContext, useContext } from "react";
import type { Session } from "@/lib/types";

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ value, children }: { value: Session; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession fora do SessionProvider");
  const isStaff = s.profile.role === "admin" || s.profile.role === "support";
  const has = (key: string) => isStaff || s.features[key]?.enabled === true;
  const limit = (key: string) => (isStaff ? null : s.features[key]?.limit ?? null);
  return { ...s, isStaff, isAdmin: s.profile.role === "admin", has, limit };
}
