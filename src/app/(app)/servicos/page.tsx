"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, CheckCircle2, CircleDollarSign, Download, Lock, Pencil, Plus, Search, Trash2, Wrench } from "lucide-react";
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

export interface Service {
  id: string; client_id: string | null; quote_id: string | null; client_name: string; client_phone: string | null; client_address: string | null;
  service_type: string; service_date: string; amount: number; payment_method: string | null; status: string; notes: string | null; completed_at: string | null;
}
const STATUS: Record<string, { label: string; tone: "blue" | "amber" | "green" | "red" }> = {
  scheduled: { label: "Agendado", tone: "blue" }, in_progress: { label: "Em andamento", tone: "amber" },
  completed: { label: "Concluído", tone: "green" }, canceled: { label: "Cancelado", tone: "red" },
};

export default function ServicesPage() {
  return <FeatureGate feature="module.services"><Services /></FeatureGate>;
}

function Services() {
  const { has, limit } = useSession();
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
  const [incomeFor, setIncomeFor] = useState<Service | null>(null);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const [s, f] = await Promise.all([
      supabase.from("services").select("*").gte("service_date", range.start).lte("service_date", range.end).order("service_date", { ascending: false }),
      supabase.from("financial_entries").select("service_id").not("service_id", "is", null),
    ]);
    if (s.error) toast.error(friendlyError(s.error));
    setRows(((s.data as Service[]) ?? []).map((r) => ({ ...r, amount: Number(r.amount) })));
    setIncomeIds(new Set(((f.data ?? []) as { service_id: string }[]).map((x) => x.service_id)));
    setLoading(false);
  }, [range.start, range.end]);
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
    if (next === "completed" && !incomeIds.has(s.id) && s.amount > 0) setIncomeFor({ ...s, status: next });
  }

  async function registerIncome() {
    if (!incomeFor) return;
    setBusy(true);
    const { error } = await createClient().rpc("register_service_income", { p_service: incomeFor.id });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Receita lançada no financeiro.");
    setIncomeFor(null); load();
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
      ["Data", "Cliente", "Telefone", "Endereço", "Serviço", "Valor", "Pagamento", "Status", "Observações"],
      filtered.map((r) => [dateBR(r.service_date), r.client_name, r.client_phone, r.client_address, r.service_type, r.amount,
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
                    </div>
                    <p className="truncate text-sm text-slate-600">{s.service_type}</p>
                    <p className="text-xs text-slate-500">{dateBR(s.service_date)}{s.payment_method && ` · ${PAYMENT_METHODS[s.payment_method]}`}{s.client_phone && ` · ${s.client_phone}`}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="w-28 text-right font-semibold tabular-nums text-navy-900">{money(s.amount)}</p>
                    <select className="input !w-36 !py-1.5 text-xs" value={s.status} onChange={(e) => quickStatus(s, e.target.value)} aria-label="Alterar status">
                      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                    {s.status === "completed" && !incomeIds.has(s.id) && s.amount > 0 &&
                      <button className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50" title="Lançar receita" onClick={() => setIncomeFor(s)}><CircleDollarSign className="size-4" /></button>}
                    <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Editar" onClick={() => { setEditing(s); setFormOpen(true); }}><Pencil className="size-4" /></button>
                    <button className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Excluir" onClick={() => setToDelete(s)}><Trash2 className="size-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>

      <ServiceForm open={formOpen} onClose={() => setFormOpen(false)} service={editing}
        onSaved={async (s, becameCompleted) => { await load(); if (becameCompleted && !incomeIds.has(s.id) && s.amount > 0) setIncomeFor(s); }} />
      <ConfirmDialog open={!!incomeFor} onClose={() => setIncomeFor(null)} onConfirm={registerIncome} loading={busy} confirmLabel="Lançar receita"
        title="Registrar receita no financeiro?"
        message={<>Lançar <b>{money(incomeFor?.amount)}</b> de <b>{incomeFor?.client_name}</b> como entrada no financeiro? O sistema impede lançamentos duplicados do mesmo serviço.</>} />
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy} danger confirmLabel="Excluir"
        title="Excluir serviço" message={<>Excluir o serviço de <b>{toDelete?.client_name}</b>? Se houver receita lançada, ela continua no financeiro.</>} />
    </>
  );
}

const emptyForm = { client_id: "", client_name: "", client_phone: "", client_address: "", service_type: "", service_date: toISODate(new Date()), amount: 0, payment_method: "pix", status: "scheduled", notes: "" };

function ServiceForm({ open, onClose, service, onSaved }: { open: boolean; onClose: () => void; service: Service | null; onSaved: (s: Service, becameCompleted: boolean) => void }) {
  const [form, setForm] = useState(emptyForm);
  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState("");
  const key = `${open}-${service?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    setForm(service ? {
      client_id: service.client_id ?? "", client_name: service.client_name, client_phone: service.client_phone ?? "", client_address: service.client_address ?? "",
      service_type: service.service_type, service_date: service.service_date, amount: service.amount, payment_method: service.payment_method ?? "pix",
      status: service.status, notes: service.notes ?? "",
    } : emptyForm);
  }
  useEffect(() => { if (open) createClient().from("clients").select("*").order("name").then(({ data }) => setClients((data as Client[]) ?? [])); }, [open]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: k === "amount" ? Number(e.target.value) : e.target.value }));
  function pick(id: string) {
    const c = clients.find((x) => x.id === id);
    setForm((f) => ({ ...f, client_id: id, ...(c ? { client_name: c.name, client_phone: c.phone ?? "", client_address: [c.address, c.city].filter(Boolean).join(" - ") } : {}) }));
  }

  async function save() {
    if (!form.client_name.trim()) return toast.error("Informe o nome do cliente.");
    if (!form.service_type.trim()) return toast.error("Informe o tipo de serviço.");
    if (!form.service_date) return toast.error("Informe a data.");
    if (!(form.amount >= 0)) return toast.error("Valor inválido.");
    setSaving(true);
    const payload = {
      client_id: form.client_id || null, client_name: form.client_name.trim(), client_phone: form.client_phone.trim() || null,
      client_address: form.client_address.trim() || null, service_type: form.service_type.trim(), service_date: form.service_date,
      amount: form.amount, payment_method: form.payment_method || null, status: form.status, notes: form.notes.trim() || null,
    };
    const supabase = createClient();
    const res = service ? await supabase.from("services").update(payload).eq("id", service.id).select().single()
      : await supabase.from("services").insert(payload).select().single();
    setSaving(false);
    if (res.error) return toast.error(friendlyError(res.error));
    toast.success(service ? "Serviço atualizado." : "Serviço registrado.");
    onClose();
    const saved = { ...(res.data as Service), amount: Number(res.data.amount) };
    onSaved(saved, saved.status === "completed" && service?.status !== "completed");
  }

  return (
    <Modal open={open} onClose={onClose} title={service ? "Editar serviço" : "Novo serviço"} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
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
        <div><label className="label">Valor cobrado (R$)</label><input type="number" min={0} step="0.01" className="input" value={form.amount} onChange={set("amount")} /></div>
        <div><label className="label">Forma de pagamento</label>
          <select className="input" value={form.payment_method} onChange={set("payment_method")}>{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label className="label">Status</label>
          <select className="input" value={form.status} onChange={set("status")}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">Observações</label><textarea rows={3} className="input" value={form.notes} onChange={set("notes")} /></div>
      </div>
    </Modal>
  );
}
