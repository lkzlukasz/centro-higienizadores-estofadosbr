"use client";
import { CalendarClock, CheckCircle2, MapPin, MessageCircle, Phone, Play, XCircle } from "lucide-react";
import { AGENDA_STATUS, type AgendaService } from "./types";
import { durationLabel } from "./schedule-dialog";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { addMinutes, shortTime, whatsappConfirmUrl } from "@/lib/agenda";
import { dateBR, money, PAYMENT_METHODS } from "@/lib/format";

/** Detalhes do serviço na agenda, com as ações do dia a dia. */
export function ServiceDetail({ service, incomePosted, busy, onClose, onStart, onComplete, onReschedule, onCancel }: {
  service: AgendaService | null; incomePosted: boolean; busy: boolean; onClose: () => void;
  onStart: (s: AgendaService) => void; onComplete: (s: AgendaService) => void;
  onReschedule: (s: AgendaService) => void; onCancel: (s: AgendaService) => void;
}) {
  const s = service;
  const wa = s ? whatsappConfirmUrl(s.client_phone, { client: s.client_name, date: s.service_date, time: s.start_time }) : null;
  const open = s && (s.status === "scheduled" || s.status === "in_progress");
  const balance = s ? Math.max(s.amount - s.deposit_amount, 0) : 0;
  return (
    <Modal open={!!s} onClose={onClose} title={s?.client_name ?? ""} size="sm"
      footer={s && <>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer"><Button variant="secondary"><MessageCircle className="size-4 text-emerald-600" />WhatsApp</Button></a>}
        {open && <Button variant="secondary" onClick={() => onReschedule(s)}><CalendarClock className="size-4" />Remarcar</Button>}
        {open && <Button variant="ghost" onClick={() => onCancel(s)} disabled={busy}><XCircle className="size-4 text-rose-600" />Cancelar</Button>}
        {s.status === "scheduled" && <Button variant="navy" onClick={() => onStart(s)} loading={busy}><Play className="size-4" />Iniciar</Button>}
        {open && <Button onClick={() => onComplete(s)} loading={busy}><CheckCircle2 className="size-4" />Concluir</Button>}
      </>}>
      {s && <div className="space-y-4 text-sm">
        <div className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${AGENDA_STATUS[s.status].dot}`} />
          <span className="font-semibold text-navy-900">{AGENDA_STATUS[s.status].label}</span>
        </div>
        <div className="space-y-1.5 text-slate-600">
          <p className="font-medium text-navy-900">{s.service_type}</p>
          <p className="flex items-center gap-2"><CalendarClock className="size-4 text-slate-400" />{dateBR(s.service_date)}
            {s.start_time ? ` · ${shortTime(s.start_time)}–${addMinutes(s.start_time, s.duration_minutes)} (${durationLabel(s.duration_minutes)})` : " · Sem horário"}</p>
          {s.client_phone && <p className="flex items-center gap-2"><Phone className="size-4 text-slate-400" />{s.client_phone}</p>}
          {s.client_address && <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" />
            <a className="hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.client_address)}`}>{s.client_address}</a></p>}
          {s.notes && <p className="whitespace-pre-line text-xs text-slate-500">{s.notes}</p>}
        </div>
        <dl className="space-y-1 rounded-xl bg-slate-50 p-3 tabular-nums">
          <div className="flex justify-between"><dt>Valor</dt><dd className="font-semibold text-navy-900">{money(s.amount)}</dd></div>
          {s.deposit_amount > 0 && <div className="flex justify-between"><dt>Sinal recebido</dt><dd>{money(s.deposit_amount)}</dd></div>}
          <div className="flex justify-between border-t border-slate-200 pt-1"><dt>Saldo</dt>
            <dd className="font-semibold">{incomePosted || balance === 0 ? "Quitado" : money(balance)}</dd></div>
          {s.payment_method && <div className="flex justify-between text-xs text-slate-500"><dt>Pagamento</dt><dd>{PAYMENT_METHODS[s.payment_method]}</dd></div>}
        </dl>
        {!s.client_phone && <p className="text-xs text-slate-500">Cadastre o telefone do cliente para enviar a confirmação pelo WhatsApp.</p>}
      </div>}
    </Modal>
  );
}
