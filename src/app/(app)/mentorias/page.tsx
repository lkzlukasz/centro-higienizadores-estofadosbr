"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck, Clock, ExternalLink, FileText, GraduationCap, Lock, Send, Video } from "lucide-react";
import { FeatureGate } from "@/components/feature-gate";
import { signedUrl } from "@/components/courses/use-course";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateTimeBR, money } from "@/lib/format";
import { MREQ_STATUS, type Mentorship } from "@/components/mentorships/types";

interface Request { id: string; mentorship_id: string; preferred_times: string | null; message: string | null; status: string; scheduled_at: string | null; meeting_url: string | null; staff_notes: string | null; created_at: string; mentorships: { title: string } | null }
interface Material { id: string; mentorship_id: string; title: string; storage_path: string | null; external_url: string | null }


export default function MentorshipsPage() {
  return <FeatureGate feature="module.mentorships"><Mentorships /></FeatureGate>;
}

function Mentorships() {
  const { has } = useSession();
  const [items, setItems] = useState<Mentorship[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState<Mentorship | null>(null);
  const [canceling, setCanceling] = useState<Request | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [m, r, mat] = await Promise.all([
      supabase.from("mentorships").select("*").eq("is_active", true).order("sort_order"),
      supabase.from("mentorship_requests").select("*, mentorships(title)").order("created_at", { ascending: false }),
      supabase.from("mentorship_materials").select("*").order("sort_order"),
    ]);
    setItems((m.data as Mentorship[]) ?? []); setRequests((r.data as Request[]) ?? []); setMaterials((mat.data as Material[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function cancel() {
    if (!canceling) return;
    const { error } = await createClient().from("mentorship_requests").update({ status: "canceled" }).eq("id", canceling.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Solicitação cancelada."); setCanceling(null); load();
  }
  async function openMaterial(m: Material) {
    const url = m.external_url ?? (m.storage_path ? await signedUrl(m.storage_path) : null);
    if (!url) return toast.error("Material indisponível.");
    window.open(url, "_blank", "noopener");
  }

  const canRequest = has("feature.mentorship_request");
  return (
    <>
      <PageHeader title="Mentorias" description="Acompanhamento direto com especialistas para acelerar o seu negócio." />
      {loading ? <div className="grid gap-5 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="skeleton h-72" />)}</div>
        : items.length === 0 ? <div className="card"><EmptyState icon={GraduationCap} title="Nenhuma mentoria disponível no momento" description="Novas mentorias serão publicadas aqui em breve." /></div>
        : (
          <div className="grid gap-5 lg:grid-cols-2">
            {items.map((m) => (
              <article key={m.id} className="card flex flex-col overflow-hidden">
                {m.cover_url && <img src={m.cover_url} alt="" className="aspect-[2.4/1] w-full object-cover" />}
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-lg font-bold text-navy-900">{m.title}</h2>
                  {m.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{m.description}</p>}
                  {m.mentor_name && (
                    <div className="mt-5 flex items-start gap-3 rounded-xl bg-navy-50 p-4">
                      {m.mentor_photo_url ? <img src={m.mentor_photo_url} alt={m.mentor_name} className="size-12 rounded-full object-cover" /> : <span className="grid size-12 place-items-center rounded-full bg-navy-800 font-bold text-white">{m.mentor_name[0]}</span>}
                      <div><p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Mentor</p><p className="font-semibold text-navy-900">{m.mentor_name}</p>
                        {m.mentor_bio && <p className="mt-1 text-sm text-slate-600">{m.mentor_bio}</p>}</div>
                    </div>
                  )}
                  <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    {m.format && <div className="flex items-center gap-2 text-slate-600"><Video className="size-4 text-navy-500" />{m.format}</div>}
                    {m.duration_text && <div className="flex items-center gap-2 text-slate-600"><Clock className="size-4 text-navy-500" />{m.duration_text}</div>}
                  </dl>
                  {m.conditions_text && <p className="mt-3 whitespace-pre-line text-sm text-slate-600"><b className="text-navy-900">Condições: </b>{m.conditions_text}</p>}
                  <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                    {m.price != null ? <p className="text-xl font-extrabold text-navy-900">{money(m.price)}</p> : <span />}
                    {canRequest ? <Button onClick={() => setRequesting(m)}><Send className="size-4" />Solicitar mentoria</Button>
                      : <Link href="/planos"><Button variant="secondary"><Lock className="size-3.5" />Disponível no plano pago</Button></Link>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

      <section className="card mt-8">
        <h2 className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-bold text-navy-900"><CalendarCheck className="size-4" />Minhas mentorias</h2>
        {requests.length === 0 ? <p className="px-5 py-6 text-sm text-slate-500">Você ainda não solicitou mentorias.</p> : (
          <ul className="divide-y divide-slate-100">
            {requests.map((r) => {
              const mats = materials.filter((x) => x.mentorship_id === r.mentorship_id);
              return (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-navy-900">{r.mentorships?.title ?? "Mentoria"}</p><Badge tone={MREQ_STATUS[r.status].tone}>{MREQ_STATUS[r.status].label}</Badge></div>
                  <p className="mt-1 text-xs text-slate-500">Solicitada em {dateTimeBR(r.created_at)}{r.scheduled_at && <> · <b className="text-navy-800">Agendada para {dateTimeBR(r.scheduled_at)}</b></>}</p>
                  {r.staff_notes && <p className="mt-2 rounded-lg bg-navy-50 px-3 py-2 text-sm text-navy-800">{r.staff_notes}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.meeting_url && r.status === "scheduled" && <a href={r.meeting_url} target="_blank" rel="noopener noreferrer"><Button size="sm"><ExternalLink className="size-4" />Entrar na reunião</Button></a>}
                    {(r.status === "scheduled" || r.status === "completed") && mats.map((m) => <Button key={m.id} size="sm" variant="secondary" onClick={() => openMaterial(m)}><FileText className="size-4" />{m.title}</Button>)}
                    {(r.status === "pending" || r.status === "scheduled") && <Button size="sm" variant="ghost" onClick={() => setCanceling(r)}>Cancelar</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <RequestModal mentorship={requesting} onClose={() => setRequesting(null)} onDone={load} />
      <ConfirmDialog open={!!canceling} onClose={() => setCanceling(null)} onConfirm={cancel} danger confirmLabel="Cancelar solicitação" title="Cancelar mentoria" message="Deseja cancelar esta solicitação de mentoria?" />
    </>
  );
}

function RequestModal({ mentorship, onClose, onDone }: { mentorship: Mentorship | null; onClose: () => void; onDone: () => void }) {
  const { profile } = useSession();
  const [times, setTimes] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  async function send() {
    if (times.trim().length < 5) return toast.error("Informe os dias e horários de sua preferência.");
    setSaving(true);
    const { error } = await createClient().from("mentorship_requests").insert({ mentorship_id: mentorship!.id, user_id: profile.id, preferred_times: times.trim(), message: message.trim() || null });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Solicitação enviada! A equipe vai confirmar o agendamento."); setTimes(""); setMessage(""); onClose(); onDone();
  }
  return (
    <Modal open={!!mentorship} onClose={onClose} title={`Solicitar: ${mentorship?.title ?? ""}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={send} loading={saving}><Send className="size-4" />Enviar solicitação</Button></>}>
      <div className="space-y-4">
        <div><label className="label">Dias e horários de preferência *</label><textarea rows={3} className="input" placeholder="Ex.: terças e quintas à noite, depois das 19h" value={times} onChange={(e) => setTimes(e.target.value)} /></div>
        <div><label className="label">O que você quer trabalhar na mentoria?</label><textarea rows={4} className="input" placeholder="Conte seu momento atual e seus objetivos." value={message} onChange={(e) => setMessage(e.target.value)} /></div>
      </div>
    </Modal>
  );
}
