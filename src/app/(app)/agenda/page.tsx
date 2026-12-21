"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, ChevronLeft, ChevronRight, Wrench } from "lucide-react";
import { CancelDepositDialog, CompleteServiceDialog } from "@/components/agenda/deposit-dialogs";
import { MonthView } from "@/components/agenda/month-view";
import { RescheduleDialog } from "@/components/agenda/reschedule-dialog";
import { ServiceDetail } from "@/components/agenda/service-detail";
import { AGENDA_STATUS, type AgendaService } from "@/components/agenda/types";
import { WeekView } from "@/components/agenda/week-view";
import { FeatureGate } from "@/components/feature-gate";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { addDays, groupByDay, monthGrid, weekDays } from "@/lib/agenda";
import { cn } from "@/lib/cn";
import { friendlyError } from "@/lib/errors";
import { fromISODate, toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const COLUMNS = "id, client_name, client_phone, client_address, service_type, service_date, start_time, duration_minutes, amount, deposit_amount, status, payment_method, notes";

export default function AgendaPage() {
  return <FeatureGate feature="module.services"><Suspense fallback={<div className="skeleton h-96" />}><Agenda /></Suspense></FeatureGate>;
}

function title(view: string, date: string, days: string[]) {
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => fromISODate(iso).toLocaleDateString("pt-BR", o);
  if (view === "mes") return fmt(date, { month: "long", year: "numeric" });
  const first = days[0], last = days[6];
  return first.slice(0, 7) === last.slice(0, 7)
    ? `${Number(first.slice(8))} a ${fmt(last, { day: "numeric", month: "short", year: "numeric" })}`
    : `${fmt(first, { day: "numeric", month: "short" })} a ${fmt(last, { day: "numeric", month: "short", year: "numeric" })}`;
}

function Agenda() {
  const router = useRouter();
  const params = useSearchParams();
  const today = toISODate(new Date());
  const raw = params.get("data");
  const date = raw && ISO.test(raw) ? raw : today;
  const view = params.get("visao") === "mes" ? "mes" : "semana";
  const days = useMemo(() => (view === "mes" ? monthGrid(date) : weekDays(date)), [view, date]);
  const go = useCallback((d: string, v: string = view) => router.replace(`/agenda?data=${d}&visao=${v}`, { scroll: false }), [router, view]);

  const [rows, setRows] = useState<AgendaService[]>([]);
  const [incomeIds, setIncomeIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AgendaService | null>(null);
  const [completeFor, setCompleteFor] = useState<AgendaService | null>(null);
  const [cancelFor, setCancelFor] = useState<AgendaService | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<AgendaService | null>(null);
  const [rescheduleFor, setRescheduleFor] = useState<AgendaService | null>(null);
  const [busy, setBusy] = useState(false);

  const first = days[0], last = days[days.length - 1];
  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.from("services").select(COLUMNS)
      .gte("service_date", first).lte("service_date", last)
      .order("service_date").order("start_time", { nullsFirst: false });
    if (error) toast.error(friendlyError(error));
    const list = ((data ?? []) as AgendaService[]).map((r) => ({ ...r, amount: Number(r.amount), deposit_amount: Number(r.deposit_amount) }));
    setRows(list);
    if (list.length) {
      const f = await supabase.from("financial_entries").select("service_id").in("service_id", list.map((r) => r.id));
      setIncomeIds(new Set(((f.data ?? []) as { service_id: string }[]).map((x) => x.service_id)));
    } else setIncomeIds(new Set());
    setLoading(false);
  }, [first, last]);
  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => groupByDay(rows), [rows]);

  async function setStatus(s: AgendaService, status: string) {
    setBusy(true);
    const { error } = await createClient().from("services").update({ status }).eq("id", s.id);
    setBusy(false);
    if (error) { toast.error(friendlyError(error)); return false; }
    setSelected(null);
    await load();
    return true;
  }
  async function start(s: AgendaService) {
    if (await setStatus(s, "in_progress")) toast.success("Serviço em andamento.");
  }
  async function complete(s: AgendaService) {
    if (!(await setStatus(s, "completed"))) return;
    toast.success("Serviço concluído.");
    if (!incomeIds.has(s.id) && s.amount > 0) setCompleteFor({ ...s, status: "completed" });
  }
  async function cancel() {
    const s = confirmCancel;
    if (!s) return;
    setConfirmCancel(null);
    if (!(await setStatus(s, "canceled"))) return;
    toast.success("Serviço cancelado.");
    if (s.deposit_amount > 0) setCancelFor({ ...s, status: "canceled" });
  }

  const step = (dir: 1 | -1, mobile = false) => {
    if (view === "mes") {
      const d = fromISODate(date.slice(0, 8) + "01");
      d.setMonth(d.getMonth() + dir);
      return go(toISODate(d));
    }
    go(addDays(date, dir * (mobile ? 1 : 7)));
  };
  const visible = rows.filter((r) => r.status !== "canceled").length;

  return (
    <>
      <PageHeader title="Agenda" description="Seus serviços marcados por dia e horário. Toque em um serviço para ver os detalhes."
        actions={<Link href="/servicos"><Button variant="secondary"><Wrench className="size-4" />Serviços realizados</Button></Link>} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button size="sm" variant="secondary" className="md:hidden" onClick={() => step(-1, view === "semana")} aria-label="Anterior"><ChevronLeft className="size-4" /></Button>
          <Button size="sm" variant="secondary" className="hidden md:inline-flex" onClick={() => step(-1)} aria-label="Anterior"><ChevronLeft className="size-4" /></Button>
          <Button size="sm" variant="secondary" onClick={() => go(today)}>Hoje</Button>
          <Button size="sm" variant="secondary" className="md:hidden" onClick={() => step(1, view === "semana")} aria-label="Próximo"><ChevronRight className="size-4" /></Button>
          <Button size="sm" variant="secondary" className="hidden md:inline-flex" onClick={() => step(1)} aria-label="Próximo"><ChevronRight className="size-4" /></Button>
        </div>
        <h2 className="text-base font-bold capitalize text-navy-900">
          {view === "semana" && <span className="md:hidden">{fromISODate(date).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</span>}
          <span className={cn(view === "semana" && "hidden md:inline")}>{title(view, date, days)}</span>
        </h2>
        <div className="flex-1" />
        <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white text-sm">
          {([["semana", "Semana"], ["mes", "Mês"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => go(date, v)} className={cn("px-3 py-1.5 font-semibold", view === v ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-50")}>{l}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="skeleton h-[28rem]" />
        : view === "semana"
          ? <WeekView days={days} focusDay={date} today={today} groups={groups} onSelect={setSelected} onDayClick={(d) => go(d)} />
          : <MonthView days={days} month={date.slice(0, 7)} today={today} groups={groups} onSelect={setSelected} onDayClick={(d) => go(d, "semana")} />}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        {Object.entries(AGENDA_STATUS).map(([k, v]) => <span key={k} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", v.dot)} />{v.label}</span>)}
        <span className="flex-1" />
        {!loading && <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{visible === 0 ? "Nenhum serviço neste período." : `${visible} serviço(s) neste período`}</span>}
      </div>

      <ServiceDetail service={selected} incomePosted={!!selected && incomeIds.has(selected.id)} busy={busy} onClose={() => setSelected(null)}
        onStart={start} onComplete={complete}
        onReschedule={(s) => { setSelected(null); setRescheduleFor(s); }}
        onCancel={(s) => { setSelected(null); setConfirmCancel(s); }} />
      <RescheduleDialog service={rescheduleFor} onClose={() => setRescheduleFor(null)} onDone={(d) => { if (d >= first && d <= last) load(); else go(d); }} />
      <CompleteServiceDialog service={completeFor} onClose={() => setCompleteFor(null)} onDone={load} />
      <CancelDepositDialog service={cancelFor} onClose={() => setCancelFor(null)} onDone={load} />
      <ConfirmDialog open={!!confirmCancel} onClose={() => setConfirmCancel(null)} onConfirm={cancel} danger confirmLabel="Cancelar serviço"
        title="Cancelar serviço" message={<>Cancelar o serviço de <b>{confirmCancel?.client_name}</b>? Ele continua no histórico como cancelado.</>} />
    </>
  );
}
