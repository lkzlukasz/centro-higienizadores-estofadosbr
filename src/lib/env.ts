// Valores lidos na montagem do site (NEXT_PUBLIC_*). trim() evita falhas por espaços colados por engano.
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim() || "http://localhost:3000";
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
