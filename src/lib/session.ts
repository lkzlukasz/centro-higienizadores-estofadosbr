import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseArea } from "@/lib/areas";
import type { Plan, PlanFeature, Profile, Session } from "@/lib/types";

/** Carrega usuário, perfil, plano e recursos (uma vez por requisição). */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) return null;

  const planId = profile.plan_id;
  const [{ data: plan }, { data: feats }, { data: flagRow }] = await Promise.all([
    planId ? supabase.from("plans").select("*").eq("id", planId).single<Plan>() : Promise.resolve({ data: null }),
    planId ? supabase.from("plan_features").select("*").eq("plan_id", planId) : Promise.resolve({ data: [] }),
    supabase.from("app_settings").select("value").eq("key", "feature_flags").maybeSingle<{ value: Record<string, boolean> }>(),
  ]);

  const staff = profile.role === "admin" || profile.role === "support";
  const features: Session["features"] = {};
  for (const f of (feats ?? []) as PlanFeature[]) {
    features[f.feature_key] = staff ? { enabled: true, limit: null } : { enabled: f.enabled, limit: f.enabled ? f.limit_value : 0 };
  }
  return { profile, plan: plan ?? null, features, flags: flagRow?.value ?? {}, area: parseArea(user.user_metadata?.service_area) };
});

export async function requireSession() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!s.profile.is_active) redirect("/login?bloqueado=1");
  return s;
}

export async function requireStaff() {
  const s = await requireSession();
  if (s.profile.role !== "admin" && s.profile.role !== "support") redirect("/dashboard");
  return s;
}

export async function requireAdmin() {
  const s = await requireSession();
  if (s.profile.role !== "admin") redirect("/admin");
  return s;
}
