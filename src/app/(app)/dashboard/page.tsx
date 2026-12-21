"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowUpRight, Calculator, CalendarDays, CircleDollarSign, HandCoins, FileText, Plus, Receipt, TrendingUp, Wallet, Wrench,
} from "lucide-react";
import { BalanceChart, RevenueChart, ServicesChart, type MonthPoint } from "@/components/charts/finance-charts";
import { FeatureGate } from "@/components/feature-gate";
import { PeriodFilter } from "@/components/period-filter";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, PageHeader, StatCard } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, money, num, toISODate } from "@/lib/format";
import { addMinutes, shortTime } from "@/lib/agenda";
import { periodRange, PERIOD_LABELS, type PeriodKey } from "@/lib/period";
import type { FinancialEntry } from "@/lib/types";
import { cn } from "@/lib/cn";

interface TodayService { id: string; client_name: string; service_type: string; start_time: string | null; duration_minutes: number; status: string }
interface Receivable { id: string; balance: number }

interface Summary {
  balance_all: number; income: number; expense: number; month_revenue: number;
  services_completed: number; services_revenue: number; quotes_count: number; quotes_approved: number;
}

export default function DashboardPage() {
  return <FeatureGate feature="module.dashboard"><Dashboard /></FeatureGate>;
}

function Dashboard() {
  const { profile, has } = useSession();
  const withServices = has("module.services");
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [custom, setCustom] = useState(periodRange("30d"));
  const range = useMemo(() => periodRange(period, custom), [period, custom]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [series, setSeries] = useState<MonthPoint[]>([]);
  const [latest, setLatest] = useState<FinancialEntry[]>([]);
  const [today, setToday] = useState<TodayService[]>([]);
  const [receivable, setReceivable] = useState<Receivable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const supabase = createClient();
    const [s, m, l, t, r] = await Promise.all([
      supabase.rpc("dashboard_summary", { p_start: range.start, p_end: range.end }),
      supabase.rpc("finance_monthly_series", { p_months: 12 }),
      supabase.from("financial_entries").select("*").order("entry_date", { ascending: false }).order("created_at", { ascending: false }).limit(8),
      withServices ? supabase.from("services").select("id, client_name, service_type, start_time, duration_minutes, status")
        .eq("service_date", toISODate(new Date())).neq("status", "canceled").order("start_time", { nullsFirst: false }) : null,
      withServices ? supabase.rpc("services_receivable") : null,
    ]);
    setToday((t?.data as TodayService[]) ?? []);
    setReceivable(((r?.data as Receivable[]) ?? []).map((x) => ({ ...x, balance: Number(x.balance) })));
    const err = s.error || m.error || l.error || t?.error || r?.error;
    if (err) setError(friendlyError(err));
    setSummary((s.data as Summary) ?? null);
    setSeries(((m.data as MonthPoint[]) ?? []).map((p) => ({ ...p, income: Number(p.income), expense: Number(p.expense), services: Number(p.services), service_revenue: Number(p.service_revenue) })));
    setLatest((l.data as FinancialEntry[]) ?? []);
    setLoading(false);
  }, [range.start, range.end, withServices]);

  useEffect(() => { load(); }, [load]);

  const cur = series.at(-1), prev = series.at(-2);
  const variation = (a?: number, b?: number) => (b ? ((Number(a ?? 0) - b) / b) * 100 : null);
  const revVar = variation(cur?.income, prev?.income);
  const svcVar = variation(cur?.services, prev?.services);
  const avgTicket = summary && summary.services_completed > 0 ? summary.services_revenue / summary.services_completed : 0;
  const periodBalance = summary ? Number(summary.income) - Number(summary.expense) : 0;
  const firstName = (profile.full_name || "").split(" ")[0];
  const hasData = series.some((p) => p.income || p.expense || p.services);

  return (
    <>
      <PageHeader
        title={firstName ? `Olá, ${firstName}!` : "Dashboard"}
        description={`Resumo do seu negócio · ${PERIOD_LABELS[period]}`}
        actions={<PeriodFilter value={period} onChange={setPeriod} custom={custom} onCustomChange={setCustom} />}
      />
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Saldo atual" icon={Wallet} tone={summary && summary.balance_all < 0 ? "red" : "navy"}
          value={money(summary?.balance_all)} hint="Todas as entradas menos todas as saídas" />
        <StatCard loading={loading} label="Total de entradas" icon={ArrowUpRight} tone="green" value={money(summary?.income)} hint={`Saldo do período: ${money(periodBalance)}`} />
        <StatCard loading={loading} label="Total de saídas" icon={ArrowDownRight} tone="red" value={money(summary?.expense)} />
        <StatCard loading={loading} label="Faturamento do mês" icon={CircleDollarSign} tone="brand" value={money(summary?.month_revenue)}
          hint={revVar !== null ? <Trend v={revVar} label="vs. mês anterior" /> : "Sem dados do mês anterior"} />
        <StatCard loading={loading} label="Serviços realizados" icon={Wrench} value={num(summary?.services_completed)}
          hint={svcVar !== null ? <Trend v={svcVar} label="no mês vs. anterior" /> : "Concluídos no período"} />
        <StatCard loading={loading} label="Média por serviço" icon={TrendingUp} tone="brand" value={money(avgTicket)} hint="Ticket médio no período" />
        <StatCard loading={loading} label="Orçamentos realizados" icon={Calculator} value={num(summary?.quotes_count)}
          hint={summary ? `${num(summary.quotes_approved)} aprovados` : undefined} />
        <StatCard loading={loading} label="Taxa de aprovação" icon={FileText} tone="green"
          value={summary && summary.quotes_count > 0 ? `${num((summary.quotes_approved / summary.quotes_count) * 100, 0)}%` : "—"} hint="Orçamentos aprovados" />
      </div>

      {withServices && (
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <section className="card xl:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 font-bold text-navy-900"><CalendarDays className="size-[18px] text-brand-500" />Agenda de hoje</h2>
              <Link href="/agenda" className="text-sm font-semibold text-brand-600 hover:underline">Ver agenda</Link>
            </div>
            {loading ? <div className="space-y-2 p-5">{[0, 1].map((i) => <div key={i} className="skeleton h-10" />)}</div>
              : today.length === 0 ? <p className="px-5 py-6 text-sm text-slate-500">Nenhum serviço marcado para hoje.</p>
              : (
                <ul className="divide-y divide-slate-100">
                  {today.slice(0, 5).map((s) => (
                    <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="w-24 shrink-0 text-sm font-semibold tabular-nums text-navy-900">
                        {s.start_time ? `${shortTime(s.start_time)}–${addMinutes(s.start_time, s.duration_minutes)}` : "Sem horário"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-navy-900">{s.client_name}</p>
                        <p className="truncate text-xs text-slate-500">{s.service_type}</p>
                      </div>
                      {s.status === "in_progress" && <span className="text-xs font-semibold text-sky-600">Em andamento</span>}
                      {s.status === "completed" && <span className="text-xs font-semibold text-emerald-600">Concluído</span>}
                    </li>
                  ))}
                  {today.length > 5 && <li className="px-5 py-2 text-xs text-slate-500">+{today.length - 5} serviço(s) hoje</li>}
                </ul>
              )}
          </section>
          <Link href="/servicos?receber=1" className="block rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md" title="Ver serviços com saldo a receber">
            <StatCard loading={loading} label="A receber" icon={HandCoins} tone="brand"
              value={money(receivable.reduce((n, x) => n + x.balance, 0))}
              hint={receivable.length ? `${receivable.length} serviço(s) com saldo em aberto · ver lista` : "Nenhum saldo em aberto"} />
          </Link>
        </div>
      )}

      {!loading && !hasData ? (
        <div className="card mt-6">
          <EmptyState icon={Receipt} title="Seus gráficos aparecem aqui"
            description="Registre seus serviços e lançamentos financeiros: os indicadores e gráficos são calculados automaticamente."
            action={<div className="flex flex-wrap justify-center gap-2">
              <Link href="/financeiro"><Button><Plus className="size-4" />Novo lançamento</Button></Link>
              <Link href="/orcamentos"><Button variant="secondary">Fazer orçamento</Button></Link>
            </div>} />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          <section className="card p-5 xl:col-span-2">
            <h2 className="font-bold text-navy-900">Faturamento mensal</h2>
            <p className="text-xs text-slate-500">Entradas e saídas dos últimos 12 meses</p>
            <div className="mt-4">{loading ? <div className="skeleton h-[280px]" /> : <RevenueChart data={series} />}</div>
          </section>
          <section className="card p-5">
            <h2 className="font-bold text-navy-900">Comparativo entre meses</h2>
            <p className="text-xs text-slate-500">Mês atual vs. mês anterior</p>
            {loading ? <div className="skeleton mt-4 h-48" /> : (
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                <Compare label="Entradas" a={cur?.income} b={prev?.income} fmt={money} />
                <Compare label="Saídas" a={cur?.expense} b={prev?.expense} fmt={money} invert />
                <Compare label="Resultado" a={(cur?.income ?? 0) - (cur?.expense ?? 0)} b={(prev?.income ?? 0) - (prev?.expense ?? 0)} fmt={money} />
                <Compare label="Serviços" a={cur?.services} b={prev?.services} fmt={(v) => num(v)} />
                <Compare label="Ticket médio"
                  a={cur && cur.services ? cur.service_revenue / cur.services : 0}
                  b={prev && prev.services ? prev.service_revenue / prev.services : 0} fmt={money} />
              </dl>
            )}
          </section>
          <section className="card p-5 xl:col-span-2">
            <h2 className="font-bold text-navy-900">Evolução financeira</h2>
            <p className="text-xs text-slate-500">Saldo acumulado mês a mês</p>
            <div className="mt-4">{loading ? <div className="skeleton h-[240px]" /> : <BalanceChart data={series} />}</div>
          </section>
          <section className="card p-5">
            <h2 className="font-bold text-navy-900">Quantidade de serviços</h2>
            <p className="text-xs text-slate-500">Serviços concluídos por mês</p>
            <div className="mt-4">{loading ? <div className="skeleton h-[240px]" /> : <ServicesChart data={series} />}</div>
          </section>
        </div>
      )}

      <section className="card mt-6">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-navy-900">Últimas movimentações</h2>
          <Link href="/financeiro" className="text-sm font-semibold text-brand-600 hover:underline">Ver todas</Link>
        </div>
        {loading ? <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-10" />)}</div>
          : latest.length === 0 ? <EmptyState icon={Receipt} title="Nenhuma movimentação ainda" />
          : (
            <ul className="divide-y divide-slate-100">
              {latest.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.kind === "income" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                    {e.kind === "income" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy-900">{e.description}</p>
                    <p className="text-xs text-slate-500">{dateBR(e.entry_date)}</p>
                  </div>
                  <p className={cn("text-sm font-semibold tabular-nums", e.kind === "income" ? "text-emerald-700" : "text-rose-700")}>
                    {e.kind === "income" ? "+" : "−"} {money(e.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
      </section>
    </>
  );
}

function Trend({ v, label }: { v: number; label: string }) {
  const up = v >= 0;
  return <span className={cn("font-semibold", up ? "text-emerald-600" : "text-rose-600")}>{up ? "▲" : "▼"} {num(Math.abs(v), 1)}% <span className="font-normal text-slate-500">{label}</span></span>;
}

function Compare({ label, a = 0, b = 0, fmt, invert }: { label: string; a?: number; b?: number; fmt: (v: number) => string; invert?: boolean }) {
  const diff = Number(a) - Number(b);
  const good = invert ? diff <= 0 : diff >= 0;
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right">
        <p className="font-semibold text-navy-900">{fmt(Number(a))}</p>
        <p className={cn("text-xs", diff === 0 ? "text-slate-400" : good ? "text-emerald-600" : "text-rose-600")}>
          {diff === 0 ? "igual ao anterior" : `${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))} vs. ${fmt(Number(b))}`}
        </p>
      </dd>
    </div>
  );
}
