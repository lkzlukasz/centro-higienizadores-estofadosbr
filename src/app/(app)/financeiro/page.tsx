"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, Download, Landmark, Lock, Pencil, PiggyBank, Plus, Search, Trash2, Wallet } from "lucide-react";
import { RevenueChart, type MonthPoint } from "@/components/charts/finance-charts";
import { FeatureGate } from "@/components/feature-gate";
import { PeriodFilter } from "@/components/period-filter";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader, StatCard } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { downloadCsv } from "@/lib/csv";
import { friendlyError } from "@/lib/errors";
import { dateBR, money, PAYMENT_METHODS, toISODate } from "@/lib/format";
import { periodRange, PERIOD_LABELS, type PeriodKey } from "@/lib/period";
import type { FinancialEntry } from "@/lib/types";
import { cn } from "@/lib/cn";

interface Category { key: string; kind: "income" | "expense"; label: string; sort_order: number }

export default function FinancePage() {
  return <FeatureGate feature="module.finance"><Finance /></FeatureGate>;
}

function Finance() {
  const { has, limit } = useSession();
  const [cats, setCats] = useState<Category[]>([]);
  const [rows, setRows] = useState<FinancialEntry[]>([]);
  const [series, setSeries] = useState<MonthPoint[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthBalance, setMonthBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [custom, setCustom] = useState(periodRange("30d"));
  const range = useMemo(() => periodRange(period, custom), [period, custom]);
  const [kind, setKind] = useState<"" | "income" | "expense">("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<FinancialEntry | null>(null);
  const [formKind, setFormKind] = useState<"income" | "expense" | null>(null);
  const [toDelete, setToDelete] = useState<FinancialEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const catLabel = useMemo(() => Object.fromEntries(cats.map((c) => [c.key, c.label])), [cats]);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const month = periodRange("month");
    const [c, e, m, s, mo] = await Promise.all([
      supabase.from("finance_categories").select("*").order("sort_order"),
      supabase.from("financial_entries").select("*").gte("entry_date", range.start).lte("entry_date", range.end)
        .order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase.rpc("finance_monthly_series", { p_months: 12 }),
      supabase.rpc("dashboard_summary", { p_start: range.start, p_end: range.end }),
      supabase.rpc("dashboard_summary", { p_start: month.start, p_end: month.end }),
    ]);
    const err = c.error || e.error || m.error || s.error || mo.error;
    if (err) toast.error(friendlyError(err));
    setCats((c.data as Category[]) ?? []);
    setRows(((e.data as FinancialEntry[]) ?? []).map((r) => ({ ...r, amount: Number(r.amount) })));
    setSeries(((m.data as MonthPoint[]) ?? []).map((p) => ({ ...p, income: Number(p.income), expense: Number(p.expense) })));
    setTotalBalance(Number(s.data?.balance_all ?? 0));
    setMonthBalance(Number(mo.data?.income ?? 0) - Number(mo.data?.expense ?? 0));
    setLoading(false);
  }, [range.start, range.end]);
  useEffect(() => { load(); }, [load]);

  const income = rows.filter((r) => r.kind === "income").reduce((s, r) => s + r.amount, 0);
  const expense = rows.filter((r) => r.kind === "expense").reduce((s, r) => s + r.amount, 0);
  const filtered = rows.filter((r) => (!kind || r.kind === kind) && (!cat || r.category === cat) &&
    (!q || r.description.toLowerCase().includes(q.toLowerCase()) || r.notes?.toLowerCase().includes(q.toLowerCase())));

  const byCategory = useMemo(() => {
    const map = new Map<string, { kind: string; total: number; count: number }>();
    rows.forEach((r) => { const m = map.get(r.category) ?? { kind: r.kind, total: 0, count: 0 }; m.total += r.amount; m.count++; map.set(r.category, m); });
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [rows]);

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    const { error } = await createClient().from("financial_entries").delete().eq("id", toDelete.id);
    setDeleting(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Lançamento excluído."); setToDelete(null); load();
  }

  function exportCsv() {
    downloadCsv(`financeiro-${range.start}-a-${range.end}.csv`,
      ["Data", "Tipo", "Categoria", "Descrição", "Valor", "Forma de pagamento", "Observações"],
      [...filtered.map((r) => [dateBR(r.entry_date), r.kind === "income" ? "Entrada" : "Saída", catLabel[r.category], r.description,
        r.kind === "income" ? r.amount : -r.amount, r.payment_method ? PAYMENT_METHODS[r.payment_method] : "", r.notes]),
        [], ["", "", "", "Total de entradas", income], ["", "", "", "Total de saídas", -expense], ["", "", "", "Saldo do período", income - expense]]);
  }

  const max = limit("limit.finance_entries_per_month");
  return (
    <>
      <PageHeader title="Gestão financeira" description="Entradas e saídas do seu negócio, com saldo calculado automaticamente."
        actions={<>
          {has("feature.finance_export") ? <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}><Download className="size-4" />Exportar relatório</Button>
            : <Button variant="secondary" onClick={() => toast.info("A exportação de relatórios está disponível no plano pago.")}><Lock className="size-3.5" />Exportar relatório</Button>}
          <Button variant="secondary" onClick={() => { setEditing(null); setFormKind("expense"); }}><ArrowDownRight className="size-4 text-rose-600" />Nova saída</Button>
          <Button onClick={() => { setEditing(null); setFormKind("income"); }}><Plus className="size-4" />Nova entrada</Button>
        </>} />
      <div className="mb-4 flex justify-end"><PeriodFilter value={period} onChange={setPeriod} custom={custom} onCustomChange={setCustom} allowCustom={has("feature.custom_period")} /></div>
      {max !== null && <div className="mb-4"><Alert tone="blue">Seu plano permite até <b>{max}</b> lançamentos por mês.</Alert></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Saldo acumulado" icon={Landmark} tone={totalBalance < 0 ? "red" : "navy"} value={money(totalBalance)} hint="Desde o primeiro lançamento" />
        <StatCard loading={loading} label="Saldo do mês" icon={PiggyBank} tone={monthBalance < 0 ? "red" : "brand"} value={money(monthBalance)} hint="Entradas − saídas deste mês" />
        <StatCard loading={loading} label="Total recebido" icon={ArrowUpRight} tone="green" value={money(income)} hint={PERIOD_LABELS[period]} />
        <StatCard loading={loading} label="Total gasto" icon={ArrowDownRight} tone="red" value={money(expense)} hint={`Saldo do período: ${money(income - expense)}`} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-bold text-navy-900">Entradas e saídas</h2>
          <p className="text-xs text-slate-500">Últimos 12 meses</p>
          <div className="mt-4">{loading ? <div className="skeleton h-[280px]" /> : <RevenueChart data={series} />}</div>
        </section>
        <section className="card p-5">
          <h2 className="font-bold text-navy-900">Relatório por categoria</h2>
          <p className="text-xs text-slate-500">{PERIOD_LABELS[period]} · {dateBR(range.start)} a {dateBR(range.end)}</p>
          {loading ? <div className="skeleton mt-4 h-48" /> : byCategory.length === 0 ? <p className="mt-6 text-sm text-slate-500">Sem lançamentos no período.</p> : (
            <ul className="mt-4 space-y-3">
              {byCategory.map(([k, v]) => {
                const base = v.kind === "income" ? income : expense;
                return (
                  <li key={k}>
                    <div className="flex justify-between text-sm"><span className="text-slate-600">{catLabel[k] ?? k} <span className="text-xs text-slate-400">({v.count})</span></span>
                      <span className={cn("font-semibold tabular-nums", v.kind === "income" ? "text-emerald-700" : "text-rose-700")}>{money(v.total)}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className={cn("h-full rounded-full", v.kind === "income" ? "bg-emerald-500" : "bg-brand-500")} style={{ width: `${base ? (v.total / base) * 100 : 0}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input !pl-9" placeholder="Buscar no histórico" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="input lg:!w-40" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setCat(""); }}>
            <option value="">Entradas e saídas</option><option value="income">Somente entradas</option><option value="expense">Somente saídas</option></select>
          <select className="input lg:!w-52" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Todas as categorias</option>{cats.filter((c) => !kind || c.kind === kind).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
        </div>
        {loading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)}</div>
          : filtered.length === 0 ? <EmptyState icon={Wallet} title="Nenhum lançamento encontrado" description="Registre entradas e saídas para acompanhar seu saldo." />
          : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.kind === "income" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                    {e.kind === "income" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy-900">{e.description}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">{dateBR(e.entry_date)} · {catLabel[e.category]}{e.payment_method && ` · ${PAYMENT_METHODS[e.payment_method]}`}
                      {e.service_id && <Badge tone="blue">Serviço</Badge>}{e.deposit_service_id && <Badge tone="brand">Sinal</Badge>}{e.refund_service_id && <Badge tone="red">Devolução</Badge>}</p>
                  </div>
                  <p className={cn("text-sm font-semibold tabular-nums", e.kind === "income" ? "text-emerald-700" : "text-rose-700")}>{e.kind === "income" ? "+" : "−"} {money(e.amount)}</p>
                  <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Editar" onClick={() => { setEditing(e); setFormKind(e.kind); }}><Pencil className="size-4" /></button>
                  <button className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Excluir" onClick={() => setToDelete(e)}><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
      </section>

      <EntryForm kind={formKind} entry={editing} cats={cats} onClose={() => setFormKind(null)} onSaved={load} />
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={deleting} danger confirmLabel="Excluir"
        title="Excluir lançamento" message={<>Excluir <b>{toDelete?.description}</b> ({money(toDelete?.amount)})?</>} />
    </>
  );
}

function EntryForm({ kind, entry, cats, onClose, onSaved }: { kind: "income" | "expense" | null; entry: FinancialEntry | null; cats: Category[]; onClose: () => void; onSaved: () => void }) {
  const blank = (k: "income" | "expense") => ({ kind: k, category: k === "income" ? "servico" : "produtos_quimicos", description: "", amount: "", entry_date: toISODate(new Date()), payment_method: "pix", notes: "" });
  const [form, setForm] = useState(blank("income"));
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState("");
  const key = `${kind}-${entry?.id ?? "new"}`;
  if (kind && key !== lastKey) {
    setLastKey(key);
    setForm(entry ? { kind: entry.kind, category: entry.category, description: entry.description, amount: String(entry.amount), entry_date: entry.entry_date, payment_method: entry.payment_method ?? "", notes: entry.notes ?? "" } : blank(kind));
  }
  if (!kind && lastKey) setLastKey("");

  async function save() {
    const amount = Number(String(form.amount).replace(",", "."));
    if (!form.description.trim()) return toast.error("Informe a descrição.");
    if (!(amount > 0)) return toast.error("Informe um valor maior que zero.");
    if (!form.entry_date) return toast.error("Informe a data.");
    setSaving(true);
    const payload = { kind: form.kind, category: form.category, description: form.description.trim(), amount, entry_date: form.entry_date, payment_method: form.payment_method || null, notes: form.notes.trim() || null };
    const supabase = createClient();
    const { error } = entry ? await supabase.from("financial_entries").update(payload).eq("id", entry.id) : await supabase.from("financial_entries").insert(payload);
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success(entry ? "Lançamento atualizado." : "Lançamento registrado.");
    onClose(); onSaved();
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isIncome = form.kind === "income";
  const linked = !!(entry?.service_id || entry?.deposit_service_id || entry?.refund_service_id);
  return (
    <Modal open={!!kind} onClose={onClose} title={entry ? "Editar lançamento" : isIncome ? "Nova entrada" : "Nova saída"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          {(["income", "expense"] as const).map((k) => (
            <button key={k} type="button" disabled={linked} onClick={() => setForm((f) => ({ ...f, kind: k, category: k === "income" ? "servico" : "produtos_quimicos" }))}
              className={cn("flex-1 rounded-lg py-2", form.kind === k ? (k === "income" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white") : "text-slate-500")}>{k === "income" ? "Entrada" : "Saída"}</button>
          ))}
        </div>
        <div className="sm:col-span-2"><label className="label">Descrição *</label><input className="input" value={form.description} onChange={set("description")} placeholder={isIncome ? "Ex.: Higienização sofá - Maria" : "Ex.: Galão de flotador 5L"} /></div>
        <div><label className="label">Categoria</label>
          <select className="input" value={form.category} onChange={set("category")} disabled={!!entry?.deposit_service_id || !!entry?.refund_service_id}>{cats.filter((c) => c.kind === form.kind).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
        <div><label className="label">Valor (R$) *</label><input className="input" inputMode="decimal" value={form.amount} onChange={set("amount")} placeholder="0,00" /></div>
        <div><label className="label">Data *</label><input type="date" className="input" value={form.entry_date} onChange={set("entry_date")} /></div>
        <div><label className="label">Forma de pagamento</label>
          <select className="input" value={form.payment_method} onChange={set("payment_method")}><option value="">—</option>{Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">Observações</label><textarea rows={2} className="input" value={form.notes} onChange={set("notes")} /></div>
      </div>
    </Modal>
  );
}
