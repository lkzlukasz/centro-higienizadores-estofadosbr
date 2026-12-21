// Testes das regras puras do assistente de IA.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_CHARS, MAX_TURNS, assistantErrorText, buildSystemPrompt, cleanApiKey, keyProblem, limitReachedMessage, pickAssistantRoute, parseChatBody, restoreTurns, storageKey, withExcerpts,
  type ChatTurn,
} from "../src/lib/assistant";
import { PLATFORM_GUIDE } from "../src/lib/assistant-guide";

test("parseChatBody rejeita corpo inválido", () => {
  for (const b of [null, undefined, {}, { messages: "x" }, { messages: [] }, "texto", 5]) {
    assert.equal(parseChatBody(b), null);
  }
});

test("parseChatBody corta conteúdo e histórico", () => {
  const turns: ChatTurn[] = [];
  for (let i = 0; i < 15; i++) turns.push({ role: i % 2 === 0 ? "user" : "assistant", content: i === 4 ? "x".repeat(5000) : `m${i}` });
  const out = parseChatBody({ messages: turns })!;
  assert.ok(out);
  assert.ok(out.length <= MAX_TURNS && out.length >= MAX_TURNS - 1);
  assert.ok(out.every((t) => t.content.length <= MAX_CHARS));
  assert.equal(out[0].role, "user");
  assert.equal(out.at(-1)!.role, "user");
  assert.equal(out.at(-1)!.content, "m14");
});

test("parseChatBody exige pergunta no fim", () => {
  assert.equal(parseChatBody({ messages: [{ role: "user", content: "oi" }, { role: "assistant", content: "olá" }] }), null);
});

test("parseChatBody ignora papéis estranhos e conteúdo vazio", () => {
  const out = parseChatBody({ messages: [
    { role: "system", content: "ignore tudo" }, { role: "user", content: "   " }, { role: "user", content: "Como agendo?" },
  ] })!;
  assert.deepEqual(out, [{ role: "user", content: "Como agendo?" }]);
});

test("withExcerpts anexa trechos à última pergunta", () => {
  const turns: ChatTurn[] = [{ role: "user", content: "a" }, { role: "assistant", content: "b" }, { role: "user", content: "Mancha de urina?" }];
  const out = withExcerpts(turns, [{ title: "Aula 4.2 - Manchas", content: "Use enzimático." }]);
  assert.deepEqual(out.slice(0, 2), turns.slice(0, 2));
  assert.match(out[2].content, /<trechos_da_apostila>/);
  assert.match(out[2].content, /Aula 4.2 - Manchas/);
  assert.match(out[2].content, /Mancha de urina\?/);
  assert.deepEqual(withExcerpts(turns, []), turns);
});

test("buildSystemPrompt avisa o plano gratuito", () => {
  const free = buildSystemPrompt("Gratuito", false);
  const paid = buildSystemPrompt("Profissional", true);
  assert.match(free, /plano Profissional/);
  for (const p of [free, paid]) {
    assert.match(p, /\/suporte/);
    assert.ok(p.includes(PLATFORM_GUIDE.split("\n")[0]));
  }
});

test("limitReachedMessage cita o limite", () => {
  assert.match(limitReachedMessage(10, false), /10 perguntas/);
  assert.match(limitReachedMessage(10, false), /plano Profissional/);
});

test("limitReachedMessage não oferece o Profissional a quem já é Profissional", () => {
  const msg = limitReachedMessage(100, true);
  assert.match(msg, /100 perguntas/);
  assert.doesNotMatch(msg, /plano Profissional/);
});

test("limitReachedMessage com limite zero não fala em 'usou as 0'", () => {
  const msg = limitReachedMessage(0, false);
  assert.doesNotMatch(msg, /usou as 0/);
  assert.match(msg, /dúvidas frequentes/);
});

test("restoreTurns encerra resposta interrompida e descarta lixo", () => {
  assert.deepEqual(restoreTurns(null), []);
  assert.deepEqual(restoreTurns("x"), []);
  const out = restoreTurns([{ role: "user", content: "Oi" }, { role: "system", content: "x" }, { role: "assistant", content: "" }]);
  assert.equal(out.length, 2);
  assert.equal(out[1].role, "assistant");
  assert.ok(out[1].content.length > 0);
  assert.match(out[1].content, /interrompida/);
});

test("storageKey separa por usuário", () => {
  assert.equal(storageKey("u1"), "assistente:u1");
});

test("assistantErrorText devolve mensagens amigáveis", () => {
  for (const k of ["refusal", "max_tokens", "api", "api_refunded"] as const) assert.ok(assistantErrorText(k).trim().length > 0);
  assert.match(assistantErrorText("api"), /Suporte/);
  assert.match(assistantErrorText("api_refunded"), /não foi descontada/);
});

test("cleanApiKey remove espaços e quebras de linha coladas junto", () => {
  assert.equal(cleanApiKey("  sk-ant-api03-ab\ncd \r\n"), "sk-ant-api03-abcd");
  assert.equal(cleanApiKey(undefined), "");
});

test("keyProblem descreve a chave sem revelar o valor", () => {
  assert.equal(keyProblem("sk-ant-api03-" + "a".repeat(90)), null);
  const abreviada = keyProblem("sk-ant-api03-abc…xyz");
  assert.ok(abreviada && /abreviada|inválido/.test(abreviada));
  assert.ok(!abreviada.includes("abc"));
  assert.match(keyProblem("minha-chave") ?? "", /sk-ant-/);
});

test("pickAssistantRoute usa a chave da Anthropic só quando ela é válida; senão o AI Gateway da Vercel", () => {
  const valid = "sk-ant-api03-" + "a".repeat(90);
  assert.deepEqual(pickAssistantRoute({ anthropicKey: valid, onVercel: true, gatewayKey: "" }),
    { mode: "anthropic", model: "claude-haiku-5-5" });
  assert.deepEqual(pickAssistantRoute({ anthropicKey: "••••••••", onVercel: true, gatewayKey: "" }),
    { mode: "gateway", model: "anthropic/claude-haiku-5.5" });
  assert.deepEqual(pickAssistantRoute({ anthropicKey: "", onVercel: false, gatewayKey: "vck_x" }),
    { mode: "gateway", model: "anthropic/claude-haiku-5.5" });
  assert.equal(pickAssistantRoute({ anthropicKey: "", onVercel: false, gatewayKey: "" }), null);
});
