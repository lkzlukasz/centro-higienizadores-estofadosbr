"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, dateTimeBR } from "@/lib/format";
import type { Plan, Profile, Role } from "@/lib/types";

const PAGE = 25;
const ROLES: Record<Role, { label: string; tone: "brand" | "blue" | "slate" }> = {
  admin: { label: "Administrador", tone: "brand" }, support: { label: "Suporte", tone: "blue" }, user: { label: "Aluno/usuário", tone: "slate" },
};
const SUB_STATUS: Record<string, string> = { pending: "Pendente", trialing: "Teste", active: "Ativa", past_due: "Em atraso", canceled: "Cancelada", expired: "Expirada" };
interface Sub { id: string; status: string; source: string; provider: string | null; started_at: string; current_period_end: string | null; canceled_at: string | null; notes: string | null; plans: { name: string } | null }

export default function AdminUsers() {
  const { isAdmin, profile: me } = useSession();
  const [rows, setRows] = useState<Profile[] | null>(null);
  const [total, setTotal] = useState(0);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [q, setQ] = useState(""); const [term, setTerm] = useState("");
  const [planF, setPlanF] = useState(""); const [roleF, setRoleF] = useState(""); const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Profile | null>(null);

  useEffect(() => { const t = setTimeout(() => { setTerm(q.trim()); setPage(0); }, 350); return () => clearTimeout(t); }, [q]);
  useEffect(() => { createClient().from("plans").select("*").order("sort_order").then(({ data }) => setPlans((data as Plan[]) ?? [])); }, []);

  const load = useCallback(async () => {
    let query = createClient().from("profiles").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (term) { const t = term.replace(/[%,()]/g, " "); query = query.or(`full_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%,business_name.ilike.%${t}%`); }
    if (planF) query = query.eq("plan_id", planF);
    if (roleF) query = query.eq("role", roleF);
    const { data, count, error } = await query;
    if (error) toast.error(friendlyError(error));
    setRows((data as Profile[]) ?? []); setTotal(count ?? 0);
  }, [term, planF, roleF, page]);
  useEffect(() => { load(); }, [load]);

  const planName = (id: string | null) => plans.find((p) => p.id === id)?.name ?? "—";
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageHeader title="Usuários" description={`${total} conta${total === 1 ? "" : "s"} encontrada${total === 1 ? "" : "s"}.`} />
      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3 md:flex-row">
          <label className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Buscar por nome, e-mail, telefone ou empresa" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select className="input md:w-48" value={planF} onChange={(e) => { setPlanF(e.target.value); setPage(0); }} aria-label="Plano">
            <option value="">Todos os planos</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <select className="input md:w-48" value={roleF} onChange={(e) => { setRoleF(e.target.value); setPage(0); }} aria-label="Perfil">
            <option value="">Todos os perfis</option>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
        {rows === null ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)}</div>
          : rows.length === 0 ? <EmptyState icon={Users} title="Nenhum usuário encontrado" /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Usuário</th><th className="px-4 py-3">Plano</th><th className="px-4 py-3">Perfil</th><th className="px-4 py-3">Cadastro</th><th className="px-4 py-3">Situação</th><th /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3"><p className="font-semibold text-navy-900">{u.full_name || "Sem nome"}</p><p className="text-xs text-slate-500">{u.email}{u.phone && ` · ${u.phone}`}</p></td>
                      <td className="px-4 py-3">{planName(u.plan_id)}</td>
                      <td className="px-4 py-3"><Badge tone={ROLES[u.role].tone}>{ROLES[u.role].label}</Badge></td>
                      <td className="px-4 py-3 text-slate-500">{dateBR(u.created_at)}</td>
                      <td className="px-4 py-3">{u.is_active ? <Badge tone="green">Ativa</Badge> : <Badge tone="red">Bloqueada</Badge>}</td>
                      <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => setSel(u)}><UserCog className="size-4" />{isAdmin ? "Gerenciar" : "Detalhes"}</Button></td>
                    </tr>))}
                </tbody>
              </table>
            </div>
          )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
            <span>Página {page + 1} de {pages}</span>
            <div className="flex gap-1">
              <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Anterior"><ChevronLeft className="size-4" /></Button>
              <Button size="sm" variant="secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label="Próxima"><ChevronRight className="size-4" /></Button>
            </div>
          </div>)}
      </div>
      {sel && <UserModal user={sel} plans={plans} isAdmin={isAdmin} isSelf={sel.id === me.id} onClose={() => setSel(null)} onChanged={() => { load(); }} />}
    </>
  );
}

function UserModal({ user, plans, isAdmin, isSelf, onClose, onChanged }: { user: Profile; plans: Plan[]; isAdmin: boolean; isSelf: boolean; onClose: () => void; onChanged: () => void }) {
  const [u, setU] = useState(user);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [plan, setPlan] = useState(user.plan_id ?? "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmBilling, setConfirmBilling] = useState(false);
  const [stats, setStats] = useState<{ quotes: number; services: number; lessons: number } | null>(null);

  const loadSubs = useCallback(async () => {
    const supabase = createClient();
    const [{ data }, q, s, l] = await Promise.all([
      supabase.from("subscriptions").select("*, plans(name)").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("quotes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("services").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("lesson_progress").select("lesson_id", { count: "exact", head: true }).eq("user_id", user.id),
    ]);
    setSubs((data as Sub[]) ?? []);
    setStats({ quotes: q.count ?? 0, services: s.count ?? 0, lessons: l.count ?? 0 });
  }, [user.id]);
  useEffect(() => { loadSubs(); }, [loadSubs]);

  async function refresh() {
    const { data } = await createClient().from("profiles").select("*").eq("id", user.id).single();
    if (data) { setU(data as Profile); setPlan((data as Profile).plan_id ?? ""); }
    loadSubs(); onChanged();
  }
  async function changePlan() {
    if (!plan || plan === u.plan_id) return;
    setBusy("plan");
    const { error } = await createClient().rpc("admin_set_user_plan", { p_user: u.id, p_plan: plan, p_notes: notes.trim() || null });
    setBusy(null);
    if (error) return toast.error(friendlyError(error));
    toast.success("Plano alterado."); setNotes(""); refresh();
  }
  const paidSub = subs.find((s) => s.source === "gateway" && s.provider === "mercadopago" && !s.canceled_at && ["active", "trialing", "past_due", "pending"].includes(s.status));
  async function cancelBilling() {
    setBusy("billing");
    const r = await fetch("/api/admin/assinatura/cancelar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null); setConfirmBilling(false);
    if (!r.ok) return toast.error(d.error ?? "Não foi possível cancelar a cobrança.");
    toast.success(d.periodEnd ? `Cobrança cancelada. O plano continua liberado até ${dateBR(d.periodEnd)}.` : "Cobrança cancelada.");
    refresh();
  }
  async function update(change: Partial<Profile>, msg: string, key: string) {
    setBusy(key);
    const { error } = await createClient().from("profiles").update(change).eq("id", u.id);
    setBusy(null);
    if (error) return toast.error(friendlyError(error));
    toast.success(msg); refresh();
  }

  return (
    <Modal open onClose={onClose} title={u.full_name || u.email || "Usuário"} size="lg">
      <div className="space-y-6">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {([["E-mail", u.email], ["WhatsApp", u.phone], ["Empresa", u.business_name], ["Cidade", [u.city, u.state].filter(Boolean).join(" / ")], ["Cadastro", dateTimeBR(u.created_at)]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-medium text-navy-900">{v || "—"}</dd></div>))}
        </dl>
        {stats && <div className="grid grid-cols-3 gap-3 text-center">
          {([["Orçamentos", stats.quotes], ["Serviços", stats.services], ["Aulas concluídas", stats.lessons]] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-bold text-navy-900">{v}</p><p className="text-xs text-slate-500">{k}</p></div>))}
        </div>}

        {isAdmin && (
          <section className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h3 className="font-bold text-navy-900">Plano de acesso</h3>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select className="input sm:w-56" value={plan} onChange={(e) => setPlan(e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <input className="input flex-1" placeholder="Observação (ex.: pagamento via Pix em 12/2026)" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <Button onClick={changePlan} loading={busy === "plan"} disabled={plan === u.plan_id}>Aplicar</Button>
            </div>
            <p className="text-xs text-slate-500">A liberação manual fica registrada no histórico. Assinaturas pagas pelo Mercado Pago são registradas automaticamente.</p>
            {paidSub && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <span>Este usuário paga pelo <b>Mercado Pago</b>. Para trocar o plano, cancele a cobrança primeiro (o acesso segue até o fim do período pago).</span>
                <Button variant="danger" loading={busy === "billing"} onClick={() => setConfirmBilling(true)}>Cancelar cobrança</Button>
              </div>)}
          </section>)}
        <ConfirmDialog open={confirmBilling} onClose={() => setConfirmBilling(false)} onConfirm={cancelBilling} loading={busy === "billing"} danger
          title="Cancelar cobrança no Mercado Pago" confirmLabel="Cancelar cobrança"
          message="A assinatura deste usuário é cancelada no Mercado Pago e nenhuma nova cobrança será feita. O plano continua liberado até o fim do período já pago." />

        {isAdmin && (
          <section className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-2 font-bold text-navy-900"><ShieldCheck className="size-4" />Perfil de acesso</h3>
              <select className="input" value={u.role} disabled={isSelf || busy === "role"} onChange={(e) => update({ role: e.target.value as Role }, "Perfil de acesso alterado.", "role")}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              {isSelf && <p className="mt-1 text-xs text-slate-400">Você não pode alterar o seu próprio perfil.</p>}
            </div>
            <div>
              <h3 className="mb-2 font-bold text-navy-900">Situação da conta</h3>
              <Button variant={u.is_active ? "danger" : "primary"} className="w-full" disabled={isSelf} loading={busy === "active"}
                onClick={() => update({ is_active: !u.is_active }, u.is_active ? "Conta bloqueada." : "Conta reativada.", "active")}>
                {u.is_active ? "Bloquear acesso" : "Reativar conta"}</Button>
            </div>
          </section>)}

        <section>
          <h3 className="mb-2 font-bold text-navy-900">Histórico de assinaturas</h3>
          {subs.length === 0 ? <p className="text-sm text-slate-500">Nenhuma assinatura registrada: o usuário está no plano gratuito padrão.</p> : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {subs.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <span className="font-medium text-navy-900">{s.plans?.name}</span>
                  <Badge tone={s.status === "active" ? "green" : s.status === "canceled" ? "slate" : "amber"}>{SUB_STATUS[s.status] ?? s.status}</Badge>
                  <span className="text-xs text-slate-500">{s.source === "manual" ? "Liberação manual" : s.provider ?? "Gateway"} · desde {dateBR(s.started_at)}{s.canceled_at && ` · encerrada em ${dateBR(s.canceled_at)}`}</span>
                  {s.notes && <span className="w-full text-xs text-slate-500">{s.notes}</span>}
                </li>))}
            </ul>)}
        </section>
      </div>
    </Modal>
  );
}
