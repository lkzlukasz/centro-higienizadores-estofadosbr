import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { getVercelOidcToken } from "@vercel/oidc";
import { cleanApiKey, pickAssistantRoute } from "@/lib/assistant";

// Credenciais só no servidor (nunca NEXT_PUBLIC_*).
// Na Vercel, sem chave própria da Anthropic, a IA passa pelo AI Gateway com o token OIDC do próprio deploy.
const ANTHROPIC_KEY = cleanApiKey(process.env.ANTHROPIC_API_KEY);
const GATEWAY_KEY = cleanApiKey(process.env.AI_GATEWAY_API_KEY);
const GATEWAY_URL = "https://ai-gateway.vercel.sh";
const ROUTE = pickAssistantRoute({ anthropicKey: ANTHROPIC_KEY, onVercel: Boolean(process.env.VERCEL), gatewayKey: GATEWAY_KEY });

export const ASSISTANT_MODEL = ROUTE?.model ?? "claude-haiku-5-5";

export function assistantConfigured(): boolean {
  return ROUTE !== null;
}

let direct: Anthropic | null = null;
export async function createAnthropic(): Promise<Anthropic | null> {
  if (!ROUTE) return null;
  if (ROUTE.mode === "anthropic") {
    direct ??= new Anthropic({ apiKey: ANTHROPIC_KEY });
    return direct;
  }
  const token = GATEWAY_KEY || (await getVercelOidcToken().catch((e: unknown) => {
    console.error("assistente: token OIDC", e instanceof Error ? e.message : e);
    return "";
  }));
  if (!token) return null;
  return new Anthropic({ apiKey: token, baseURL: GATEWAY_URL });
}
