"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, FileText, Headphones, Pencil, Plus, Save, Trash2, Video } from "lucide-react";
import { FileUploadButton } from "@/components/admin/file-input";
import { LessonForm, type AdminLesson } from "@/components/admin/lesson-form";
import { AssetList } from "@/components/admin/asset-list";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { slugify } from "@/lib/slug";
import { uploadPublic } from "@/lib/upload";
import type { Plan } from "@/lib/types";

interface CourseRow { id: string; slug: string; title: string; subtitle: string | null; description: string | null; cover_url: string | null; level: string | null; status: string; is_free: boolean; sort_order: number }
interface ModuleRow { id: string; title: string; description: string | null; cover_url: string | null; sort_order: number }

export default function AdminCourseEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAdmin } = useSession();
  const [course, setCourse] = useState<CourseRow | null>(null);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planIds, setPlanIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [moduleEdit, setModuleEdit] = useState<Partial<ModuleRow> | null>(null);
  const [lessonEdit, setLessonEdit] = useState<Partial<AdminLesson> | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; run: () => Promise<void> } | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [c, m, l, p, pc] = await Promise.all([
      supabase.from("courses").select("*").eq("id", id).single(),
      supabase.from("course_modules").select("*").eq("course_id", id).order("sort_order"),
      supabase.from("lessons").select("*").eq("course_id", id).order("sort_order"),
      supabase.from("plans").select("*").order("sort_order"),
      supabase.from("plan_courses").select("plan_id").eq("course_id", id),
    ]);
    if (c.error) { toast.error("Curso não encontrado."); router.replace("/admin/cursos"); return; }
    setCourse(c.data as CourseRow); setModules((m.data as ModuleRow[]) ?? []); setLessons((l.data as AdminLesson[]) ?? []);
    setPlans((p.data as Plan[]) ?? []); setPlanIds(((pc.data ?? []) as { plan_id: string }[]).map((x) => x.plan_id));
  }, [id, router]);
  useEffect(() => { load(); }, [load]);

  if (!isAdmin) return <p className="text-sm text-slate-500">Somente administradores podem editar cursos.</p>;
  if (!course) return <div className="skeleton h-96" />;
  const setC = (patch: Partial<CourseRow>) => setCourse({ ...course, ...patch });

  async function saveCourse() {
    if (!course) return;
    if (course.title.trim().length < 3) return toast.error("Título muito curto.");
    const slug = slugify(course.slug || course.title);
    if (!slug) return toast.error("Endereço (slug) inválido.");
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("courses").update({ title: course.title.trim(), slug, subtitle: course.subtitle || null, description: course.description || null, cover_url: course.cover_url, level: course.level || null, status: course.status, is_free: course.is_free }).eq("id", course.id);
    if (!error) {
      await supabase.from("plan_courses").delete().eq("course_id", course.id);
      if (planIds.length) await supabase.from("plan_courses").insert(planIds.map((plan_id) => ({ plan_id, course_id: course.id })));
    }
    setSaving(false);
    if (error) return toast.error(friendlyError(error.code === "23505" ? { message: "Já existe um curso com este endereço (slug)." } : error));
    toast.success("Curso salvo."); load();
  }

  async function saveModule() {
    if (!moduleEdit?.title?.trim()) return toast.error("Informe o título do módulo.");
    const supabase = createClient();
    const payload = { title: moduleEdit.title.trim(), description: moduleEdit.description || null, cover_url: moduleEdit.cover_url || null };
    const { error } = moduleEdit.id ? await supabase.from("course_modules").update(payload).eq("id", moduleEdit.id)
      : await supabase.from("course_modules").insert({ ...payload, course_id: id, sort_order: (modules.at(-1)?.sort_order ?? -1) + 1 });
    if (error) return toast.error(friendlyError(error));
    toast.success("Módulo salvo."); setModuleEdit(null); load();
  }

  /** Troca a ordem com o vizinho (cima/baixo). */
  async function move<T extends { id: string; sort_order: number }>(table: "course_modules" | "lessons", list: T[], index: number, dir: -1 | 1) {
    const a = list[index], b = list[index + dir];
    if (!a || !b) return;
    const supabase = createClient();
    const [r1, r2] = await Promise.all([
      supabase.from(table).update({ sort_order: b.sort_order === a.sort_order ? a.sort_order + dir : b.sort_order }).eq("id", a.id),
      supabase.from(table).update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    if (r1.error || r2.error) return toast.error(friendlyError(r1.error || r2.error));
    load();
  }

  return (
    <>
      <Link href="/admin/cursos" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-800"><ArrowLeft className="size-4" />Cursos</Link>
      <PageHeader title={course.title} actions={<>
        {course.status === "published" && <Link href={`/cursos/${course.slug}`} target="_blank"><Button variant="secondary"><Eye className="size-4" />Ver como aluno</Button></Link>}
        <Button onClick={saveCourse} loading={saving}><Save className="size-4" />Salvar curso</Button></>} />

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card space-y-4 p-5 xl:col-span-1">
          <h2 className="font-bold text-navy-900">Dados do curso</h2>
          <div><label className="label">Título</label><input className="input" value={course.title} onChange={(e) => setC({ title: e.target.value })} /></div>
          <div><label className="label">Endereço (slug)</label><input className="input" value={course.slug} onChange={(e) => setC({ slug: e.target.value })} /></div>
          <div><label className="label">Subtítulo</label><input className="input" value={course.subtitle ?? ""} onChange={(e) => setC({ subtitle: e.target.value })} /></div>
          <div><label className="label">Descrição</label><textarea rows={5} className="input" value={course.description ?? ""} onChange={(e) => setC({ description: e.target.value })} /></div>
          <div><label className="label">Nível / selo</label><input className="input" value={course.level ?? ""} onChange={(e) => setC({ level: e.target.value })} /></div>
          <div><label className="label">Capa</label>
            {course.cover_url && <img src={course.cover_url} alt="" className="mb-2 aspect-video w-full rounded-xl object-cover" />}
            <FileUploadButton accept="image/*" label="Enviar capa" maxMb={5} onUpload={async (f) => setC({ cover_url: await uploadPublic("covers", f) })} /></div>
          <div><label className="label">Status</label>
            <select className="input" value={course.status} onChange={(e) => setC({ status: e.target.value })}><option value="draft">Rascunho</option><option value="published">Publicado</option><option value="archived">Arquivado</option></select></div>
          <div>
            <p className="label">Quem acessa o curso completo</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-500" checked={course.is_free} onChange={(e) => setC({ is_free: e.target.checked })} />Todos os planos (curso gratuito)</label>
            {!course.is_free && plans.map((p) => (
              <label key={p.id} className="mt-1.5 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-500" checked={planIds.includes(p.id)}
                onChange={(e) => setPlanIds(e.target.checked ? [...planIds, p.id] : planIds.filter((x) => x !== p.id))} />Plano {p.name}</label>
            ))}
            <p className="mt-2 text-xs text-slate-500">Aulas marcadas como “demonstração” ficam abertas para todos.</p>
          </div>
          <div className="border-t border-slate-100 pt-4"><h3 className="mb-2 text-sm font-bold text-navy-900">Materiais do curso</h3><AssetList courseId={course.id} lessonId={null} /></div>
        </section>

        <section className="space-y-4 xl:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-bold text-navy-900">Módulos e aulas</h2>
            <Button size="sm" onClick={() => setModuleEdit({ title: "" })}><Plus className="size-4" />Novo módulo</Button></div>
          {modules.map((m, mi) => {
            const ls = lessons.filter((l) => l.module_id === m.id).sort((a, b) => a.sort_order - b.sort_order);
            return (
              <div key={m.id} className="card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-slate-100 bg-navy-50/60 px-4 py-3">
                  <p className="min-w-0 flex-1 truncate font-semibold text-navy-900">{m.title}</p>
                  <button className="rounded p-1.5 hover:bg-white disabled:opacity-30" disabled={mi === 0} onClick={() => move("course_modules", modules, mi, -1)} title="Subir"><ArrowUp className="size-4" /></button>
                  <button className="rounded p-1.5 hover:bg-white disabled:opacity-30" disabled={mi === modules.length - 1} onClick={() => move("course_modules", modules, mi, 1)} title="Descer"><ArrowDown className="size-4" /></button>
                  <button className="rounded p-1.5 hover:bg-white" onClick={() => setModuleEdit(m)} title="Editar"><Pencil className="size-4" /></button>
                  <button className="rounded p-1.5 text-rose-600 hover:bg-white" title="Excluir" onClick={() => setConfirm({ title: "Excluir módulo", message: `Excluir "${m.title}" e todas as ${ls.length} aulas dele?`, run: async () => {
                    const { error } = await createClient().from("course_modules").delete().eq("id", m.id); if (error) throw error; } })}><Trash2 className="size-4" /></button>
                </div>
                <ul className="divide-y divide-slate-100">
                  {ls.map((l, li) => (
                    <li key={l.id} className="flex items-center gap-2 px-4 py-2.5">
                      <span className="w-6 text-xs text-slate-400">{li + 1}</span>
                      <p className={`min-w-0 flex-1 truncate text-sm ${l.status === "draft" ? "text-slate-400" : "text-navy-900"}`}>{l.title}</p>
                      {l.is_free_preview && <Badge tone="brand">Demonstração</Badge>}
                      {l.status === "draft" && <Badge>Rascunho</Badge>}
                      {l.video_url && <Video className="size-4 text-navy-500" />}
                      {l.audio_path && <Headphones className="size-4 text-navy-500" />}
                      {l.content_md && <FileText className="size-4 text-slate-300" />}
                      <button className="rounded p-1.5 hover:bg-slate-100 disabled:opacity-30" disabled={li === 0} onClick={() => move("lessons", ls, li, -1)}><ArrowUp className="size-3.5" /></button>
                      <button className="rounded p-1.5 hover:bg-slate-100 disabled:opacity-30" disabled={li === ls.length - 1} onClick={() => move("lessons", ls, li, 1)}><ArrowDown className="size-3.5" /></button>
                      <button className="rounded p-1.5 hover:bg-slate-100" onClick={() => setLessonEdit(l)} title="Editar"><Pencil className="size-3.5" /></button>
                      <button className="rounded p-1.5 text-rose-600 hover:bg-rose-50" title="Excluir" onClick={() => setConfirm({ title: "Excluir aula", message: `Excluir a aula "${l.title}"? O progresso dos alunos nesta aula também será apagado.`, run: async () => {
                        const { error } = await createClient().from("lessons").delete().eq("id", l.id); if (error) throw error; } })}><Trash2 className="size-3.5" /></button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-slate-100 p-2"><Button size="sm" variant="ghost" onClick={() => setLessonEdit({ module_id: m.id, course_id: id, sort_order: (ls.at(-1)?.sort_order ?? -1) + 1, status: "published", is_free_preview: false })}><Plus className="size-4" />Nova aula</Button></div>
              </div>
            );
          })}
        </section>
      </div>

      <Modal open={!!moduleEdit} onClose={() => setModuleEdit(null)} title={moduleEdit?.id ? "Editar módulo" : "Novo módulo"}
        footer={<><Button variant="secondary" onClick={() => setModuleEdit(null)}>Cancelar</Button><Button onClick={saveModule}>Salvar</Button></>}>
        {moduleEdit && <div className="space-y-4">
          <div><label className="label">Título</label><input className="input" value={moduleEdit.title ?? ""} onChange={(e) => setModuleEdit({ ...moduleEdit, title: e.target.value })} /></div>
          <div><label className="label">Descrição</label><textarea rows={3} className="input" value={moduleEdit.description ?? ""} onChange={(e) => setModuleEdit({ ...moduleEdit, description: e.target.value })} /></div>
          <div><label className="label">Capa</label>{moduleEdit.cover_url && <img src={moduleEdit.cover_url} alt="" className="mb-2 aspect-video w-48 rounded-lg object-cover" />}
            <FileUploadButton accept="image/*" label="Enviar imagem" maxMb={5} onUpload={async (f) => setModuleEdit({ ...moduleEdit, cover_url: await uploadPublic("covers", f) })} /></div>
        </div>}
      </Modal>
      <LessonForm lesson={lessonEdit} modules={modules} onClose={() => setLessonEdit(null)} onSaved={() => { setLessonEdit(null); load(); }} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} danger confirmLabel="Excluir" title={confirm?.title ?? ""} message={confirm?.message}
        onConfirm={async () => { try { await confirm!.run(); toast.success("Excluído."); setConfirm(null); load(); } catch (e) { toast.error(friendlyError(e)); } }} />
    </>
  );
}
