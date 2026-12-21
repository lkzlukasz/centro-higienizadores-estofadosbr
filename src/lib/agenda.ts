// Funções de calendário da agenda (puras, sem fuso: tudo no horário local do profissional).
import { fromISODate, toISODate } from "./format";

/** Duração sugerida: 60 min por unidade do orçamento, entre 60 e 480. */
export function suggestDuration(units: number): number {
  return Math.min(480, Math.max(60, Math.round(units) * 60));
}

/** "HH:MM" ou "HH:MM:SS" (como vem do banco) em minutos desde 00:00. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fromMinutes(total: number): string {
  const t = Math.min(Math.max(total, 0), 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Soma minutos a um horário; limita em "23:59" (não vira o dia). */
export function addMinutes(time: string, minutes: number): string {
  return fromMinutes(toMinutes(time) + minutes);
}

/** "HH:MM:SS" -> "HH:MM". */
export const shortTime = (time: string) => time.slice(0, 5);

export function overlaps(aStart: string, aMin: number, bStart: string, bMin: number): boolean {
  const a = toMinutes(aStart), b = toMinutes(bStart);
  return a < b + bMin && b < a + aMin;
}

export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Segunda-feira da semana da data. */
export function startOfWeek(iso: string): string {
  const day = fromISODate(iso).getDay(); // 0 = domingo
  return addDays(iso, -((day + 6) % 7));
}

/** As 7 datas da semana (segunda a domingo). */
export function weekDays(iso: string): string[] {
  const first = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** 42 datas (6 semanas) cobrindo o mês da data, começando na segunda. */
export function monthGrid(iso: string): string[] {
  const first = startOfWeek(iso.slice(0, 8) + "01");
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}


export function depositFromPercent(total: number, pct: number): number {
  return Math.round(total * pct) / 100;
}

export function groupByDay<T extends { service_date: string; start_time: string | null }>(
  items: T[],
): Record<string, { timed: T[]; untimed: T[] }> {
  const out: Record<string, { timed: T[]; untimed: T[] }> = {};
  for (const it of items) {
    const g = (out[it.service_date] ??= { timed: [], untimed: [] });
    (it.start_time ? g.timed : g.untimed).push(it);
  }
  for (const g of Object.values(out)) g.timed.sort((a, b) => toMinutes(a.start_time!) - toMinutes(b.start_time!));
  return out;
}

/** Link do WhatsApp com a mensagem de confirmação do horário; null sem telefone. */
export function whatsappConfirmUrl(
  phone: string | null,
  p: { client: string; date: string; time: string | null },
): string | null {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) digits = "55" + digits;
  const [y, m, d] = p.date.split("-");
  const text = `Olá, ${p.client}! Confirmando a higienização em ${d}/${m}/${y}${p.time ? ` às ${shortTime(p.time)}` : ""}. Qualquer imprevisto, me avise por aqui.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Faixa de horas da grade da semana: 07:00–20:00, ampliada para caber serviços mais cedo ou mais tarde. */
export function gridRange(items: { start_time: string | null; duration_minutes: number }[]): { startH: number; endH: number } {
  let startH = 7, endH = 20;
  for (const it of items) {
    if (!it.start_time) continue;
    const a = toMinutes(it.start_time);
    startH = Math.min(startH, Math.floor(a / 60));
    endH = Math.max(endH, Math.min(24, Math.ceil((a + it.duration_minutes) / 60)));
  }
  return { startH, endH };
}
