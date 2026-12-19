"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BookOpen, Plus } from "lucide-react";
import type { Course } from "@/components/courses/types";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { slugify } from "@/lib/slug";

type Row = Course & { status: string; course_modules: { count: number }[]; lessons: { count: number }[] };
const STATUS = { draft: { label: "Rascunho", tone: "slate" }, published: { label: "Publicado", tone: "green" }, archived: { label: "Arquivado", tone: "red" } } as const;

export default function AdminCoursesPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    createClient().from("courses").select("*, course_modules(count), lessons(count)").order("sort_order")
      .then(({ data, error }) => { if (error) toast.error(friendlyError(error)); setRows((data as Row[]) ?? []); setLoading(false); });
  }, []);

  async function create() {
    if (title.trim().length < 3) return toast.error("Informe o título do curso.");
    setSaving(true);
    const { data, error } = await createClient().from("courses").insert({ title: title.trim(), slug: `${slugify(title)}-${Date.now().toString(36)}`, status: "draft", sort_order: rows.length + 1 }).select("id").single();
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    router.push(`/admin/cursos/${data.id}`);
  }

  return (
    <>
      <PageHeader title="Cursos" description="Crie cursos, organize módulos e aulas e envie vídeos, MP3 e PDFs."
        actions={<Button onClick={() => setOpen(true)}><Plus className="size-4" />Novo curso</Button>} />
      <div className="card">
        {loading ? <div className="space-y-2 p-4">{[0, 1].map((i) => <div key={i} className="skeleton h-16" />)}</div>
          : rows.length === 0 ? <EmptyState icon={BookOpen} title="Nenhum curso cadastrado" />
          : (
            <ul className="divide-y divide-slate-100">
              {rows.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/cursos/${c.id}`} className="flex items-center gap-4 p-4 hover:bg-navy-50/60">
                    <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-navy-100">{c.cover_url && <img src={c.cover_url} alt="" className="size-full object-cover" />}</div>
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold text-navy-900">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.course_modules[0]?.count ?? 0} módulos · {c.lessons[0]?.count ?? 0} aulas</p></div>
                    <Badge tone={STATUS[c.status as keyof typeof STATUS].tone}>{STATUS[c.status as keyof typeof STATUS].label}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Novo curso" size="sm"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={create} loading={saving}>Criar e editar</Button></>}>
        <label className="label">Título do curso</label><input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        <p className="mt-2 text-xs text-slate-500">O curso é criado como rascunho e só aparece para os alunos depois de publicado.</p>
      </Modal>
    </>
  );
}
