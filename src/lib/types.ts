import type { AreaId } from "@/lib/areas";
export type Role = "admin" | "support" | "user";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  business_name: string | null;
  city: string | null;
  state: string | null;
  role: Role;
  plan_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Plan {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_free: boolean;
  is_default: boolean;
  price: number | null;
  billing_period: string | null;
  benefits: string[];
  is_active: boolean;
  highlight: boolean;
  sort_order: number;
}

export interface PlanFeature { plan_id: string; feature_key: string; enabled: boolean; limit_value: number | null }

export interface FinancialEntry {
  id: string;
  kind: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  entry_date: string;
  payment_method: string | null;
  notes: string | null;
  service_id: string | null;
  deposit_service_id?: string | null;
  refund_service_id?: string | null;
  created_at: string;
}

export interface Session {
  profile: Profile;
  plan: Plan | null;
  features: Record<string, { enabled: boolean; limit: number | null }>;
  /** Funcionalidades ligadas/desligadas pelo administrador (app_settings.feature_flags). */
  flags: Record<string, boolean>;
  /** Área de atuação escolhida no primeiro acesso (null: ainda não escolheu). */
  area: AreaId | null;
}
