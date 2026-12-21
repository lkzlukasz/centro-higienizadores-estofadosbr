import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Chave só no servidor (variável da hospedagem, nunca NEXT_PUBLIC_*).
const KEY = (process.env.ANTHROPIC_API_KEY ?? "").trim();

export const ASSISTANT_MODEL = "claude-haiku-5-5";

export function assistantConfigured(): boolean {
  return Boolean(KEY);
}

let client: Anthropic | null = null;
export function createAnthropic(): Anthropic | null {
  if (!KEY) return null;
  client ??= new Anthropic({ apiKey: KEY });
  return client;
}
