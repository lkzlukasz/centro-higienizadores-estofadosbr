import { AlertTriangle } from "lucide-react";
import { addMinutes, shortTime } from "@/lib/agenda";

export type Conflict = { id: string; client_name: string; start_time: string; duration_minutes: number };

/** Aviso de choque de horário com os serviços já marcados no dia. */
export function ConflictWarning({ conflicts }: { conflicts: Conflict[] }) {
  if (!conflicts.length) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
      <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Este horário bate com {conflicts.length === 1 ? "outro serviço" : `${conflicts.length} serviços`}:</p>
      <ul className="mt-1.5 space-y-0.5 pl-6">
        {conflicts.map((c) => (
          <li key={c.id} className="list-disc">{c.client_name} · {shortTime(c.start_time)}–{addMinutes(c.start_time, c.duration_minutes)}</li>
        ))}
      </ul>
    </div>
  );
}
