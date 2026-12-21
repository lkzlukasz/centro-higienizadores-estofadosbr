"use client";
import { useState } from "react";
import { toast } from "sonner";
import { ConflictWarning, type Conflict } from "./conflict-warning";
import { DURATION_OPTIONS, durationLabel } from "./schedule-dialog";
import type { AgendaService } from "./types";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { addMinutes, shortTime } from "@/lib/agenda";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

/** Remarcar: nova data, horário e duração, com aviso de choque (ignorando o próprio serviço). */
export function RescheduleDialog({ service, onClose, onDone }: {
  service: AgendaService | null; onClose: () => void; onDone: (date: string) => void;
}) {
  const [form, setForm] = useState({ date: "", start: "08:00", duration: 120 });
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  if ((service?.id ?? null) !== lastId) {
    setLastId(service?.id ?? null);
    if (service) setForm({ date: service.service_date, start: service.start_time ? shortTime(service.start_time) : "08:00", duration: service.duration_minutes });
    setConflicts(null);
  }
  const change = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setConflicts(null); };

  async function save() {
    if (!service) return;
    if (!form.date || !form.start) return toast.error("Informe a data e o horário.");
    setBusy(true);
    try {
      const supabase = createClient();
      if (conflicts === null) {
        const { data, error } = await supabase.rpc("service_conflicts",
          { p_date: form.date, p_start: form.start, p_duration: form.duration, p_ignore: service.id });
        if (error) return toast.error(friendlyError(error));
        if (data?.length) { setConflicts(data as Conflict[]); return; }
      }
      const { error } = await supabase.from("services")
        .update({ service_date: form.date, start_time: form.start, duration_minutes: form.duration }).eq("id", service.id);
      if (error) return toast.error(friendlyError(error));
      const [, m, d] = form.date.split("-");
      toast.success(`Serviço remarcado para ${d}/${m} às ${form.start}.`);
      onClose(); onDone(form.date);
    } finally { setBusy(false); }
  }

  return (
    <Modal open={!!service} onClose={onClose} title="Remarcar serviço" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={save} loading={busy}>{conflicts?.length ? "Marcar mesmo assim" : "Remarcar"}</Button></>}>
      {service && <div className="space-y-4 text-sm">
        <p className="text-slate-600">Serviço de <b>{service.client_name}</b>.</p>
        <div><label className="label">Data</label><input type="date" className="input" value={form.date} onChange={(e) => change({ date: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Início</label><input type="time" step={900} className="input" value={form.start} onChange={(e) => change({ start: e.target.value })} /></div>
          <div><label className="label">Duração</label>
            <select className="input" value={form.duration} onChange={(e) => change({ duration: Number(e.target.value) })}>
              {DURATION_OPTIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
            </select></div>
        </div>
        <p className="-mt-2 text-xs text-slate-500">Término previsto às {addMinutes(form.start || "00:00", form.duration)}.</p>
        {conflicts && <ConflictWarning conflicts={conflicts} />}
      </div>}
    </Modal>
  );
}
