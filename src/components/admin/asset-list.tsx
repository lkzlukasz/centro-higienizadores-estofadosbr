"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FileText, Link2, Plus, Trash2 } from "lucide-react";
import { FileUploadButton } from "./file-input";
import { signedUrl } from "@/components/courses/use-course";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { safeName, uploadFile } from "@/lib/upload";

interface Asset { id: string; kind: string; title: string; storage_path: string | null; external_url: string | null; sort_order: number }

function kindOf(file: File) {
  if (file.type === "application/pdf") return "pdf";
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  return "file";
}

/** Materiais complementares de uma aula (ou do curso, quando lessonId = null). */
export function AssetList({ courseId, lessonId }: { courseId: string; lessonId: string | null }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");

  const load = useCallback(async () => {
    let q = createClient().from("lesson_assets").select("*").eq("course_id", courseId).order("sort_order");
    q = lessonId ? q.eq("lesson_id", lessonId) : q.is("lesson_id", null);
    const { data } = await q;
    setAssets((data as Asset[]) ?? []);
  }, [courseId, lessonId]);
  useEffect(() => { load(); }, [load]);

  async function add(row: { kind: string; title: string; storage_path?: string; external_url?: string }) {
    const { error } = await createClient().from("lesson_assets").insert({ ...row, course_id: courseId, lesson_id: lessonId, sort_order: assets.length });
    if (error) throw error;
    setTitle(""); setLink(""); load();
  }
  async function upload(file: File, progress: (p: number) => void) {
    const path = await uploadFile("course-media", `courses/${courseId}/${lessonId ?? "materiais"}/${safeName(file.name)}`, file, progress);
    await add({ kind: kindOf(file), title: title.trim() || file.name, storage_path: path });
  }
  async function addLink() {
    if (!/^https?:\/\//.test(link)) return toast.error("Informe um link começando com http:// ou https://");
    try { await add({ kind: "link", title: title.trim() || link, external_url: link }); toast.success("Link adicionado."); } catch (e) { toast.error(friendlyError(e)); }
  }
  async function replace(a: Asset, file: File, progress: (p: number) => void) {
    const path = await uploadFile("course-media", `courses/${courseId}/${lessonId ?? "materiais"}/${safeName(file.name)}`, file, progress);
    const { error } = await createClient().from("lesson_assets").update({ storage_path: path, external_url: null, kind: kindOf(file) }).eq("id", a.id);
    if (error) throw error;
    if (a.storage_path) await createClient().storage.from("course-media").remove([a.storage_path]);
    load();
  }
  async function remove(a: Asset) {
    const { error } = await createClient().from("lesson_assets").delete().eq("id", a.id);
    if (error) return toast.error(friendlyError(error));
    if (a.storage_path) await createClient().storage.from("course-media").remove([a.storage_path]);
    load();
  }
  async function open(a: Asset) {
    const url = a.external_url ?? (a.storage_path ? await signedUrl(a.storage_path) : null);
    if (url) window.open(url, "_blank", "noopener"); else toast.error("Arquivo ainda não enviado ao Storage.");
  }

  return (
    <div className="space-y-3">
      {assets.length > 0 && (
        <ul className="space-y-2">
          {assets.map((a) => (
            <li key={a.id} className="rounded-xl border border-slate-200 p-2.5">
              <div className="flex items-center gap-2">
                {a.kind === "link" ? <Link2 className="size-4 shrink-0 text-brand-600" /> : <FileText className="size-4 shrink-0 text-brand-600" />}
                <button onClick={() => open(a)} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-navy-900 hover:underline">{a.title}</button>
                <button onClick={() => remove(a)} className="rounded p-1 text-rose-600 hover:bg-rose-50" title="Remover"><Trash2 className="size-4" /></button>
              </div>
              {a.kind !== "link" && <div className="mt-2"><FileUploadButton accept="*/*" label="Substituir arquivo" onUpload={(f, p) => replace(a, f, p)} /></div>}
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-2 rounded-xl bg-slate-50 p-3">
        <input className="input !py-1.5" placeholder="Título do material (opcional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <FileUploadButton accept=".pdf,image/*,audio/*,video/*,.doc,.docx,.xls,.xlsx,.zip" label="Enviar arquivo" onUpload={upload} />
        <div className="flex gap-2"><input className="input !py-1.5" placeholder="ou cole um link externo" value={link} onChange={(e) => setLink(e.target.value)} />
          <Button size="sm" variant="secondary" onClick={addLink} disabled={!link}><Plus className="size-4" /></Button></div>
      </div>
    </div>
  );
}
