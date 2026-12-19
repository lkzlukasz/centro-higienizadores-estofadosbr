import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/env";

// Chave de serviço do Supabase: ignora RLS. Uso exclusivo em rotas do servidor.
// Nome próprio para não colidir com variáveis de integrações da Vercel ligadas a outros projetos.
const KEY = (process.env.APP_SUPABASE_SERVICE_KEY ?? "").trim();

export function createAdminClient() {
  if (!KEY || !SUPABASE_URL) return null;
  return createClient(SUPABASE_URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
export const isAdminClientConfigured = Boolean(KEY);
