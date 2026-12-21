# Assistente de IA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Botão flutuante na área logada com dúvidas frequentes (editáveis no admin) e chat com IA (Claude Haiku 5.5) que conhece a plataforma e a apostila, com limite mensal de perguntas por plano.

**Architecture:** Banco: tabelas `faq_items` e `ai_usage`, funções `consume_ai_question()` (verifica e consome o limite de forma atômica) e `search_lessons()` (busca full-text que respeita o RLS das aulas). Servidor: rota `POST /api/assistente` que autentica, consome o limite, busca trechos e devolve a resposta em streaming de texto; `GET /api/assistente` informa se a IA está ativa e o uso do mês. Cliente: `AssistantWidget` montado no `AppShell`.

**Tech Stack:** Next.js 15 (App Router, rotas Node), Supabase (Postgres, RLS), `@anthropic-ai/sdk`, Tailwind v4, `react-markdown` (já instalado, via `src/components/courses/markdown.tsx`), testes `node:test` via `tsx` e `supabase/tests/rls_test.sql`.

**Spec:** `docs/superpowers/specs/2026-12-22-assistente-ia-design.md`

## Global Constraints

- Modelo `claude-haiku-5-5`, `output_config: { effort: "low" }`, sem `thinking` explícito, sem `temperature`/`top_p`/`top_k`, sem prefill (última mensagem sempre do usuário). `max_tokens: 4096`.
- Chave `ANTHROPIC_API_KEY` só no servidor (`import "server-only"`); nunca `NEXT_PUBLIC_`.
- Limites: recurso `limit.ai_questions_per_month`, Gratuito `20`, Profissional `300`, equipe sem limite. FAQ não consome.
- Histórico enviado: últimas `10` mensagens, cada uma com no máximo `2000` caracteres.
- Só usuários logados. Sem chave configurada: o painel mostra só as FAQs e a nota "O assistente com IA ainda não está ativo." (nenhum botão sem função).
- A IA não inventa preços/condições, responde em português do Brasil, curto e prático, e sugere o Suporte (`/suporte`) para conta, pagamento ou problema técnico.
- Mês do limite segue o horário de Brasília (`public.local_today()`, já existe).
- Banco: migração só-aditiva (sem `DROP`), para aplicar no Supabase sem pedido de confirmação. Novas funções precisam de `grant execute ... to authenticated` (a 0007 revoga o padrão).
- Textos de interface em português do Brasil.

## Review Focus

- Duas perguntas ao mesmo tempo no limite (19 de 20): só uma pode passar; teste de concorrência no banco (Task 1).
- Pergunta sem nenhuma palavra que case com a apostila (ex.: "oi"): a busca devolve vazio sem erro e a IA responde só com o guia (Task 1 e Task 3).
- Corpo malformado ou histórico enorme enviado direto à rota: rejeitado ou cortado, nunca repassado inteiro à IA (Task 2).
- Falha da API da Anthropic no meio da resposta: o aluno vê uma mensagem amigável, e a pergunta consumida não some sem aviso (Task 3).
- Usuário do plano gratuito pergunta sobre um tema de aula paga: a busca não devolve o texto dessa aula (Task 1).

---

### Task 1: Banco — FAQ, uso da IA, limite e busca na apostila

**Files:**
- Create: `supabase/migrations/20261222000017_assistente.sql`
- Test: `supabase/tests/rls_test.sql` (seção nova antes de `select 'TODOS OS TESTES PASSARAM'`)

**Interfaces:**
- Produces:
  - Tabela `public.faq_items(id uuid pk, question text not null, answer text not null, sort_order int not null default 0, is_active boolean not null default true, created_at, updated_at)`; RLS: `select` para `authenticated` quando `is_active` ou `is_staff()`; `insert/update/delete` só `is_admin()`. Trigger `touch_updated_at`.
  - Tabela `public.ai_usage(user_id uuid references profiles(id) on delete cascade, month date, questions int not null default 0, primary key (user_id, month))`; RLS: `select` só do próprio; sem escrita direta.
  - `public.consume_ai_question() returns jsonb` (security definer): `{ "used": int, "limit": int|null }` após consumir; lança `PLAN_LIMIT:limit.ai_questions_per_month:<n>` (via `assert_limit`) quando esgotado.
  - `public.ai_questions_status() returns jsonb`: `{ "used": int, "limit": int|null }` sem consumir.
  - `public.search_lessons(p_query text, p_limit int default 4) returns table(title text, content text)` (**security invoker**, respeita o RLS `lessons_read`): busca `'portuguese'` com os termos ligados por OU, ordenada por `ts_rank`, `content = left(content_md, 6000)`; texto vazio ou sem termos devolve zero linhas.
  - Recurso `limit.ai_questions_per_month` em `public.features` (`kind 'limit'`, `sort_order 44`, rótulo "Perguntas à IA por mês") e linhas em `plan_features` para os planos existentes (gratuito 20, profissional 300, ambos `enabled = true`), `on conflict do nothing`.
  - 10 linhas iniciais em `faq_items` (seed) cobrindo: agendar serviço a partir do orçamento; como funciona o sinal; gerar orçamento em PDF e enviar no WhatsApp; registrar entradas e saídas; o que é "A receber"; assistir aulas e ouvir MP3; diferenças entre planos; assinar/cancelar o Profissional; abrir um chamado; trocar senha/foto. Respostas de 2–5 frases, só com o que a plataforma faz hoje, sem preços (o preço aparece na página Planos).
  - Índice GIN de expressão em `lessons` sobre `to_tsvector('portuguese', title || ' ' || coalesce(content_md, ''))`.

The or-query is the one non-obvious piece; build it as:

```sql
v_q := nullif(replace(websearch_to_tsquery('portuguese', coalesce(p_query, ''))::text, ' & ', ' | '), '');
if v_q is null then return; end if;
-- ... where to_tsvector('portuguese', l.title || ' ' || coalesce(l.content_md, '')) @@ v_q::tsquery
```

`consume_ai_question` must lock the counter row before checking (insert the `(auth.uid(), date_trunc('month', local_today()))` row `on conflict do nothing`, then `select ... for update`), call `assert_limit('limit.ai_questions_per_month', questions)`, then increment.

- [ ] **Step 1: Write the failing tests** (new section in `rls_test.sql`, user `00000000-0000-0000-0000-0000000000a1` fresh on the free plan, as the agenda tests do):
  - `faq ativa visível ao aluno` / `faq inativa escondida do aluno` / `aluno não edita faq` (update affects 0 rows or raises `insufficient_privilege`).
  - `consumo conta perguntas`: after 2 calls, `ai_questions_status()->>'used' = '2'`, `->>'limit' = '20'`.
  - `limite do gratuito bloqueia a 21ª`: set the row's `questions` to 20 as `postgres`, then the call raises an exception whose message starts with `PLAN_LIMIT:limit.ai_questions_per_month`.
  - `perguntas simultâneas no limite`: with `questions = 19`, a `dblink` session holding the row lock (`begin; select consume_ai_question();` without commit) plus a local call afterward → exactly one succeeds (same pattern as the agenda race test).
  - `equipe sem limite`: admin `…0a` → `->>'limit'` is null.
  - `ai_usage é privado`: user B sees 0 rows of user a1's usage.
  - `busca encontra aula de demonstração`: a free-preview lesson matches a word from its title.
  - `gratuito não recebe aula paga na busca`: a non-preview lesson's unique title word returns 0 rows for the free user and ≥1 for the admin.
  - `busca sem termos não falha`: `search_lessons('')` and `search_lessons('oi a o')` return 0 rows without error.
  - `anon não consome`: `anon` cannot execute `consume_ai_question` (`has_function_privilege`).

- [ ] **Step 2: Run to verify it fails**

Run: `PGHOST=/tmp PGPORT=54329 PGUSER=postgres npm run -s test:db`
Expected: FAIL (relation `faq_items` does not exist / function not found).

- [ ] **Step 3: Write `supabase/migrations/20261222000017_assistente.sql`** with everything in Produces, add-only, grants to `authenticated` for the three functions, revoke from `anon`/`public`.

- [ ] **Step 4: Run to verify it passes**

Run: same command. Expected: `TODOS OS TESTES PASSARAM`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261222000017_assistente.sql supabase/tests/rls_test.sql
git commit -m "Assistente: FAQ, uso mensal da IA, limite por plano e busca na apostila"
```

---

### Task 2: Regras puras do assistente (histórico, prompt, mensagens)

**Files:**
- Create: `src/lib/assistant.ts` (puro, sem `server-only`, importável nos testes e no cliente)
- Create: `src/lib/assistant-guide.ts` (texto do guia da plataforma, `export const PLATFORM_GUIDE: string`)
- Test: `tests/assistant.test.ts`

**Interfaces:**
- Produces:
  - `type ChatTurn = { role: "user" | "assistant"; content: string }`
  - `MAX_TURNS = 10`, `MAX_CHARS = 2000`
  - `parseChatBody(body: unknown): ChatTurn[] | null` — aceita `{ messages: ChatTurn[] }`; descarta itens com papel/conteúdo inválido; corta cada conteúdo em `MAX_CHARS`; mantém só as últimas `MAX_TURNS`; remove assistentes no início (a lista precisa começar em `user`); retorna `null` se vazia ou se a última não for `user`.
  - `buildSystemPrompt(planName: string, isPaid: boolean): string` — guia da plataforma + regras de comportamento (português, curto, sem inventar preços, sugerir `/suporte` para conta/pagamento/problema técnico, usar só os trechos da apostila para técnica; se `!isPaid`, dizer que o conteúdo completo está no curso do plano Profissional quando o trecho não vier).
  - `withExcerpts(turns: ChatTurn[], excerpts: { title: string; content: string }[]): ChatTurn[]` — anexa ao último turno do usuário um bloco `<trechos_da_apostila>` com `<aula titulo="...">...</aula>`; sem trechos, devolve os turnos inalterados.
  - `limitReachedMessage(limit: number): string` → `"Você usou as ${limit} perguntas do mês. As dúvidas frequentes continuam liberadas; no plano Profissional o limite é maior."`
  - `storageKey(userId: string): string` → `` `assistente:${userId}` ``
- `PLATFORM_GUIDE`: written from the real screens — menu items (Dashboard, Agenda, Cursos, Mentorias, Orçamentos, Financeiro, Serviços, Produtos, Avaliações, Suporte, Minha conta, Planos), the quote → "Agendar serviço" flow, sinal/saldo/"Já lancei à mão", "A receber", PDF/WhatsApp, plan limits (without prices), course video/MP3/PDF, support tickets. Under ~1.500 palavras.

- [ ] **Step 1: Write the failing tests** in `tests/assistant.test.ts`:
  - `parseChatBody rejeita corpo inválido`: `null`, `{}`, `{messages: "x"}`, `{messages: []}` → `null`.
  - `parseChatBody corta conteúdo e histórico`: 15 alternating turns ending in `user`, one with 5000 chars → length 10 (or 9 if trimming a leading assistant), every `content.length <= 2000`, first role `user`, last role `user`.
  - `parseChatBody exige pergunta no fim`: last turn `assistant` → `null`.
  - `parseChatBody ignora papéis estranhos`: a `{role: "system", ...}` item is dropped.
  - `withExcerpts anexa trechos à última pergunta`: last content contains `<trechos_da_apostila>` and the lesson title; earlier turns unchanged; empty excerpts → deep-equal input.
  - `buildSystemPrompt avisa o plano gratuito`: `buildSystemPrompt("Gratuito", false)` contains `plano Profissional`; both versions contain `/suporte` and `PLATFORM_GUIDE`'s first line.
  - `limitReachedMessage cita o limite`: contains `20 perguntas`.

- [ ] **Step 2: Run to verify it fails**

Run: `npm test` — Expected: FAIL (cannot find module `../src/lib/assistant`).

- [ ] **Step 3: Implement `src/lib/assistant.ts` and `src/lib/assistant-guide.ts`.**

- [ ] **Step 4: Run to verify it passes**

Run: `npm test` — Expected: all pass, including the 7 new tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/assistant.ts src/lib/assistant-guide.ts tests/assistant.test.ts
git commit -m "Assistente: validação do histórico, prompt e trechos da apostila"
```

---

### Task 3: Rota do assistente no servidor

**Files:**
- Modify: `package.json` / `package-lock.json` (`npm install @anthropic-ai/sdk`)
- Create: `src/lib/anthropic.ts` (`import "server-only"`; `ANTHROPIC_KEY = (process.env.ANTHROPIC_API_KEY ?? "").trim()`, `assistantConfigured(): boolean`, `createAnthropic(): Anthropic | null`)
- Create: `src/app/api/assistente/route.ts` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`)
- Test: `tests/assistant.test.ts` (one new test for the error mapper)

**Interfaces:**
- Consumes: Task 1 RPCs; Task 2 `parseChatBody`, `buildSystemPrompt`, `withExcerpts`, `limitReachedMessage`; `createClient` from `@/lib/supabase/server`; `getSession`-equivalent plan lookup (`profiles.plan_id` → `plans.slug/name`).
- Produces:
  - `GET /api/assistente` → `200 { enabled: boolean, used: number, limit: number | null }`; `401` sem login.
  - `POST /api/assistente` body `{ messages: ChatTurn[] }` → `200 text/plain; charset=utf-8` streaming only answer text; `400 { error }` corpo inválido; `401`; `429 { error: limitReachedMessage(n) }`; `503 { error: "O assistente com IA ainda não está ativo." }` sem chave.
  - `assistantErrorText(kind: "refusal" | "max_tokens" | "api"): string` exported from `src/lib/assistant.ts` (pure): refusal → "Não posso ajudar com esse assunto. Se precisar, abra um chamado no Suporte."; max_tokens → appended "\n\n(Resposta cortada. Pergunte de novo de forma mais específica.)"; api → "Não consegui responder agora. Tente de novo em instantes ou abra um chamado no Suporte."

Order inside POST: auth → `parseChatBody` → `assistantConfigured()` → `rpc("consume_ai_question")` (map `PLAN_LIMIT:` error to 429 using the number after the last `:`) → `rpc("search_lessons", { p_query: <last user content>, p_limit: 4 })` (on error use `[]`) → `client.messages.stream({ model: "claude-haiku-5-5", max_tokens: 4096, output_config: { effort: "low" }, system: [{ type: "text", text: buildSystemPrompt(...), cache_control: { type: "ephemeral" } }], messages: withExcerpts(turns, rows) })` → pipe `text_delta` into a `ReadableStream`; after `finalMessage()`, if `stop_reason === "refusal"` or `"max_tokens"` enqueue `assistantErrorText(...)`; on thrown error enqueue `assistantErrorText("api")` and `console.error` (never the key). Plan name/isPaid: paid = plan slug `profissional` or staff.

- [ ] **Step 1: Write the failing test** `assistantErrorText devolve mensagens amigáveis`: each kind returns a non-empty string; `api` contains `Suporte`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (`assistantErrorText` not exported).
- [ ] **Step 3: Implement** `assistantErrorText`, install the SDK, write `src/lib/anthropic.ts` and the route.
- [ ] **Step 4: Verify**

Run: `npm test && npm run -s typecheck && npm run -s lint`
Expected: all pass. Then `npm run build` → no errors; route `/api/assistente` listed as dynamic (ƒ).

- [ ] **Step 5: Smoke without key** — start `npm run start` on port 3100 (no `ANTHROPIC_API_KEY`), `curl -s -o /dev/null -w '%{http_code}' -X POST localhost:3100/api/assistente` → `401` (not logged in); stop the server.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/lib/anthropic.ts src/lib/assistant.ts src/app/api/assistente tests/assistant.test.ts
git commit -m "Assistente: rota com limite, busca na apostila e resposta em streaming (Claude Haiku 5.5)"
```

---

### Task 4: Widget flutuante e administração das dúvidas frequentes

**Files:**
- Create: `src/components/assistant/assistant-widget.tsx` (client)
- Modify: `src/components/layout/app-shell.tsx` (render `<AssistantWidget />` after `<main>`; in `signOut`, `sessionStorage.removeItem(storageKey(profile.id))` before `auth.signOut()`)
- Create: `src/app/(app)/admin/assistente/page.tsx` (admin only, same guard pattern as `admin/produtos`)
- Modify: `src/components/admin/admin-tabs.tsx` (`{ href: "/admin/assistente", label: "Assistente", roles: ["admin"] }` before Configurações)
- Modify: `src/app/robots.ts` only if `/admin` is not already disallowed (check first; no change if it is)

**Interfaces:**
- Consumes: `GET/POST /api/assistente` (Task 3), `faq_items` (Task 1), `storageKey`, `ChatTurn` (Task 2), `Markdown` from `src/components/courses/markdown.tsx`, `useSession()`.
- Produces: `AssistantWidget(): JSX.Element` (no props).

Behavior the implementer must match:
- Closed: round orange button (`bg-brand-500`, `size-14`, `MessageCircle` icon, `aria-label="Abrir assistente"`) fixed `bottom-5 right-5 z-50`.
- Open: panel `w-[min(380px,calc(100vw-2.5rem))] h-[min(600px,calc(100dvh-6rem))]`, header "Assistente" with minimize button (`aria-label="Minimizar assistente"`, `Minus` icon) that returns to the button keeping state. Two tabs: **Dúvidas frequentes** (accordion of active `faq_items` by `sort_order`; footer link "Não achou? Pergunte à IA" switches tab) and **Perguntar**.
- Perguntar: message list (assistant answers rendered with `Markdown`), textarea (Enter sends, Shift+Enter breaks line, max 2000 chars with counter), send button disabled while streaming or empty. While waiting, show "Pensando…". Reads the `text/plain` stream incrementally with `res.body.getReader()` + `TextDecoder`. On 429/503/400 show the returned `error` as an assistant message. Line under the input: `"{used} de {limit} perguntas este mês"` (or "Perguntas ilimitadas" when `limit` null), refreshed after each answer via `GET`. Always-visible link "Abrir chamado no Suporte" → `/suporte`.
- When `GET` says `enabled: false`: the Perguntar tab shows "O assistente com IA ainda não está ativo." and no input.
- Conversation persisted in `sessionStorage[storageKey(profile.id)]` (JSON `ChatTurn[]`), button "Nova conversa" clears it. Open/closed state not persisted (starts closed).
- Hidden on `/admin` routes? No — shown everywhere in the logged area.
- Admin page: list of FAQ items with up/down reorder (swap `sort_order`), toggle ativa, edit (question ≤ 200 chars, answer ≤ 2000 chars, required), create, delete with confirmation; success/error toasts like `admin/produtos`. Note on the page: "Os limites de perguntas à IA ficam em Planos e limites."

- [ ] **Step 1: Implement the widget, AppShell changes, admin page and tab.**
- [ ] **Step 2: Verify**

Run: `npm run -s typecheck && npm run -s lint && npm test && npm run build`
Expected: no errors.

- [ ] **Step 3: Visual check** — temporary uncommitted preview route rendering `AssistantWidget` with a mocked session/FAQ (same approach used for the agenda screenshots), Playwright at 1280×800 and iPhone 13: closed button, FAQ tab open, Perguntar tab with a fake streamed answer, minimized; no horizontal scroll; delete the preview and `rm -rf .next`.

- [ ] **Step 4: Commit**

```bash
git add src/components/assistant src/components/layout/app-shell.tsx "src/app/(app)/admin/assistente" src/components/admin/admin-tabs.tsx
git commit -m "Assistente: botão flutuante com dúvidas frequentes, chat e administração das perguntas"
```

---

### Task 5: Documentação e publicação

**Files:**
- Modify: `DEPLOY.md`, `README.md`, `.env.example` (`ANTHROPIC_API_KEY=` com comentário: só no servidor; sem ela o assistente mostra só as dúvidas frequentes)

- [ ] **Step 1: Update docs** — DEPLOY: criar chave em console.anthropic.com → API Keys, cadastrar na Vercel como `ANTHROPIC_API_KEY` (Production, Sensitive), redeploy; custo aproximado por pergunta e onde mudar os limites.
- [ ] **Step 2: Full checks** — `rm -rf .next && npm run -s typecheck && npm run -s lint && npm test && PGHOST=/tmp PGPORT=54329 PGUSER=postgres npm run -s test:db && npm run build` → all green.
- [ ] **Step 3: Commit**

```bash
git add DEPLOY.md README.md .env.example
git commit -m "Assistente: instruções da chave da IA"
```

Publishing (apply 0017 to production via `apply_migration`, merge, push to both repos, Vercel READY) happens after the final review, not inside this task.
