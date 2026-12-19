"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Clock, History, PlayCircle } from "lucide-react";
import { FeatureGate } from "@/components/feature-gate";
import type { Course } from "@/components/courses/types";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { dateTimeBR } from "@/lib/format";

interface Progress { course_id: string; total: number; done: number }
interface Recent { lesson_id: string; last_viewed_at: string; completed_at: string | null; lessons: { title: string; courses: { slug: string; title: string } } }

export default function CoursesPage() {
  return <FeatureGate feature="module.courses"><Catalog /></FeatureGate>;
}

function Catalog() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<Record<string, Progress>>({});
  const [recent, setRecent] = useState<Recent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [c, r] = await Promise.all([
        supabase.from("courses").select("*").eq("status", "published").order("sort_order"),
        supabase.from("lesson_progress").select("lesson_id,last_viewed_at,completed_at,lessons(title,courses(slug,title))").order("last_viewed_at", { ascending: false }).limit(8),
      ]);
      const list = (c.data as Course[]) ?? [];
      setCourses(list);
      setRecent((r.data as unknown as Recent[]) ?? []);
      const prog: Record<string, Progress> = {};
      await Promise.all(list.map(async (course) => {
        const { data } = await supabase.rpc("course_outline", { p_course: course.id });
        const rows = ((data ?? []) as { lesson_id: string | null; completed: boolean }[]).filter((x) => x.lesson_id);
        prog[course.id] = { course_id: course.id, total: rows.length, done: rows.filter((x) => x.completed).length };
      }));
      setProgress(prog);
      setLoading(false);
    })();
  }, []);

  const last = recent[0];
  return (
    <>
      <PageHeader title="Escola digital" description="Aprenda no seu ritmo: assista, ouça ou leia cada aula." />
      {last && (
        <Link href={`/cursos/${last.lessons.courses.slug}/aula/${last.lesson_id}`} className="card mb-6 flex items-center gap-4 bg-navy-900 p-5 text-white transition hover:bg-navy-800">
          <PlayCircle className="size-10 shrink-0 text-brand-400" />
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-brand-400">Continue de onde parou</p>
            <p className="truncate font-bold">{last.lessons.title}</p><p className="truncate text-sm text-navy-100/70">{last.lessons.courses.title}</p></div>
        </Link>
      )}
      {loading ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-80" />)}</div>
        : courses.length === 0 ? <div className="card"><EmptyState icon={BookOpen} title="Nenhum curso publicado ainda" /></div>
        : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {courses.map((c) => {
              const p = progress[c.id]; const pct = p?.total ? Math.round((p.done / p.total) * 100) : 0;
              return (
                <Link key={c.id} href={`/cursos/${c.slug}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-xl">
                  <div className="relative aspect-video overflow-hidden bg-navy-900">
                    {c.cover_url && <img src={c.cover_url} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
                  </div>
                  <div className="p-5">
                    {c.level && <p className="text-xs font-bold uppercase tracking-wider text-brand-600">{c.level}</p>}
                    <h2 className="mt-1 font-bold text-navy-900">{c.title}</h2>
                    {c.subtitle && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{c.subtitle}</p>}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-500"><span>{p ? `${p.done} de ${p.total} aulas` : "…"}</span><span className="font-semibold text-navy-800">{pct}%</span></div>
                      <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      {recent.length > 0 && (
        <section className="card mt-8">
          <h2 className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-bold text-navy-900"><History className="size-4" />Histórico de aprendizado</h2>
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={r.lesson_id}>
                <Link href={`/cursos/${r.lessons.courses.slug}/aula/${r.lesson_id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-navy-50/60">
                  <span className={`size-2.5 shrink-0 rounded-full ${r.completed_at ? "bg-emerald-500" : "bg-amber-400"}`} />
                  <p className="min-w-0 flex-1 truncate text-sm font-medium text-navy-900">{r.lessons.title}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500"><Clock className="size-3" />{r.completed_at ? `Concluída em ${dateTimeBR(r.completed_at)}` : `Vista em ${dateTimeBR(r.last_viewed_at)}`}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
