"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { AssetList } from "./asset-list";
import { FileUploadButton } from "./file-input";
import { Markdown } from "@/components/courses/markdown";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { safeName, uploadFile } from "@/lib/upload";

export interface AdminLesson {
  id: string; course_id: string; module_id: string; title: string; summary: string | null; content_md: string | null;
  video_kind: string | null; video_url: string | null; audio_path: string | null; duration_minutes: number | null;
  is_free_preview: boolean; status: string; sort_order: number;
}

export function LessonForm({ lesson, modules, onClose, onSaved }: {
  lesson: Partial<AdminLesson> | null; modules: { id: string; title: string }[]; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<Partial<AdminLesson>>({});
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = lesson ? lesson.id ?? `new-${lesson.module_id}` : null;
  if (key !== lastKey) { setLastKey(key); setForm(lesson ?? {}); setPreview(false); }
  if (!lesson) return null;
  const set = (patch: Partial<AdminLesson>) => setForm((f) => ({ ...f, ...patch }));
  const courseId = form.course_id!;

  async function uploadMedia(kind: "video" | "audio", file: File, progress: (p: number) => void) {
    const folder = form.id ?? "novas";
    const path = await uploadFile("course-media", `courses/${courseId}/${folder}/${safeName(file.name)}`, file, progress);
    const old = kind === "video" ? (form.video_kind === "upload" ? form.video_url : null) : form.audio_path;
    if (kind === "video") set({ video_kind: "upload", video_url: path }); else set({ audio_path: path });
    if (form.id) {
      const patch = kind === "video" ? { video_kind: "upload", video_url: path } : { audio_path: path };
      const { error } = await createClient().from("lessons").update(patch).eq("id", form.id);
      if (error) throw error;
      if (old) await createClient().storage.from("course-media").remove([old]);
    }
  }
  async function clearMedia(kind: "video" | "audio") {
    const old = kind === "video" ? (form.video_kind === "upload" ? form.video_url : null) : form.audio_path;
    const patch = kind === "video" ? { video_kind: null, video_url: null } : { audio_path: null };
    set(patch);
    if (form.id) {
      const { error } = await createClient().from("lessons").update(patch).eq("id", form.id);
      if (error) return toast.error(friendlyError(error));
      if (old) await createClient().storage.from("course-media").remove([old]);
      toast.success(kind === "video" ? "Vídeo removido." : "Áudio removido.");
    }
  }

  async function save() {
    if (!form.title?.trim()) return toast.error("Informe o título da aula.");
    if (form.video_kind && form.video_kind !== "upload" && form.video_url && !/^https?:\/\//.test(form.video_url)) return toast.error("Link de vídeo inválido.");
    setSaving(true);
    const payload = {
      course_id: courseId, module_id: form.module_id, title: form.title.trim(), summary: form.summary || null, content_md: form.content_md || null,
      video_kind: form.video_url ? form.video_kind ?? "external" : null, video_url: form.video_url || null, audio_path: form.audio_path || null,
      duration_minutes: form.duration_minutes || null, is_free_preview: !!form.is_free_preview, status: form.status ?? "published", sort_order: form.sort_order ?? 0,
    };
    const supabase = createClient();
    const { error } = form.id ? await supabase.from("lessons").update(payload).eq("id", form.id) : await supabase.from("lessons").insert(payload);
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Aula salva."); onSaved();
  }

  const external = form.video_kind && form.video_kind !== "upload";
  return (
    <Modal open onClose={onClose} title={form.id ? "Editar aula" : "Nova aula"} size="xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar aula</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div><label className="label">Título *</label><input className="input" value={form.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><label className="label">Resumo</label><input className="input" value={form.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} /></div>
          <div>
            <div className="mb-1.5 flex items-center justify-between"><label className="label !mb-0">Conteúdo da aula (Markdown)</label>
              <button type="button" className="text-xs font-semibold text-brand-600" onClick={() => setPreview(!preview)}>{preview ? "Editar" : "Pré-visualizar"}</button></div>
            {preview ? <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-slate-200 p-4"><Markdown>{form.content_md || "_Sem conteúdo._"}</Markdown></div>
              : <textarea rows={16} className="input font-mono text-xs" value={form.content_md ?? ""} onChange={(e) => set({ content_md: e.target.value })} placeholder="Use ## para títulos, **negrito**, - listas e tabelas com |" />}
          </div>
        </div>
        <div className="space-y-5">
          <div><label className="label">Módulo</label>
            <select className="input" value={form.module_id} onChange={(e) => set({ module_id: e.target.value })}>{modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Duração (min)</label><input type="number" min={0} className="input" value={form.duration_minutes ?? ""} onChange={(e) => set({ duration_minutes: e.target.value ? Number(e.target.value) : null })} /></div>
            <div><label className="label">Status</label><select className="input" value={form.status ?? "published"} onChange={(e) => set({ status: e.target.value })}><option value="published">Publicada</option><option value="draft">Rascunho</option></select></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-500" checked={!!form.is_free_preview} onChange={(e) => set({ is_free_preview: e.target.checked })} />Aula de demonstração (aberta a todos os planos)</label>

          <div className="rounded-xl border border-slate-200 p-3">
            <p className="label">Vídeo</p>
            <select className="input mb-2" value={form.video_kind ?? ""} onChange={(e) => set({ video_kind: e.target.value || null, video_url: e.target.value === form.video_kind ? form.video_url : null })}>
              <option value="">Sem vídeo</option><option value="upload">Arquivo enviado (Supabase)</option><option value="youtube">YouTube (não listado)</option><option value="vimeo">Vimeo</option><option value="external">Outro link (MP4)</option>
            </select>
            {form.video_kind === "upload" && (<>
              {form.video_url && <p className="mb-2 truncate text-xs text-slate-500">Atual: {form.video_url.split("/").pop()}</p>}
              <FileUploadButton accept="video/mp4,video/webm,video/quicktime" label={form.video_url ? "Substituir vídeo" : "Enviar vídeo"} onUpload={(f, p) => uploadMedia("video", f, p)} />
            </>)}
            {external && <input className="input" placeholder="https://..." value={form.video_url ?? ""} onChange={(e) => set({ video_url: e.target.value })} />}
            {form.video_url && <button type="button" onClick={() => clearMedia("video")} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-rose-600"><Trash2 className="size-3" />Remover vídeo</button>}
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <p className="label">Áudio MP3</p>
            {form.audio_path && <p className="mb-2 truncate text-xs text-slate-500">Atual: {form.audio_path.split("/").pop()}</p>}
            <FileUploadButton accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/ogg,audio/wav" label={form.audio_path ? "Substituir MP3" : "Enviar MP3"} onUpload={(f, p) => uploadMedia("audio", f, p)} />
            {form.audio_path && <button type="button" onClick={() => clearMedia("audio")} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-rose-600"><Trash2 className="size-3" />Remover áudio</button>}
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <p className="label">Materiais da aula</p>
            {form.id ? <AssetList courseId={courseId} lessonId={form.id} /> : <p className="text-xs text-slate-500">Salve a aula para anexar PDFs, imagens e links.</p>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
