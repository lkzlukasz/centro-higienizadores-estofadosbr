"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, LifeBuoy, Plus, RotateCcw } from "lucide-react";
import { FeatureGate } from "@/components/feature-gate";
import { useSession } from "@/components/session-provider";
import { AttachmentPicker, TicketThread, uploadTicketFile } from "@/components/support/ticket-thread";
import { PRIORITY_TONE, TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS, ticketNumber, type Ticket } from "@/components/support/types";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, dateTimeBR } from "@/lib/format";
import { cn } from "@/lib/cn";

export default function SupportPage() {
  return <FeatureGate feature="module.support"><Suspense fallback={<div className="skeleton h-96" />}><Support /></Suspense></FeatureGate>;
}

function Support() {
  const { has, profile } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get("t");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<"active" | "resolved" | "all">("active");

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("tickets").select("*").eq("user_id", profile.id).order("last_message_at", { ascending: false });
    if (error) toast.error(friendlyError(error));
    setTickets((data as Ticket[]) ?? []); setLoading(false);
  }, [profile.id]);
  useEffect(() => { load(); }, [load]);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;
  const visible = useMemo(() => tickets.filter((t) => filter === "all" || (filter === "resolved" ? t.status === "resolved" : t.status !== "resolved")), [tickets, filter]);
  const select = (id: string | null) => router.push(id ? `/suporte?t=${id}` : "/suporte", { scroll: false });

  async function setStatus(status: "open" | "resolved") {
    if (!selected) return;
    const { error } = await createClient().from("tickets").update({ status }).eq("id", selected.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(status === "resolved" ? "Chamado marcado como resolvido." : "Chamado reaberto."); load();
  }

  return (
    <>
      <PageHeader title="Central de suporte" description="Abra um chamado e acompanhe as respostas da nossa equipe."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Novo chamado</Button>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className={cn("card overflow-hidden", selected && "hidden lg:block")}>
          <div className="flex gap-1 border-b border-slate-100 p-2" role="tablist">
            {([["active", "Em andamento"], ["resolved", "Resolvidos"], ["all", "Todos"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                className={cn("flex-1 rounded-lg px-2 py-1.5 text-sm font-medium", filter === k ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-100")}>{l}</button>
            ))}
          </div>
          {loading ? <div className="space-y-2 p-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}</div>
            : visible.length === 0 ? <EmptyState icon={LifeBuoy} title="Nenhum chamado aqui" description="Quando você abrir um chamado, ele aparece nesta lista." />
            : (
              <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
                {visible.map((t) => (
                  <li key={t.id}>
                    <button onClick={() => select(t.id)} className={cn("w-full px-4 py-3 text-left transition hover:bg-slate-50", t.id === selectedId && "bg-brand-50")}>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono">{ticketNumber(t.number)}</span><span>{dateBR(t.last_message_at)}</span>
                      </div>
                      <p className="mt-0.5 truncate font-semibold text-navy-900">{t.subject}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5"><Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>
                        <span className="text-xs text-slate-500">{TICKET_CATEGORIES[t.category]}</span></div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>

        <section className={cn("min-w-0", !selected && "hidden lg:block")}>
          {!selected ? (
            <div className="card"><EmptyState icon={LifeBuoy} title="Selecione um chamado" description="Escolha um chamado na lista ou abra um novo." /></div>
          ) : (
            <div className="card p-4 sm:p-6">
              <button onClick={() => select(null)} className="mb-3 flex items-center gap-1 text-sm text-slate-500 lg:hidden"><ArrowLeft className="size-4" />Voltar</button>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-500">{ticketNumber(selected.number)} · aberto em {dateTimeBR(selected.created_at)}</p>
                  <h2 className="mt-1 text-lg font-bold text-navy-900">{selected.subject}</h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={TICKET_STATUS[selected.status].tone}>{TICKET_STATUS[selected.status].label}</Badge>
                    <Badge>{TICKET_CATEGORIES[selected.category]}</Badge>
                    <Badge tone={PRIORITY_TONE[selected.priority]}>Prioridade {TICKET_PRIORITIES[selected.priority].toLowerCase()}</Badge>
                  </div>
                </div>
                {selected.status === "resolved"
                  ? <Button size="sm" variant="secondary" onClick={() => setStatus("open")}><RotateCcw className="size-4" />Reabrir</Button>
                  : <Button size="sm" variant="secondary" onClick={() => setStatus("resolved")}><CheckCircle2 className="size-4" />Marcar como resolvido</Button>}
              </div>
              <TicketThread ticket={selected} canAttach={has("feature.support_attachments")} onChanged={load} />
            </div>
          )}
        </section>
      </div>
      <NewTicketModal open={creating} onClose={() => setCreating(false)} canAttach={has("feature.support_attachments")} userId={profile.id}
        onCreated={(id) => { setCreating(false); load(); select(id); }} />
    </>
  );
}

function NewTicketModal({ open, onClose, onCreated, canAttach, userId }: {
  open: boolean; onClose: () => void; onCreated: (id: string) => void; canAttach: boolean; userId: string;
}) {
  const [form, setForm] = useState({ subject: "", category: "cursos", priority: "normal", body: "" });
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setForm({ subject: "", category: "cursos", priority: "normal", body: "" }); setFile(null); } }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.subject.trim().length < 3) return toast.error("Informe o assunto (mínimo 3 caracteres).");
    if (form.body.trim().length < 10) return toast.error("Descreva a sua dúvida (mínimo 10 caracteres).");
    setSaving(true);
    try {
      const id = crypto.randomUUID();
      const path = file ? await uploadTicketFile(userId, id, file) : null;
      const { data, error } = await createClient().rpc("open_ticket", {
        p_subject: form.subject, p_category: form.category, p_priority: form.priority, p_body: form.body,
        p_id: id, p_attachment_path: path, p_attachment_name: file?.name ?? null,
      });
      if (error) throw error;
      toast.success("Chamado aberto! Responderemos por aqui."); onCreated(data as string);
    } catch (err) { toast.error(friendlyError(err)); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo chamado" size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="new-ticket" loading={saving}>Abrir chamado</Button></>}>
      <form id="new-ticket" onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="t-subject">Assunto</label>
          <input id="t-subject" className="input" maxLength={160} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Resuma a sua dúvida" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="t-cat">Categoria</label>
            <select id="t-cat" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.entries(TICKET_CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label" htmlFor="t-pri">Prioridade</label>
            <select id="t-pri" className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {Object.entries(TICKET_PRIORITIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        </div>
        <div><label className="label" htmlFor="t-body">Descrição</label>
          <textarea id="t-body" className="input min-h-36" maxLength={5000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Conte o que aconteceu, em qual tela e, se possível, o que você esperava." /></div>
        <AttachmentPicker file={file} onChange={setFile} disabled={!canAttach} disabledHint="Anexos disponíveis no plano pago" />
      </form>
    </Modal>
  );
}
