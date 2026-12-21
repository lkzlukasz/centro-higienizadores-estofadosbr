import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { cleanApiKey, keyProblem } from "@/lib/assistant";

// Chave só no servidor (variável da hospedagem, nunca NEXT_PUBLIC_*).
const KEY = cleanApiKey(process.env.ANTHROPIC_API_KEY);
const PROBLEM = KEY ? keyProblem(KEY) : null;

export const ASSISTANT_MODEL = "claude-haiku-5-5";

export function assistantConfigured(): boolean {
  return Boolean(KEY);
}

let client: Anthropic | null = null;
export function createAnthropic(): Anthropic | null {
  if (!KEY) return null;
  if (PROBLEM) console.error("assistente: ANTHROPIC_API_KEY", PROBLEM);
  client ??= new Anthropic({ apiKey: KEY });
  return client;
}
