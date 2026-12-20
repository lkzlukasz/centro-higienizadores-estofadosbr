import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/env";

// Chave de serviço do Supabase: ignora RLS. Uso exclusivo em rotas do servidor.
// 1) Se a integração Supabase da Vercel aponta para o MESMO projeto do site, usa as chaves dela
//    (SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY), sem precisar copiar nada.
// 2) Caso contrário, usa APP_SUPABASE_SERVICE_KEY (nome próprio, para não colidir com
//    integrações ligadas a outros projetos).
const clean = (v: string | undefined) => (v ?? "").trim();
const sameProject = (a: string, b: string) => {
  try {
    return Boolean(a && b) && new URL(a).host === new URL(b).host;
  } catch {
    return false;
  }
};

const integrationKey = sameProject(clean(process.env.SUPABASE_URL), SUPABASE_URL)
  ? clean(process.env.SUPABASE_SECRET_KEY) || clean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  : "";
const KEY = integrationKey || clean(process.env.APP_SUPABASE_SERVICE_KEY);

export function createAdminClient() {
  if (!KEY || !SUPABASE_URL) return null;
  return createClient(SUPABASE_URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
export const isAdminClientConfigured = Boolean(KEY);
