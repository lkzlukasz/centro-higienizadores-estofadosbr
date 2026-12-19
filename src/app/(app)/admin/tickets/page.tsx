"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, LifeBuoy, Search } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { TicketThread } from "@/components/support/ticket-thread";
import { PRIORITY_TONE, TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS, ticketNumber, type Ticket } from "@/components/support/types";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, dateTimeBR } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Staff { id: string; full_name: string | null; email: string | null }
const PRIORITY_ORDER: Record<string, number> = { urgente: 0, alta: 1, normal: 2, baixa: 3 };

export default function AdminTicketsPage() {
  return <Suspense fallback={<div className="skeleton h-96" />}><AdminTickets /></Suspense>;
}

function AdminTickets() {
  const { profile } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get("t");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("pending");
  const [category, setCategory] = useState("");
  const [mine, setMine] = useState(false);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    let query = supabase.from("tickets").select("*, profiles!tickets_user_id_fkey(full_name, email)").order("last_message_at", { ascending: false }).limit(300);
    if (status === "pending") query = query.in("status", ["open", "in_progress"]);
    else if (status) query = query.eq("status", status);
    if (category) query = query.eq("category", category);
    if (mine) query = query.eq("assigned_to", profile.id);
    const term = q.trim();
    if (term) query = /^#?\d+$/.test(term) ? query.eq("number", Number(term.replace("#", ""))) : query.ilike("subject", `%${term}%`);
    const { data, error } = await query;
    if (error) toast.error(friendlyError(error));
    const list = ((data as Ticket[]) ?? []);
    if (status === "pending") list.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.last_message_at.localeCompare(b.last_message_at));
    setTickets(list); setLoading(false);
  }, [status, category, mine, q, profile.id]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    createClient().from("profiles").select("id, full_name, email").in("role", ["admin", "support"]).eq("is_active", true).order("full_name")
      .then(({ data }) => setStaff((data as Staff[]) ?? []));
  }, []);

  const [selected, setSelected] = useState<Ticket | null>(null);
  useEffect(() => {
    if (!selectedId) { setSelected(null); return; }
    const inList = tickets.find((t) => t.id === selectedId);
    if (inList) { setSelected(inList); return; }
    createClient().from("tickets").select("*, profiles!tickets_user_id_fkey(full_name, email)").eq("id", selectedId).maybeSingle()
      .then(({ data }) => setSelected((data as Ticket) ?? null));
  }, [selectedId, tickets]);

  const select = (id: string | null) => router.push(id ? `/admin/tickets?t=${id}` : "/admin/tickets", { scroll: false });

  async function update(patch: Partial<Ticket>) {
    if (!selected) return;
    const { error } = await createClient().from("tickets").update(patch).eq("id", selected.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Chamado atualizado."); setSelected({ ...selected, ...patch }); load();
  }

  return (
    <>
    <PageHeader title="Chamados de suporte" description="Responda e acompanhe os chamados dos usuários." />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <section className={cn("card overflow-hidden", selected && "hidden xl:block")}>
        <div className="space-y-2 border-b border-slate-100 p-3">
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Buscar por número ou assunto" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar chamados" /></div>
          <div className="grid grid-cols-2 gap-2">
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
              <option value="pending">Precisam de resposta</option>
              {Object.entries(TICKET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              <option value="">Todos os status</option>
            </select>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
              <option value="">Todas as categorias</option>
              {Object.entries(TICKET_CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="size-4 accent-brand-500" />Somente atribuídos a mim</label>
        </div>
        {loading ? <div className="space-y-2 p-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16" />)}</div>
          : tickets.length === 0 ? <EmptyState icon={LifeBuoy} title="Nenhum chamado encontrado" description="Ajuste os filtros para ver outros chamados." />
          : (
            <ul className="max-h-[72vh] divide-y divide-slate-100 overflow-y-auto">
              {tickets.map((t) => (
                <li key={t.id}>
                  <button onClick={() => select(t.id)} className={cn("w-full px-4 py-3 text-left hover:bg-slate-50", t.id === selectedId && "bg-brand-50")}>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono">{ticketNumber(t.number)}</span><span>{dateBR(t.last_message_at)}</span></div>
                    <p className="mt-0.5 truncate font-semibold text-navy-900">{t.subject}</p>
                    <p className="truncate text-xs text-slate-500">{t.profiles?.full_name ?? t.profiles?.email ?? "Usuário"}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>
                      <Badge tone={PRIORITY_TONE[t.priority]}>{TICKET_PRIORITIES[t.priority]}</Badge>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className={cn("min-w-0", !selected && "hidden xl:block")}>
        {!selected ? <div className="card"><EmptyState icon={LifeBuoy} title="Selecione um chamado" description="As mensagens e as ações aparecem aqui." /></div> : (
          <div className="card p-4 sm:p-6">
            <button onClick={() => select(null)} className="mb-3 flex items-center gap-1 text-sm text-slate-500 xl:hidden"><ArrowLeft className="size-4" />Voltar</button>
            <div className="border-b border-slate-100 pb-4">
              <p className="font-mono text-xs text-slate-500">{ticketNumber(selected.number)} · aberto em {dateTimeBR(selected.created_at)}</p>
              <h2 className="mt-1 text-lg font-bold text-navy-900">{selected.subject}</h2>
              <p className="text-sm text-slate-600">{selected.profiles?.full_name ?? "Usuário"} {selected.profiles?.email && <span className="text-slate-400">· {selected.profiles.email}</span>}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div><label className="label" htmlFor="tk-status">Status</label>
                  <select id="tk-status" className="input" value={selected.status} onChange={(e) => update({ status: e.target.value })}>
                    {Object.entries(TICKET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
                <div><label className="label" htmlFor="tk-pri">Prioridade</label>
                  <select id="tk-pri" className="input" value={selected.priority} onChange={(e) => update({ priority: e.target.value })}>
                    {Object.entries(TICKET_PRIORITIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div><label className="label" htmlFor="tk-cat">Categoria</label>
                  <select id="tk-cat" className="input" value={selected.category} onChange={(e) => update({ category: e.target.value })}>
                    {Object.entries(TICKET_CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div><label className="label" htmlFor="tk-assign">Responsável</label>
                  <select id="tk-assign" className="input" value={selected.assigned_to ?? ""} onChange={(e) => update({ assigned_to: e.target.value || null })}>
                    <option value="">Ninguém</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name ?? s.email}</option>)}</select></div>
              </div>
              {selected.category === "assinatura" && (
                <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-800">Pedido de assinatura: depois de combinar o pagamento, ative o plano em <a className="font-semibold underline" href="/admin/usuarios">Usuários</a> (Alterar plano).</p>
              )}
            </div>
            <TicketThread ticket={selected} canAttach onChanged={load} staffView />
          </div>
        )}
      </section>
    </div>
    </>
  );
}
