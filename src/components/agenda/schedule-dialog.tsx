"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck } from "lucide-react";
import { ConflictWarning, type Conflict } from "./conflict-warning";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { addMinutes, depositFromPercent, suggestDuration } from "@/lib/agenda";
import { friendlyError } from "@/lib/errors";
import { money, PAYMENT_METHODS, toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

export type ScheduleQuote = { id: string; client_name: string; total: number };

export const DURATION_OPTIONS = Array.from({ length: 24 }, (_, i) => (i + 1) * 30);
export const durationLabel = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`;
};

export function PaymentSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      {Object.entries(PAYMENT_METHODS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

/** Agenda o serviço de um orçamento aprovado: data, horário, duração e sinal opcional. */
export function ScheduleDialog({ open, onClose, quote, units }: {
  open: boolean; onClose: () => void; quote: ScheduleQuote; units: number;
}) {
  const router = useRouter();
  const [date, setDate] = useState(toISODate(new Date()));
  const [start, setStart] = useState("08:00");
  const [duration, setDuration] = useState(suggestDuration(units));
  const [depositMode, setDepositMode] = useState<"value" | "percent">("value");
  const [depositInput, setDepositInput] = useState<number | "">("");
  const [depositMethod, setDepositMethod] = useState("pix");
  const [done, setDone] = useState(false);
  const [payment, setPayment] = useState("pix");
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setDuration(suggestDuration(units)); setConflicts(null); } }, [open, units]);
  useEffect(() => { setConflicts(null); }, [date, start, duration]);

  const total = Number(quote.total);
  const deposit = depositInput === "" ? 0
    : depositMode === "percent" ? depositFromPercent(total, Number(depositInput)) : Number(depositInput);

  async function completeNow() {
    const supabase = createClient();
    const { data: serviceId, error } = await supabase.rpc("convert_quote_to_service", { p_quote: quote.id, p_date: date });
    if (error) return toast.error(friendlyError(error));
    const up = await supabase.from("services").update({ status: "completed", payment_method: payment }).eq("id", serviceId);
    if (up.error) return toast.error(friendlyError(up.error));
    const inc = await supabase.rpc("register_service_income", { p_service: serviceId });
    if (inc.error) return toast.error(friendlyError(inc.error));
    toast.success(inc.data === null ? "Serviço registrado. Nada a lançar: o valor já foi recebido." : "Serviço registrado e receita lançada no financeiro.");
    router.push("/servicos");
  }

  async function schedule() {
    if (!date || !start) return toast.error("Informe a data e o horário.");
    if (deposit < 0 || Number.isNaN(deposit)) return toast.error("Valor de sinal inválido.");
    if (deposit > total) return toast.error("O sinal não pode ser maior que o valor do serviço.");
    const supabase = createClient();
    if (conflicts === null) {
      const { data, error } = await supabase.rpc("service_conflicts", { p_date: date, p_start: start, p_duration: duration });
      if (error) return toast.error(friendlyError(error));
      if (data?.length) { setConflicts(data as Conflict[]); return; }
    }
    const { error } = await supabase.rpc("schedule_quote", {
      p_quote: quote.id, p_date: date, p_start: start, p_duration: duration,
      p_deposit: deposit, p_deposit_method: deposit > 0 ? depositMethod : null,
    });
    if (error) return toast.error(friendlyError(error));
    const [, m, d] = date.split("-");
    toast.success(`Serviço agendado para ${d}/${m} às ${start}.` + (deposit > 0 ? ` Sinal de ${money(deposit)} lançado no financeiro.` : ""));
    router.push(`/agenda?data=${date}`);
  }

  async function confirm() {
    setBusy(true);
    try { await (done ? completeNow() : schedule()); } finally { setBusy(false); }
  }

  const label = done ? "Registrar serviço" : conflicts?.length ? "Marcar mesmo assim" : "Agendar";
  return (
    <Modal open={open} onClose={onClose} title={done ? "Registrar serviço realizado" : "Agendar serviço"} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={confirm} loading={busy}><CalendarCheck className="size-4" />{label}</Button></>}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">Serviço para <b>{quote.client_name}</b> no valor de <b>{money(total)}</b>.</p>
        <div><label className="label">Data</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        {!done && <>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Início</label><input type="time" step={900} className="input" value={start} onChange={(e) => setStart(e.target.value)} /></div>
            <div><label className="label">Duração</label>
              <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {DURATION_OPTIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
              </select></div>
          </div>
          <p className="-mt-2 text-xs text-slate-500">Término previsto às {addMinutes(start || "00:00", duration)}. Duração sugerida pelo tamanho do orçamento.</p>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-navy-900">Sinal (opcional)</span>
              <div className="flex overflow-hidden rounded-lg border border-slate-200 text-xs">
                {(["value", "percent"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setDepositMode(m)}
                    className={m === depositMode ? "bg-navy-900 px-2.5 py-1 font-semibold text-white" : "px-2.5 py-1 text-slate-600 hover:bg-slate-50"}>
                    {m === "value" ? "R$" : "%"}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={0} step={depositMode === "percent" ? 1 : 0.01} className="input" placeholder={depositMode === "percent" ? "Ex.: 30" : "0,00"}
                value={depositInput} onChange={(e) => setDepositInput(e.target.value === "" ? "" : Number(e.target.value))} aria-label="Valor do sinal" />
              <PaymentSelect value={depositMethod} onChange={setDepositMethod} />
            </div>
            {deposit > 0 && <p className="mt-2 text-xs text-slate-500">Sinal de <b>{money(deposit)}</b> entra hoje no financeiro. Saldo na conclusão: <b>{money(Math.max(total - deposit, 0))}</b>.</p>}
          </div>
          {conflicts && <ConflictWarning conflicts={conflicts} />}
        </>}
        <label className="flex items-start gap-2.5"><input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={done} onChange={(e) => setDone(e.target.checked)} />
          <span>O serviço já foi realizado: marcar como concluído e lançar a receita no financeiro.</span></label>
        {done && <div><label className="label">Forma de pagamento</label><PaymentSelect value={payment} onChange={setPayment} /></div>}
      </div>
    </Modal>
  );
}
