"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, CheckCircle2, CircleDollarSign, Download, HandCoins, Lock, Pencil, Plus, Search, Trash2, Wrench } from "lucide-react";
import { CancelDepositDialog, CompleteServiceDialog } from "@/components/agenda/deposit-dialogs";
import { ConflictWarning, type Conflict } from "@/components/agenda/conflict-warning";
import { DURATION_OPTIONS, durationLabel, PaymentSelect } from "@/components/agenda/schedule-dialog";
import { FeatureGate } from "@/components/feature-gate";
import { PeriodFilter } from "@/components/period-filter";
import type { Client } from "@/components/quotes/client-form";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader, StatCard } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { downloadCsv } from "@/lib/csv";
import { friendlyError } from "@/lib/errors";
import { dateBR, money, num, PAYMENT_METHODS, toISODate } from "@/lib/format";
import { periodRange, type PeriodKey } from "@/lib/period";
import { cn } from "@/lib/cn";
import { addMinutes, shortTime } from "@/lib/agenda";

export interface Service {
  id: string; client_id: string | null; quote_id: string | null; client_name: string; client_phone: string | null; client_address: string | null;
  service_type: string; service_date: string; amount: number; payment_method: string | null; status: string; notes: string | null; completed_at: string | null;
  start_time: string | null; duration_minutes: number; deposit_amount: number; settled_outside: boolean;
}
const STATUS: Record<string, { label: string; tone: "blue" | "amber" | "green" | "red" }> = {
  scheduled: { label: "Agendado", tone: "blue" }, in_progress: { label: "Em andamento", tone: "amber" },
  completed: { label: "Concluído", tone: "green" }, canceled: { label: "Cancelado", tone: "red" },
};

export default function ServicesPage() {
  return <FeatureGate feature="module.services"><Suspense fallback={<div className="skeleton h-96" />}><Services /></Suspense></FeatureGate>;
}

function Services() {
  const { has, limit } = useSession();
  const receivableOnly = useSearchParams().get("receber") === "1";
  const [rows, setRows] = useState<Service[]>([]);
  const [incomeIds, setIncomeIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [custom, setCustom] = useState(periodRange("30d"));
  const range = useMemo(() => periodRange(period, custom), [period, custom]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Service | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [completeFor, setCompleteFor] = useState<Service | null>(null);
  const [cancelFor, setCancelFor] = useState<Service | null>(null);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let query = supabase.from("services").select("*");
    if (receivableOnly) {
      const r = await supabase.rpc("services_receivable");
      query = query.in("id", ((r.data ?? []) as { id: string }[]).map((x) => x.id));
    } else query = query.gte("service_date", range.start).lte("service_date", range.end);
    const [s, f] = await Promise.all([
      query.order("service_date", { ascending: false }).order("start_time", { ascending: true, nullsFirst: false }),
      supabase.from("financial_entries").select("service_id").not("service_id", "is", null),
    ]);
    if (s.error) toast.error(friendlyError(s.error));
    setRows(((s.data as Service[]) ?? []).map((r) => ({ ...r, amount: Number(r.amount), deposit_amount: Number(r.deposit_amount) })));
    setIncomeIds(new Set(((f.data ?? []) as { service_id: string }[]).map((x) => x.service_id)));
    setLoading(false);
  }, [range.start, range.end, receivableOnly]);
  useEffect(() => { load(); }, [load]);

  const filtered = rows.filter((r) => (!status || r.status === status) &&
    (!q || [r.client_name, r.service_type, r.client_phone].some((v) => v?.toLowerCase().includes(q.toLowerCase()))));
  const done = rows.filter((r) => r.status === "completed");
  const revenue = done.reduce((s, r) => s + r.amount, 0);

  async function quickStatus(s: Service, next: string) {
    const { error } = await createClient().from("services").update({ status: next }).eq("id", s.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(`Serviço marcado como ${STATUS[next].label.toLowerCase()}.`);
    await load();
    afterStatus({ ...s, status: next }, s.status);
  }

  /** Concluído: oferece lançar o saldo. Cancelado com sinal: pergunta o que fazer com o sinal. */
  function afterStatus(s: Service, previous: string | null) {
    if (s.status === previous) return;
    if (s.status === "completed" && !incomeIds.has(s.id) && s.amount > 0) setCompleteFor(s);
    if (s.status === "canceled" && s.deposit_amount > 0) setCancelFor(s);
  }

  async function markSettled(s: Service) {
    const { error } = await createClient().from("services").update({ settled_outside: true }).eq("id", s.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Serviço marcado como recebido. Ele sai dos valores a receber.");
    load();
  }

  async function remove() {
    if (!toDelete) return;
    setBusy(true);
    const { error } = await createClient().from("services").delete().eq("id", toDelete.id);
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Serviço excluído."); setToDelete(null); load();
  }

  function exportCsv() {
    downloadCsv(`servicos-${range.start}-a-${range.end}.csv`,
      ["Data", "Horário", "Cliente", "Telefone", "Endereço", "Serviço", "Valor", "Sinal", "Pagamento", "Status", "Observações"],
      filtered.map((r) => [dateBR(r.service_date), r.start_time ? shortTime(r.start_time) : "", r.client_name, r.client_phone, r.client_address, r.service_type, r.amount, r.deposit_amount,
        r.payment_method ? PAYMENT_METHODS[r.payment_method] : "", STATUS[r.status].label, r.notes]));
  }

  const max = limit("limit.services_per_month");
  return (
    <>
      <PageHeader title="Serviços realizados" description="Registre seus trabalhos e acompanhe o histórico."
        actions={<>
          {has("feature.finance_export") ? <Button variant="secondary" onClick={exportCsv} disabled={!filtered.length}><Download className="size-4" />Exportar</Button>
            : <Button variant="secondary" onClick={() => toast.info("Exportação disponível no plano pago.")}><Lock className="size-3.5" />Exportar</Button>}
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="size-4" />Novo serviço</Button>
        </>} />
      <div className="mb-4 flex justify-end"><PeriodFilter value={period} onChange={setPeriod} custom={custom} onCustomChange={setCustom} allowCustom={has("feature.custom_period")} /></div>
      {receivableOnly && <div className="mb-4"><Alert tone="blue">Mostrando só os serviços com saldo a receber. Se você já recebeu e lançou o valor à mão no financeiro, use <b>Recebido</b> para tirá-lo da lista. <Link href="/servicos" className="font-semibold underline">Ver todos os serviços</Link></Alert></div>}
      {max !== null && <div className="mb-4"><Alert tone="blue">Seu plano permite registrar até <b>{max}</b> serviços por mês.</Alert></div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Serviços no período" icon={Wrench} value={num(rows.length)} />
        <StatCard loading={loading} label="Concluídos" icon={CheckCircle2} tone="green" value={num(done.length)} />
        <StatCard loading={loading} label="Agendados / em andamento" icon={CalendarClock} tone="brand" value={num(rows.filter((r) => r.status === "scheduled" || r.status === "in_progress").length)} />
        <StatCard loading={loading} label="Faturado (concluídos)" icon={CircleDollarSign} value={money(revenue)} hint={done.length ? `Média de ${money(revenue / done.length)} por serviço` : undefined} />
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input !pl-9" placeholder="Buscar por cliente, serviço ou telefone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex gap-1 overflow-x-auto">
            {[["", "Todos"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
              <button key={k} onClick={() => setStatus(k)} className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold", status === k ? "bg-navy-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>{l}</button>
            ))}
          </div>
        </div>
        {loading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-14" />)}</div>
          : filtered.length === 0 ? <EmptyState icon={Wrench} title="Nenhum serviço no período" description="Registre um serviço ou transforme um orçamento aprovado." />
          : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <li key={s.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-navy-900">{s.client_name}</p>
                      <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
                      {incomeIds.has(s.id) && <Badge tone="green">Receita lançada</Badge>}
                      {s.settled_outside && !incomeIds.has(s.id) && <Badge tone="green">Recebido</Badge>}
                    </div>
                    <p className="truncate text-sm text-slate-600">{s.service_type}</p>
                    <p className="text-xs text-slate-500">{dateBR(s.service_date)}{s.start_time && ` · ${shortTime(s.start_time)}–${addMinutes(s.start_time, s.duration_minutes)}`}{s.payment_method && ` · ${PAYMENT_METHODS[s.payment_method]}`}{s.client_phone && ` · ${s.client_phone}`}</p>
                    {s.deposit_amount > 0 && !incomeIds.has(s.id) && s.status !== "canceled" &&
                      <p className="text-xs font-medium text-brand-600">Sinal {money(s.deposit_amount)} · Saldo {money(Math.max(s.amount - s.deposit_amount, 0))}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="w-28 text-right font-semibold tabular-nums text-navy-900">{money(s.amount)}</p>
                    <select className="input !w-36 !py-1.5 text-xs" value={s.status} onChange={(e) => quickStatus(s, e.target.value)} aria-label="Alterar status">
                      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                    {s.status === "completed" && !incomeIds.has(s.id) && !s.settled_outside && s.amount - s.deposit_amount > 0 &&
                      <button className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50" title="Lançar receita" onClick={() => setCompleteFor(s)}><CircleDollarSign className="size-4" /></button>}
                    {receivableOnly && !s.settled_outside &&
                      <button className="rounded-lg p-2 text-navy-600 hover:bg-navy-50" title="Recebido (já lançado à mão no financeiro)" onClick={() => markSettled(s)}><HandCoins className="size-4" /></button>}
                    <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Editar" onClick={() => { setEditing(s); setFormOpen(true); }}><Pencil className="size-4" /></button>
                    <button className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Excluir" onClick={() => setToDelete(s)}><Trash2 className="size-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>

      <ServiceForm open={formOpen} onClose={() => setFormOpen(false)} service={editing}
        onSaved={async (s, previous) => { await load(); afterStatus(s, previous); }} />
      <CompleteServiceDialog service={completeFor} onClose={() => setCompleteFor(null)} onDone={load} />
      <CancelDepositDialog service={cancelFor} onClose={() => setCancelFor(null)} onDone={load} />
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy} danger confirmLabel="Excluir"
        title="Excluir serviço" message={<>Excluir o serviço de <b>{toDelete?.client_name}</b>? Se houver receita lançada, ela continua no financeiro.</>} />
    </>
  );
}

const emptyForm = { client_id: "", client_name: "", client_phone: "", client_address: "", service_type: "", service_date: toISODate(new Date()), start_time: "", duration_minutes: 120, amount: 0, payment_method: "pix", status: "scheduled", notes: "", deposit: 0, deposit_method: "pix" };

function ServiceForm({ open, onClose, service, onSaved }: { open: boolean; onClose: () => void; service: Service | null; onSaved: (s: Service, previousStatus: string | null) => void }) {
  const [form, setForm] = useState(emptyForm);
  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
  const [lastKey, setLastKey] = useState("");
  const key = `${open}-${service?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    setConflicts(null);
    setForm(service ? {
      client_id: service.client_id ?? "", client_name: service.client_name, client_phone: service.client_phone ?? "", client_address: service.client_address ?? "",
      service_type: service.service_type, service_date: service.service_date, amount: service.amount, payment_method: service.payment_method ?? "pix",
      status: service.status, notes: service.notes ?? "",
      start_time: service.start_time ? shortTime(service.start_time) : "", duration_minutes: service.duration_minutes,
      deposit: service.deposit_amount, deposit_method: "",
    } : { ...emptyForm, service_date: toISODate(new Date()) });
  }
  useEffect(() => { if (open) createClient().from("clients").select("*").order("name").then(({ data }) => setClients((data as Client[]) ?? [])); }, [open]);
  // forma de pagamento real do sinal já lançado (para não sobrescrever com o padrão)
  useEffect(() => {
    if (!open || !service || service.deposit_amount <= 0) return;
    createClient().from("financial_entries").select("payment_method").eq("deposit_service_id", service.id).maybeSingle()
      .then(({ data }) => setForm((f) => ({ ...f, deposit_method: f.deposit_method || data?.payment_method || "pix" })));
  }, [open, service]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (k === "service_date" || k === "start_time" || k === "duration_minutes" || k === "status") setConflicts(null);
    setForm((f) => ({ ...f, [k]: ["amount", "deposit", "duration_minutes"].includes(k) ? Number(e.target.value) : e.target.value }));
  };
  function pick(id: string) {
    const c = clients.find((x) => x.id === id);
    setForm((f) => ({ ...f, client_id: id, ...(c ? { client_name: c.name, client_phone: c.phone ?? "", client_address: [c.address, c.city].filter(Boolean).join(" - ") } : {}) }));
  }

  async function save() {
    if (!form.client_name.trim()) return toast.error("Informe o nome do cliente.");
    if (!form.service_type.trim()) return toast.error("Informe o tipo de serviço.");
    if (!form.service_date) return toast.error("Informe a data.");
    if (!(form.amount >= 0)) return toast.error("Valor inválido.");
    if (!(form.deposit >= 0)) return toast.error("Valor de sinal inválido.");
    const depositChanged = form.deposit !== (service?.deposit_amount ?? 0);
    if (depositChanged && form.deposit > form.amount) return toast.error("O sinal não pode ser maior que o valor do serviço.");
    setSaving(true);
    const supabase = createClient();
    const timeChanged = !service || form.service_date !== service.service_date || form.duration_minutes !== service.duration_minutes
      || form.start_time !== (service.start_time ? shortTime(service.start_time) : "");
    if (form.start_time && form.status !== "canceled" && timeChanged && conflicts === null) {
      const { data, error } = await supabase.rpc("service_conflicts", {
        p_date: form.service_date, p_start: form.start_time, p_duration: form.duration_minutes, p_ignore: service?.id ?? null,
      });
      if (error) { setSaving(false); return toast.error(friendlyError(error)); }
      if (data?.length) { setSaving(false); setConflicts(data as Conflict[]); return; }
    }
    const payload = {
      client_id: form.client_id || null, client_name: form.client_name.trim(), client_phone: form.client_phone.trim() || null,
      client_address: form.client_address.trim() || null, service_type: form.service_type.trim(), service_date: form.service_date,
      amount: form.amount, payment_method: form.payment_method || null, status: form.status, notes: form.notes.trim() || null,
      start_time: form.start_time || null, duration_minutes: form.duration_minutes,
    };
    const res = service ? await supabase.from("services").update(payload).eq("id", service.id).select().single()
      : await supabase.from("services").insert(payload).select().single();
    if (res.error) { setSaving(false); return toast.error(friendlyError(res.error)); }
    let saved = { ...(res.data as Service), amount: Number(res.data.amount), deposit_amount: Number(res.data.deposit_amount) };
    let depositMsg = "";
    if (depositChanged && saved.status !== "canceled") {
      const dep = await supabase.rpc("register_service_deposit", {
        p_service: saved.id, p_amount: form.deposit, p_method: form.deposit_method || "pix", p_date: toISODate(new Date()),
      });
      if (dep.error) {
        setSaving(false); onClose(); onSaved(saved, service?.status ?? null);
        return toast.error(`${service ? "Serviço atualizado" : "Serviço registrado"}, mas o sinal não foi lançado: ${friendlyError(dep.error)}`);
      }
      saved = { ...saved, deposit_amount: form.deposit };
      depositMsg = form.deposit > 0 ? ` Sinal de ${money(form.deposit)} lançado no financeiro.` : " Sinal removido do financeiro.";
    }
    setSaving(false);
    toast.success((service ? "Serviço atualizado." : "Serviço registrado.") + depositMsg);
    onClose();
    onSaved(saved, service?.status ?? null);
  }

  return (
    <Modal open={open} onClose={onClose} title={service ? "Editar serviço" : "Novo serviço"} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>{conflicts?.length ? "Salvar mesmo assim" : "Salvar"}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Cliente cadastrado</label>
          <select className="input" value={form.client_id} onChange={(e) => pick(e.target.value)}>
            <option value="">— Cliente avulso —</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className="label">Nome do cliente *</label><input className="input" value={form.client_name} onChange={set("client_name")} /></div>
        <div><label className="label">Telefone</label><input className="input" inputMode="tel" value={form.client_phone} onChange={set("client_phone")} /></div>
        <div className="sm:col-span-2"><label className="label">Endereço</label><input className="input" value={form.client_address} onChange={set("client_address")} /></div>
        <div className="sm:col-span-2"><label className="label">Tipo de serviço *</label><input className="input" placeholder="Ex.: Higienização de sofá 3 lugares + impermeabilização" value={form.service_type} onChange={set("service_type")} /></div>
        <div><label className="label">Data *</label><input type="date" className="input" value={form.service_date} onChange={set("service_date")} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Horário</label><input type="time" step={900} className="input" value={form.start_time} onChange={set("start_time")} /></div>
          <div><label className="label">Duração</label>
            <select className="input" value={form.duration_minutes} onChange={set("duration_minutes")}>
              {DURATION_OPTIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
            </select></div>
        </div>
        <div><label className="label">Valor cobrado (R$)</label><input type="number" min={0} step="0.01" className="input" value={form.amount} onChange={set("amount")} /></div>
        <div><label className="label">Forma de pagamento</label>
          <select className="input" value={form.payment_method} onChange={set("payment_method")}>{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label className="label">Status</label>
          <select className="input" value={form.status} onChange={set("status")}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        <div><label className="label">Sinal recebido (R$)</label><input type="number" min={0} step="0.01" className="input" value={form.deposit} onChange={set("deposit")} /></div>
        <div><label className="label">Forma de pagamento do sinal</label><PaymentSelect value={form.deposit_method || "pix"} onChange={(v) => setForm((f) => ({ ...f, deposit_method: v }))} /></div>
        <div className="sm:col-span-2"><label className="label">Observações</label><textarea rows={3} className="input" value={form.notes} onChange={set("notes")} /></div>
        {conflicts && <div className="sm:col-span-2"><ConflictWarning conflicts={conflicts} /></div>}
      </div>
    </Modal>
  );
}
