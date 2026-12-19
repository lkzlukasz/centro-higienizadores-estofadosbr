"use client";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ChevronDown, FileText, Headphones, Lock, PlayCircle, Video } from "lucide-react";
import { signedUrl, useCourse } from "@/components/courses/use-course";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

interface Asset { id: string; kind: string; title: string; storage_path: string | null; external_url: string | null }

export default function CoursePage() {
  const { slug } = useParams<{ slug: string }>();
  const { course, modules, lessons, done, total, loading, notFound: nf } = useCourse(slug);
  const { plan } = useSession();
  const [open, setOpen] = useState<string | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);

  useEffect(() => {
    if (!course) return;
    createClient().from("lesson_assets").select("*").eq("course_id", course.id).is("lesson_id", null).order("sort_order")
      .then(({ data }) => setAssets((data as Asset[]) ?? []));
  }, [course]);
  useEffect(() => {
    if (!open && modules.length) setOpen((modules.find((m) => m.lessons.some((l) => !l.completed && !l.locked)) ?? modules[0]).id);
  }, [modules, open]);

  if (nf) notFound();
  if (loading || !course) return <div className="space-y-4"><div className="skeleton h-64" /><div className="skeleton h-96" /></div>;

  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = lessons.find((l) => !l.completed && !l.locked) ?? lessons.find((l) => !l.locked);
  const lockedCount = lessons.filter((l) => l.locked).length;

  async function openAsset(a: Asset) {
    const url = a.external_url ?? (a.storage_path ? await signedUrl(a.storage_path) : null);
    if (!url) return toast.error(lockedCount ? "Este material faz parte do plano pago." : "Material ainda não disponível. O administrador precisa enviar o arquivo.");
    window.open(url, "_blank", "noopener");
  }

  return (
    <>
      <Link href="/cursos" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-800"><ArrowLeft className="size-4" />Cursos</Link>
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 text-white">
        {course.cover_url && <img src={course.cover_url} alt="" className="absolute inset-0 size-full object-cover opacity-25" />}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/40" />
        <div className="relative max-w-3xl p-6 sm:p-10">
          {course.level && <p className="text-xs font-bold uppercase tracking-widest text-brand-400">{course.level}</p>}
          <h1 className="mt-2 text-2xl font-extrabold sm:text-4xl">{course.title}</h1>
          {course.description && <p className="mt-3 text-sm leading-relaxed text-navy-100/80 sm:text-base">{course.description}</p>}
          <div className="mt-6 max-w-md">
            <div className="flex justify-between text-xs text-navy-100/80"><span>{done} de {total} aulas concluídas</span><span className="font-bold text-white">{pct}%</span></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div>
          </div>
          {next && <Link href={`/cursos/${slug}/aula/${next.lesson_id}`} className="mt-6 inline-block"><Button size="lg"><PlayCircle className="size-5" />{done ? "Continuar" : "Começar o curso"}</Button></Link>}
        </div>
      </section>

      {lockedCount > 0 && (
        <div className="card mt-6 flex flex-col items-start gap-3 border-brand-100 bg-brand-50 p-5 sm:flex-row sm:items-center">
          <Lock className="size-5 text-brand-600" />
          <p className="flex-1 text-sm text-navy-900">No plano <b>{plan?.name}</b> você acessa as aulas de demonstração. <b>{lockedCount} aulas</b> estão disponíveis no plano pago.</p>
          <Link href="/planos"><Button size="sm">Ver planos</Button></Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {modules.map((m) => {
            const mDone = m.lessons.filter((l) => l.completed).length;
            const isOpen = open === m.id;
            return (
              <div key={m.id} className="card overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : m.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-navy-50/50">
                  <div className="min-w-0 flex-1"><p className="font-bold text-navy-900">{m.title}</p>
                    <p className="text-xs text-slate-500">{m.lessons.length} aulas · {mDone} concluídas</p></div>
                  {mDone === m.lessons.length && m.lessons.length > 0 && <CheckCircle2 className="size-5 text-emerald-500" />}
                  <ChevronDown className={cn("size-5 text-slate-400 transition", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100">
                    {m.lessons.map((l) => {
                      const inner = (
                        <>
                          {l.completed ? <CheckCircle2 className="size-5 shrink-0 text-emerald-500" /> : l.locked ? <Lock className="size-5 shrink-0 text-slate-300" /> : <PlayCircle className="size-5 shrink-0 text-navy-500" />}
                          <span className={cn("min-w-0 flex-1 truncate text-sm", l.locked ? "text-slate-400" : "text-navy-900")}>{l.lesson_title}</span>
                          {l.is_free_preview && !l.completed && <Badge tone="brand">Grátis</Badge>}
                          {l.has_video && <Video className="size-4 text-slate-400" />}
                          {l.has_audio && <Headphones className="size-4 text-slate-400" />}
                          {l.duration_minutes && <span className="w-12 text-right text-xs text-slate-400">{l.duration_minutes} min</span>}
                        </>
                      );
                      return (
                        <li key={l.lesson_id}>
                          {l.locked ? <div className="flex cursor-not-allowed items-center gap-3 px-5 py-3" title="Disponível no plano pago">{inner}</div>
                            : <Link href={`/cursos/${slug}/aula/${l.lesson_id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-navy-50/50">{inner}</Link>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-bold text-navy-900">Materiais do curso</h2>
            {assets.length === 0 ? <p className="mt-2 text-sm text-slate-500">Nenhum material complementar.</p> : (
              <ul className="mt-3 space-y-2">
                {assets.map((a) => (
                  <li key={a.id}><button onClick={() => openAsset(a)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left text-sm hover:border-brand-400 hover:bg-brand-50">
                    <FileText className="size-5 shrink-0 text-brand-600" /><span className="font-medium text-navy-900">{a.title}</span></button></li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
