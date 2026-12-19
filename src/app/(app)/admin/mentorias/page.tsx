"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, FileText, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { FileUploadButton } from "@/components/admin/file-input";
import { MREQ_STATUS, type Mentorship } from "@/components/mentorships/types";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateTimeBR, money } from "@/lib/format";
import { safeName, uploadFile, uploadPublic } from "@/lib/upload";
import { cn } from "@/lib/cn";

interface Req { id: string; mentorship_id: string; user_id: string; preferred_times: string | null; message: string | null; status: string; scheduled_at: string | null; meeting_url: string | null; staff_notes: string | null; created_at: string; mentorships: { title: string } | null; profiles: { full_name: string | null; email: string | null; phone: string | null } | null }
interface Material { id: string; mentorship_id: string; title: string; storage_path: string | null; external_url: string | null }

export default function AdminMentorships() {
  const { isAdmin } = useSession();
  const [view, setView] = useState<"requests" | "catalog">("requests");
  const [items, setItems] = useState<Mentorship[]>([]);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [status, setStatus] = useState("pending");
  const [edit, setEdit] = useState<Partial<Mentorship> | null>(null);
  const [schedule, setSchedule] = useState<Req | null>(null);
  const [del, setDel] = useState<Mentorship | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [m, r, mat] = await Promise.all([
      supabase.from("mentorships").select("*").order("sort_order"),
      supabase.from("mentorship_requests").select("*, mentorships(title), profiles(full_name,email,phone)").order("created_at", { ascending: false }),
      supabase.from("mentorship_materials").select("*").order("sort_order"),
    ]);
    if (r.error) toast.error(friendlyError(r.error));
    setItems((m.data as Mentorship[]) ?? []); setReqs((r.data as Req[]) ?? []); setMaterials((mat.data as Material[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function saveMentorship() {
    if (!edit?.title?.trim()) return toast.error("Informe o título.");
    const payload = { title: edit.title.trim(), description: edit.description || null, mentor_name: edit.mentor_name || null, mentor_bio: edit.mentor_bio || null,
      mentor_photo_url: edit.mentor_photo_url || null, format: edit.format || null, duration_text: edit.duration_text || null, conditions_text: edit.conditions_text || null,
      price: edit.price ?? null, cover_url: edit.cover_url || null, is_active: edit.is_active ?? true, sort_order: edit.sort_order ?? items.length };
    const supabase = createClient();
    const { error } = edit.id ? await supabase.from("mentorships").update(payload).eq("id", edit.id) : await supabase.from("mentorships").insert(payload);
    if (error) return toast.error(friendlyError(error));
    toast.success("Mentoria salva."); setEdit(null); load();
  }
  async function removeMentorship() {
    const { error } = await createClient().from("mentorships").delete().eq("id", del!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Mentoria excluída."); setDel(null); load();
  }
  async function addMaterial(mid: string, file: File, p: (n: number) => void) {
    const path = await uploadFile("course-media", `mentorships/${mid}/${safeName(file.name)}`, file, p);
    const { error } = await createClient().from("mentorship_materials").insert({ mentorship_id: mid, title: file.name, storage_path: path });
    if (error) throw error; load();
  }
  async function removeMaterial(m: Material) {
    const { error } = await createClient().from("mentorship_materials").delete().eq("id", m.id);
    if (error) return toast.error(friendlyError(error));
    if (m.storage_path) await createClient().storage.from("course-media").remove([m.storage_path]);
    load();
  }

  const shown = reqs.filter((r) => !status || r.status === status);
  return (
    <>
      <PageHeader title="Mentorias" description="Cadastre mentorias e acompanhe as solicitações dos alunos."
        actions={isAdmin && <Button onClick={() => { setView("catalog"); setEdit({ is_active: true }); }}><Plus className="size-4" />Nova mentoria</Button>} />
      <div className="mb-4 inline-flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {([["requests", `Solicitações (${reqs.filter((r) => r.status === "pending").length} pendentes)`], ["catalog", "Mentorias cadastradas"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", view === k ? "bg-navy-800 text-white" : "text-slate-600")}>{l}</button>))}
      </div>

      {view === "requests" ? (
        <div className="card">
          <div className="flex gap-1 overflow-x-auto border-b border-slate-100 p-3">
            {[["", "Todas"], ...Object.entries(MREQ_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
              <button key={k} onClick={() => setStatus(k)} className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold", status === k ? "bg-navy-800 text-white" : "bg-slate-100 text-slate-600")}>{l}</button>))}
          </div>
          {shown.length === 0 ? <EmptyState icon={CalendarClock} title="Nenhuma solicitação" /> : (
            <ul className="divide-y divide-slate-100">
              {shown.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-navy-900">{r.profiles?.full_name || r.profiles?.email}</p><Badge tone={MREQ_STATUS[r.status].tone}>{MREQ_STATUS[r.status].label}</Badge></div>
                    <p className="text-xs text-slate-500">{r.mentorships?.title} · {dateTimeBR(r.created_at)} · {[r.profiles?.email, r.profiles?.phone].filter(Boolean).join(" · ")}</p>
                    {r.preferred_times && <p className="mt-2 text-sm"><b className="text-navy-900">Preferência:</b> {r.preferred_times}</p>}
                    {r.message && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{r.message}</p>}
                    {r.scheduled_at && <p className="mt-1 text-sm text-navy-800">Agendada: <b>{dateTimeBR(r.scheduled_at)}</b></p>}
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setSchedule(r)}><CalendarClock className="size-4" />Gerenciar</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {items.length === 0 && <div className="card"><EmptyState icon={GraduationCap} title="Nenhuma mentoria cadastrada" description="Cadastre a primeira mentoria com o mentor, formato e condições." /></div>}
          {items.map((m) => (
            <div key={m.id} className="card p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="font-bold text-navy-900">{m.title}</p>{!m.is_active && <Badge>Inativa</Badge>}</div>
                  <p className="text-sm text-slate-500">{[m.mentor_name, m.format, m.duration_text, m.price != null ? money(m.price) : null].filter(Boolean).join(" · ") || "Sem detalhes"}</p></div>
                {isAdmin && <><Button size="sm" variant="secondary" onClick={() => setEdit(m)}><Pencil className="size-4" />Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDel(m)}><Trash2 className="size-4 text-rose-600" /></Button></>}
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Materiais (visíveis após o agendamento)</p>
                <ul className="mb-2 space-y-1">{materials.filter((x) => x.mentorship_id === m.id).map((x) => (
                  <li key={x.id} className="flex items-center gap-2 text-sm"><FileText className="size-4 text-brand-600" /><span className="flex-1 truncate">{x.title}</span>
                    {isAdmin && <button onClick={() => removeMaterial(x)} className="rounded p-1 text-rose-600 hover:bg-rose-50"><Trash2 className="size-3.5" /></button>}</li>))}</ul>
                {isAdmin && <FileUploadButton accept="*/*" label="Adicionar material" onUpload={(f, p) => addMaterial(m.id, f, p)} />}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar mentoria" : "Nova mentoria"} size="lg"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button onClick={saveMentorship}>Salvar</Button></>}>
        {edit && <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Título *</label><input className="input" value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Descrição</label><textarea rows={4} className="input" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <div><label className="label">Nome do mentor</label><input className="input" value={edit.mentor_name ?? ""} onChange={(e) => setEdit({ ...edit, mentor_name: e.target.value })} /></div>
          <div><label className="label">Foto do mentor</label>{edit.mentor_photo_url && <img src={edit.mentor_photo_url} alt="" className="mb-2 size-14 rounded-full object-cover" />}
            <FileUploadButton accept="image/*" label="Enviar foto" maxMb={3} onUpload={async (f) => setEdit({ ...edit, mentor_photo_url: await uploadPublic("mentores", f) })} /></div>
          <div className="sm:col-span-2"><label className="label">Sobre o mentor</label><textarea rows={3} className="input" value={edit.mentor_bio ?? ""} onChange={(e) => setEdit({ ...edit, mentor_bio: e.target.value })} /></div>
          <div><label className="label">Formato</label><input className="input" placeholder="Ex.: Individual, online" value={edit.format ?? ""} onChange={(e) => setEdit({ ...edit, format: e.target.value })} /></div>
          <div><label className="label">Duração</label><input className="input" placeholder="Ex.: 4 encontros de 1 hora" value={edit.duration_text ?? ""} onChange={(e) => setEdit({ ...edit, duration_text: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Planos e condições</label><textarea rows={3} className="input" value={edit.conditions_text ?? ""} onChange={(e) => setEdit({ ...edit, conditions_text: e.target.value })} /></div>
          <div><label className="label">Preço (opcional, R$)</label><input type="number" min={0} step="0.01" className="input" value={edit.price ?? ""} onChange={(e) => setEdit({ ...edit, price: e.target.value === "" ? null : Number(e.target.value) })} /></div>
          <div><label className="label">Capa</label><FileUploadButton accept="image/*" label="Enviar capa" maxMb={5} onUpload={async (f) => setEdit({ ...edit, cover_url: await uploadPublic("mentorias", f) })} /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="size-4 accent-brand-500" checked={edit.is_active ?? true} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} />Visível para os alunos</label>
        </div>}
      </Modal>
      <ScheduleModal req={schedule} onClose={() => setSchedule(null)} onSaved={() => { setSchedule(null); load(); }} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={removeMentorship} danger confirmLabel="Excluir" title="Excluir mentoria" message={`Excluir "${del?.title}" e todas as solicitações dela?`} />
    </>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function ScheduleModal({ req, onClose, onSaved }: { req: Req | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ status: "pending", scheduled_at: "", meeting_url: "", staff_notes: "" });
  const [lastId, setLastId] = useState<string | null>(null);
  if ((req?.id ?? null) !== lastId) {
    setLastId(req?.id ?? null);
    if (req) setF({ status: req.status === "pending" ? "scheduled" : req.status, scheduled_at: toLocalInput(req.scheduled_at), meeting_url: req.meeting_url ?? "", staff_notes: req.staff_notes ?? "" });
  }
  async function save() {
    if (f.status === "scheduled" && !f.scheduled_at) return toast.error("Informe data e hora do agendamento.");
    if (f.meeting_url && !/^https?:\/\//.test(f.meeting_url)) return toast.error("Link da reunião inválido.");
    const { error } = await createClient().from("mentorship_requests").update({
      status: f.status, scheduled_at: f.scheduled_at ? new Date(f.scheduled_at).toISOString() : null, meeting_url: f.meeting_url || null, staff_notes: f.staff_notes || null,
    }).eq("id", req!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Solicitação atualizada."); onSaved();
  }
  return (
    <Modal open={!!req} onClose={onClose} title="Gerenciar solicitação"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save}>Salvar</Button></>}>
      <div className="space-y-4">
        <div><label className="label">Status</label><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{Object.entries(MREQ_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        <div><label className="label">Data e hora</label><input type="datetime-local" className="input" value={f.scheduled_at} onChange={(e) => setF({ ...f, scheduled_at: e.target.value })} /></div>
        <div><label className="label">Link da reunião</label><input className="input" placeholder="https://meet.google.com/..." value={f.meeting_url} onChange={(e) => setF({ ...f, meeting_url: e.target.value })} /></div>
        <div><label className="label">Mensagem para o aluno</label><textarea rows={3} className="input" value={f.staff_notes} onChange={(e) => setF({ ...f, staff_notes: e.target.value })} /></div>
      </div>
    </Modal>
  );
}
