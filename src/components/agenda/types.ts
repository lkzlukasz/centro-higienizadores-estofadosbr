export interface AgendaService {
  id: string; client_name: string; client_phone: string | null; client_address: string | null; service_type: string;
  service_date: string; start_time: string | null; duration_minutes: number; amount: number; deposit_amount: number;
  status: string; payment_method: string | null; notes: string | null;
}

export const AGENDA_STATUS: Record<string, { label: string; block: string; dot: string }> = {
  scheduled: { label: "Agendado", block: "border-brand-500 bg-brand-50 text-navy-900", dot: "bg-brand-500" },
  in_progress: { label: "Em andamento", block: "border-sky-500 bg-sky-50 text-navy-900", dot: "bg-sky-500" },
  completed: { label: "Concluído", block: "border-emerald-500 bg-emerald-50 text-navy-900", dot: "bg-emerald-500" },
  canceled: { label: "Cancelado", block: "border-slate-300 bg-slate-100 text-slate-400 line-through", dot: "bg-slate-300" },
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export function dayLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()], day: d };
}
