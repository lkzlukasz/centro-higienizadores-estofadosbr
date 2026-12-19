import { toISODate } from "./format";

export type PeriodKey = "today" | "7d" | "30d" | "month" | "prev_month" | "custom";
export const PERIOD_LABELS: Record<PeriodKey, string> = {
  today: "Hoje", "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", month: "Este mês",
  prev_month: "Mês anterior", custom: "Personalizado",
};

export function periodRange(key: PeriodKey, custom?: { start: string; end: string }) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minus = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
  switch (key) {
    case "today": return { start: toISODate(today), end: toISODate(today) };
    case "7d": return { start: toISODate(minus(6)), end: toISODate(today) };
    case "30d": return { start: toISODate(minus(29)), end: toISODate(today) };
    case "month": return { start: toISODate(new Date(today.getFullYear(), today.getMonth(), 1)), end: toISODate(today) };
    case "prev_month": return {
      start: toISODate(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
      end: toISODate(new Date(today.getFullYear(), today.getMonth(), 0)),
    };
    case "custom": return custom ?? { start: toISODate(minus(29)), end: toISODate(today) };
  }
}
