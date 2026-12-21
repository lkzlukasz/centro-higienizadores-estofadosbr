"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, LifeBuoy, Loader2, MessageCircle, Minus, RotateCcw, Send, Sparkles } from "lucide-react";
import { Markdown } from "@/components/courses/markdown";
import { useSession } from "@/components/session-provider";
import { createClient } from "@/lib/supabase/client";
import { MAX_CHARS, MAX_TURNS, storageKey, type ChatTurn } from "@/lib/assistant";
import { cn } from "@/lib/cn";

type Faq = { id: string; question: string; answer: string };
type Status = { enabled: boolean; used: number; limit: number | null };

const SESSION_EXPIRED = "Sua sessão expirou. Entre de novo na sua conta para continuar.";

/** Botão flutuante do assistente: dúvidas frequentes + perguntas à IA. */
export function AssistantWidget() {
  const { profile } = useSession();
  const key = storageKey(profile.id);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"faq" | "chat">("faq");
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Conversa guardada só nesta aba do navegador, por usuário.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "[]");
      if (Array.isArray(saved)) setTurns(saved.filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string"));
    } catch { /* conversa corrompida: começa do zero */ }
  }, [key]);
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(turns)); } catch { /* armazenamento cheio ou bloqueado */ }
  }, [key, turns]);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/assistente", { redirect: "manual", cache: "no-store" });
      if (res.ok) setStatus((await res.json()) as Status);
    } catch { /* sem rede: tenta de novo na próxima abertura */ }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (faqs === null) {
      createClient().from("faq_items").select("id, question, answer").eq("is_active", true).order("sort_order")
        .then(({ data }) => setFaqs((data as Faq[]) ?? []));
    }
    loadStatus();
  }, [open, faqs, loadStatus]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns, tab, open]);

  async function send() {
    const question = text.trim().slice(0, MAX_CHARS);
    if (!question || busy) return;
    const history: ChatTurn[] = [...turns, { role: "user", content: question }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    const write = (content: string) => setTurns([...history, { role: "assistant", content }]);
    try {
      const res = await fetch("/api/assistente", {
        method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-MAX_TURNS) }),
      });
      if (res.type === "opaqueredirect" || res.status === 401) return write(SESSION_EXPIRED);
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        return write(err?.error ?? "Não consegui responder agora. Tente de novo em instantes ou abra um chamado no Suporte.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        write(answer);
      }
      answer += decoder.decode();
      write(answer.trim() || "Não consegui responder agora. Tente de novo em instantes.");
    } catch {
      write("Sem conexão com a internet. Verifique sua rede e tente de novo.");
    } finally {
      setBusy(false);
      loadStatus();
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Abrir assistente"
        className="fixed bottom-5 right-5 z-50 grid size-14 place-items-center rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/30 transition hover:scale-105 hover:bg-brand-600 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-400/50">
        <MessageCircle className="size-6" />
      </button>
    );
  }

  const limitReached = status?.limit != null && status.used >= status.limit;

  return (
    <section aria-label="Assistente"
      className="fixed bottom-5 right-5 z-50 flex h-[min(600px,calc(100dvh-6rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
      <header className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-brand-500"><Sparkles className="size-4" /></span>
          <div>
            <p className="text-sm font-semibold leading-tight">Assistente</p>
            <p className="text-xs text-navy-100/70">Dúvidas sobre a plataforma e o curso</p>
          </div>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Minimizar assistente" className="rounded-lg p-1.5 hover:bg-white/10">
          <Minus className="size-5" />
        </button>
      </header>

      <div className="grid grid-cols-2 border-b border-slate-200 text-sm font-semibold" role="tablist">
        {([["faq", "Dúvidas frequentes"], ["chat", "Perguntar"]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("py-2.5 transition", tab === id ? "border-b-2 border-brand-500 text-navy-900" : "text-slate-500 hover:text-navy-800")}>
            {label}
          </button>
        ))}
      </div>

      {tab === "faq" ? (
        <div className="flex-1 overflow-y-auto p-3">
          {faqs === null ? (
            <div className="grid h-full place-items-center text-slate-400"><Loader2 className="size-5 animate-spin" /></div>
          ) : faqs.length === 0 ? (
            <p className="p-4 text-center text-sm text-slate-500">Nenhuma dúvida frequente cadastrada ainda.</p>
          ) : (
            <ul className="space-y-2">
              {faqs.map((f) => (
                <li key={f.id} className="rounded-xl ring-1 ring-slate-200">
                  <button onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)} aria-expanded={openFaq === f.id}
                    className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left text-sm font-medium text-navy-900">
                    {f.question}
                    <ChevronDown className={cn("mt-0.5 size-4 shrink-0 text-slate-400 transition", openFaq === f.id && "rotate-180")} />
                  </button>
                  {openFaq === f.id && (
                    <div className="border-t border-slate-100 px-3 py-2.5 text-sm [&_.prose]:text-sm"><Markdown>{f.answer}</Markdown></div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setTab("chat")} className="mt-3 w-full rounded-xl bg-navy-50 py-2.5 text-sm font-semibold text-navy-800 hover:bg-navy-100">
            Não achou? Pergunte à IA
          </button>
        </div>
      ) : (
        <>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
            {turns.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                Olá! Pergunte sobre como usar a plataforma ou sobre técnicas de higienização. Eu respondo com base no guia da plataforma e na apostila do curso.
              </p>
            )}
            {turns.map((t, i) => (
              t.role === "user" ? (
                <div key={i} className="ml-8 whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand-500 px-3 py-2 text-sm text-white">{t.content}</div>
              ) : (
                <div key={i} className="mr-4 rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm text-slate-800 [&_.prose]:text-sm">
                  {t.content ? <Markdown>{t.content}</Markdown> : <span className="flex items-center gap-2 text-slate-500"><Loader2 className="size-4 animate-spin" />Pensando…</span>}
                </div>
              )
            ))}
          </div>
          {status && !status.enabled ? (
            <p className="border-t border-slate-200 p-3 text-center text-sm text-slate-500">O assistente com IA ainda não está ativo.</p>
          ) : (
            <div className="border-t border-slate-200 p-3">
              <div className="flex items-end gap-2">
                <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))} rows={2}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder={limitReached ? "Limite de perguntas do mês atingido" : "Pergunte qualquer coisa…"} disabled={limitReached}
                  aria-label="Sua pergunta"
                  className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50" />
                <button onClick={send} disabled={busy || !text.trim() || limitReached} aria-label="Enviar pergunta"
                  className="grid size-11 place-items-center rounded-xl bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-40">
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>{status ? (status.limit == null ? "Perguntas ilimitadas" : `${status.used} de ${status.limit} perguntas este mês`) : " "}</span>
                <span>{text.length}/{MAX_CHARS}</span>
              </div>
            </div>
          )}
        </>
      )}

      <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <Link href="/suporte" onClick={() => setOpen(false)} className="flex items-center gap-1 font-semibold text-brand-600 hover:underline">
          <LifeBuoy className="size-3.5" /> Abrir chamado no Suporte
        </Link>
        {tab === "chat" && turns.length > 0 && (
          <button onClick={() => setTurns([])} disabled={busy} className="flex items-center gap-1 text-slate-500 hover:text-navy-800 disabled:opacity-40">
            <RotateCcw className="size-3.5" /> Nova conversa
          </button>
        )}
      </footer>
    </section>
  );
}
