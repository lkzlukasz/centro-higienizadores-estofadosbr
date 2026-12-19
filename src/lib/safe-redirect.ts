/** Aceita apenas caminhos internos ("/algo"), bloqueando "//host", "/\host" e esquemas. */
export function safeRedirectPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || next.length > 512) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const u = new URL(next, "http://interno.local");
    return u.origin === "http://interno.local" ? u.pathname + u.search + u.hash : fallback;
  } catch { return fallback; }
}
