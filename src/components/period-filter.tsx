"use client";
import { PERIOD_LABELS, type PeriodKey } from "@/lib/period";
import { cn } from "@/lib/cn";

export function PeriodFilter({ value, onChange, custom, onCustomChange, allowCustom = true }: {
  value: PeriodKey; onChange: (k: PeriodKey) => void;
  custom: { start: string; end: string }; onCustomChange: (c: { start: string; end: string }) => void;
  allowCustom?: boolean;
}) {
  const keys = (Object.keys(PERIOD_LABELS) as PeriodKey[]).filter((k) => allowCustom || k !== "custom");
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {keys.map((k) => (
          <button key={k} onClick={() => onChange(k)}
            className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              value === k ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-100")}>
            {PERIOD_LABELS[k]}
          </button>
        ))}
      </div>
      {value === "custom" && (
        <div className="flex items-center gap-2 text-sm">
          <input type="date" className="input !w-auto !py-1.5" value={custom.start} max={custom.end} onChange={(e) => onCustomChange({ ...custom, start: e.target.value })} />
          <span className="text-slate-400">até</span>
          <input type="date" className="input !w-auto !py-1.5" value={custom.end} min={custom.start} onChange={(e) => onCustomChange({ ...custom, end: e.target.value })} />
        </div>
      )}
    </div>
  );
}
