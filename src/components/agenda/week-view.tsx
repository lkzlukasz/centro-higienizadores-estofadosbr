"use client";
import { cn } from "@/lib/cn";
import { addMinutes, gridRange, shortTime, toMinutes } from "@/lib/agenda";
import { AGENDA_STATUS, dayLabel, type AgendaService } from "./types";

const HOUR_PX = 52;

/** Distribui serviços que se sobrepõem em colunas lado a lado. */
function lanes(items: AgendaService[]) {
  const ends: number[] = [];
  const placed = items.map((s) => {
    const a = toMinutes(s.start_time!), b = a + s.duration_minutes;
    let lane = ends.findIndex((e) => e <= a);
    if (lane === -1) { lane = ends.length; ends.push(b); } else ends[lane] = b;
    return { s, lane };
  });
  return { placed, count: Math.max(ends.length, 1) };
}

export function WeekView({ days, focusDay, today, groups, onSelect, onDayClick }: {
  days: string[]; focusDay: string; today: string;
  groups: Record<string, { timed: AgendaService[]; untimed: AgendaService[] }>;
  onSelect: (s: AgendaService) => void; onDayClick: (iso: string) => void;
}) {
  const { startH: START_H, endH: END_H } = gridRange(days.flatMap((d) => groups[d]?.timed ?? []));
  const TOTAL_PX = (END_H - START_H) * HOUR_PX;
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const hasUntimed = days.some((d) => groups[d]?.untimed.length);
  const col = (d: string) => cn("min-w-0 flex-1 border-l border-slate-100", d !== focusDay && "hidden md:block");
  return (
    <div className="card overflow-hidden">
      <div className="flex border-b border-slate-100 bg-slate-50/70">
        <div className="w-12 shrink-0" />
        {days.map((d) => {
          const { weekday, day } = dayLabel(d);
          return (
            <button key={d} onClick={() => onDayClick(d)} className={cn(col(d), "py-2 text-center")}>
              <span className="block text-[11px] font-semibold uppercase text-slate-500">{weekday}</span>
              <span className={cn("mx-auto mt-0.5 grid size-7 place-items-center rounded-full text-sm font-bold",
                d === today ? "bg-brand-500 text-white" : "text-navy-900")}>{day}</span>
            </button>
          );
        })}
      </div>
      {hasUntimed && (
        <div className="flex border-b border-slate-100">
          <div className="w-12 shrink-0 px-1 py-2 text-[10px] font-semibold leading-tight text-slate-400">Sem horário</div>
          {days.map((d) => (
            <div key={d} className={cn(col(d), "space-y-1 p-1")}>
              {groups[d]?.untimed.map((s) => (
                <button key={s.id} onClick={() => onSelect(s)}
                  className={cn("block w-full truncate rounded-md border-l-4 px-1.5 py-1 text-left text-xs font-medium", AGENDA_STATUS[s.status].block)}>
                  {s.client_name}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="flex">
        <div className="relative w-12 shrink-0" style={{ height: TOTAL_PX }}>
          {hours.map((h, i) => (
            <span key={h} className="absolute right-1.5 -translate-y-1/2 text-[10px] text-slate-400" style={{ top: i * HOUR_PX }}>
              {i === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
            </span>
          ))}
        </div>
        {days.map((d) => {
          const { placed, count } = lanes(groups[d]?.timed ?? []);
          return (
            <div key={d} className={cn(col(d), "relative", d === today && "bg-brand-50/40")} style={{ height: TOTAL_PX }}>
              {hours.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-slate-100" style={{ top: i * HOUR_PX }} />)}
              {placed.map(({ s, lane }) => {
                const startMin = toMinutes(s.start_time!) - START_H * 60;
                const height = Math.max((s.duration_minutes / 60) * HOUR_PX, 26);
                const top = Math.min(Math.max((startMin / 60) * HOUR_PX, 0), TOTAL_PX - height);
                return (
                  <button key={s.id} onClick={() => onSelect(s)} title={`${s.client_name} · ${s.service_type}`}
                    className={cn("absolute overflow-hidden rounded-md border-l-4 px-1.5 py-1 text-left text-xs shadow-sm transition hover:z-10 hover:shadow-md",
                      AGENDA_STATUS[s.status].block)}
                    style={{ top, height, left: `calc(${(lane / count) * 100}% + 2px)`, width: `calc(${100 / count}% - 4px)` }}>
                    <span className="block font-semibold tabular-nums">{shortTime(s.start_time!)}–{addMinutes(s.start_time!, s.duration_minutes)}</span>
                    <span className="block truncate font-medium">{s.client_name}</span>
                    {height > 60 && <span className="block truncate text-[11px] opacity-75">{s.service_type}</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
