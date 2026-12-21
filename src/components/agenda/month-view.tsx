"use client";
import { cn } from "@/lib/cn";
import { shortTime } from "@/lib/agenda";
import { AGENDA_STATUS, type AgendaService } from "./types";

const HEAD = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function MonthView({ days, month, today, groups, onSelect, onDayClick }: {
  days: string[]; month: string; today: string;
  groups: Record<string, { timed: AgendaService[]; untimed: AgendaService[] }>;
  onSelect: (s: AgendaService) => void; onDayClick: (iso: string) => void;
}) {
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
        {HEAD.map((h) => <div key={h} className="py-2 text-center text-[11px] font-semibold uppercase text-slate-500">{h}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          const g = groups[d];
          const items = g ? [...g.timed, ...g.untimed] : [];
          const extra = items.length - 3;
          return (
            <div key={d} className={cn("min-h-24 border-b border-l border-slate-100 p-1 sm:min-h-28", d.slice(0, 7) !== month && "bg-slate-50/60")}>
              <button onClick={() => onDayClick(d)} className={cn("mb-1 grid size-6 place-items-center rounded-full text-xs font-bold hover:bg-slate-100",
                d === today ? "bg-brand-500 text-white hover:bg-brand-600" : d.slice(0, 7) === month ? "text-navy-900" : "text-slate-400")}>
                {Number(d.slice(8))}
              </button>
              <div className="space-y-0.5">
                {items.slice(0, 3).map((s) => (
                  <button key={s.id} onClick={() => onSelect(s)}
                    className={cn("flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] hover:bg-slate-100",
                      s.status === "canceled" && "text-slate-400 line-through")}>
                    <span className={cn("size-1.5 shrink-0 rounded-full", AGENDA_STATUS[s.status].dot)} />
                    <span className="hidden font-semibold tabular-nums sm:inline">{s.start_time ? shortTime(s.start_time) : ""}</span>
                    <span className="truncate">{s.client_name}</span>
                  </button>
                ))}
                {extra > 0 && <button onClick={() => onDayClick(d)} className="px-1 text-[11px] font-semibold text-navy-600 hover:underline">+{extra}</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
