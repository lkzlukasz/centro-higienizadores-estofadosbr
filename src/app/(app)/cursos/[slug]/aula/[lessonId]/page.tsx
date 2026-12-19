"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, FileText, Headphones, Link2, ListVideo, Lock, PlayCircle, X } from "lucide-react";
import { Markdown } from "@/components/courses/markdown";
import { signedUrl, useCourse } from "@/components/courses/use-course";
import { Button } from "@/components/ui/button";
import { UpgradeCard } from "@/components/feature-gate";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { cn } from "@/lib/cn";

interface Lesson { id: string; course_id: string; title: string; content_md: string | null; video_kind: string | null; video_url: string | null; audio_path: string | null; duration_minutes: number | null }
interface Asset { id: string; kind: string; title: string; storage_path: string | null; external_url: string | null }

function embedUrl(kind: string | null, url: string) {
  if (kind === "youtube") {
    const id = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
  }
  if (kind === "vimeo") {
    const id = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}

export default function LessonPage() {
  const { slug, lessonId } = useParams<{ slug: string; lessonId: string }>();
  const router = useRouter();
  const outline = useCourse(slug);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showOutline, setShowOutline] = useState(false);
  const [tab, setTab] = useState<"video" | "audio">("video");

  const current = outline.lessons.find((l) => l.lesson_id === lessonId);
  const idx = outline.lessons.findIndex((l) => l.lesson_id === lessonId);
  const prev = idx > 0 ? outline.lessons[idx - 1] : null;
  const next = idx >= 0 ? outline.lessons[idx + 1] ?? null : null;

  const load = useCallback(async () => {
    setLoading(true); setVideoSrc(null); setAudioSrc(null);
    const supabase = createClient();
    const { data } = await supabase.from("lessons").select("id,course_id,title,content_md,video_kind,video_url,audio_path,duration_minutes").eq("id", lessonId).maybeSingle();
    if (!data) { setLocked(true); setLesson(null); setLoading(false); return; }
    const l = data as Lesson;
    setLocked(false); setLesson(l);
    const [a] = await Promise.all([
      supabase.from("lesson_assets").select("*").eq("lesson_id", lessonId).order("sort_order"),
      supabase.from("lesson_progress").upsert({ user_id: (await supabase.auth.getUser()).data.user?.id, lesson_id: l.id, course_id: l.course_id, last_viewed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id", ignoreDuplicates: false }),
    ]);
    setAssets((a.data as Asset[]) ?? []);
    if (l.video_url) setVideoSrc(l.video_kind === "upload" ? await signedUrl(l.video_url) : l.video_url);
    if (l.audio_path) setAudioSrc(await signedUrl(l.audio_path));
    setTab(l.video_url ? "video" : "audio");
    setLoading(false);
  }, [lessonId]);
  useEffect(() => { load(); }, [load]);

  async function toggleComplete() {
    if (!lesson) return;
    setSaving(true);
    const supabase = createClient();
    const userId = (await supabase.auth.getUser()).data.user?.id;
    const completed = !current?.completed;
    const { error } = await supabase.from("lesson_progress").upsert({ user_id: userId, lesson_id: lesson.id, course_id: lesson.course_id, completed_at: completed ? new Date().toISOString() : null, last_viewed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id" });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    await outline.reload();
    if (completed) {
      toast.success("Aula concluída!");
      if (next && !next.locked) router.push(`/cursos/${slug}/aula/${next.lesson_id}`);
    }
  }

  async function openAsset(a: Asset) {
    const url = a.external_url ?? (a.storage_path ? await signedUrl(a.storage_path) : null);
    if (!url) return toast.error("Arquivo indisponível.");
    window.open(url, "_blank", "noopener");
  }

  const pct = outline.total ? Math.round((outline.done / outline.total) * 100) : 0;
  const embed = lesson?.video_url && lesson.video_kind !== "upload" ? embedUrl(lesson.video_kind, lesson.video_url) : null;

  const sidebar = (
    <nav className="space-y-4">
      {outline.modules.map((m) => (
        <div key={m.id}>
          <p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">{m.title}</p>
          <ul className="mt-1">
            {m.lessons.map((l) => (
              <li key={l.lesson_id}>
                {l.locked ? (
                  <span className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-400"><Lock className="size-3.5 shrink-0" /><span className="truncate">{l.lesson_title}</span></span>
                ) : (
                  <Link href={`/cursos/${slug}/aula/${l.lesson_id}`} onClick={() => setShowOutline(false)}
                    className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm", l.lesson_id === lessonId ? "bg-navy-800 text-white" : "text-slate-700 hover:bg-slate-100")}>
                    {l.completed ? <CheckCircle2 className={cn("size-3.5 shrink-0", l.lesson_id === lessonId ? "text-brand-400" : "text-emerald-500")} /> : <Circle className="size-3.5 shrink-0 opacity-40" />}
                    <span className="truncate">{l.lesson_title}</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link href={`/cursos/${slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-800"><ArrowLeft className="size-4" /><span className="truncate">{outline.course?.title ?? "Curso"}</span></Link>
          <Button size="sm" variant="secondary" className="xl:hidden" onClick={() => setShowOutline(true)}><ListVideo className="size-4" />Aulas</Button>
        </div>

        {loading ? <div className="space-y-4"><div className="skeleton aspect-video" /><div className="skeleton h-64" /></div>
          : locked || !lesson ? <UpgradeCard title="Aula disponível no plano pago" description="Esta aula faz parte do conteúdo completo do curso. Evolua seu plano para continuar aprendendo." />
          : (
            <article>
              {(lesson.video_url || lesson.audio_path) && (
                <div className="mb-6">
                  {lesson.video_url && lesson.audio_path && (
                    <div className="mb-3 inline-flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
                      <button onClick={() => setTab("video")} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold", tab === "video" ? "bg-navy-800 text-white" : "text-slate-600")}><PlayCircle className="size-3.5" />Assistir</button>
                      <button onClick={() => setTab("audio")} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold", tab === "audio" ? "bg-navy-800 text-white" : "text-slate-600")}><Headphones className="size-3.5" />Ouvir em MP3</button>
                    </div>
                  )}
                  {tab === "video" && lesson.video_url && (
                    <div className="overflow-hidden rounded-2xl bg-navy-950 shadow-xl">
                      {embed ? <iframe src={embed} title={lesson.title} className="aspect-video w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                        : videoSrc ? <video key={videoSrc} src={videoSrc} controls controlsList="nodownload" playsInline className="aspect-video w-full" />
                        : <div className="grid aspect-video place-items-center text-sm text-navy-100">Vídeo indisponível.</div>}
                    </div>
                  )}
                  {(tab === "audio" || !lesson.video_url) && lesson.audio_path && (
                    <div className="card flex items-center gap-4 p-4">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-600"><Headphones className="size-6" /></span>
                      {audioSrc ? <audio key={audioSrc} src={audioSrc} controls className="w-full" /> : <p className="text-sm text-slate-500">Áudio indisponível.</p>}
                    </div>
                  )}
                </div>
              )}
              <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div><h1 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">{lesson.title}</h1>
                  {lesson.duration_minutes && <p className="mt-1 text-sm text-slate-500">≈ {lesson.duration_minutes} min de estudo</p>}</div>
                <Button variant={current?.completed ? "secondary" : "primary"} onClick={toggleComplete} loading={saving} className="shrink-0">
                  {current?.completed ? <><CheckCircle2 className="size-4 text-emerald-600" />Concluída</> : <><CheckCircle2 className="size-4" />Marcar como concluída</>}
                </Button>
              </header>
              {assets.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {assets.map((a) => <button key={a.id} onClick={() => openAsset(a)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:border-brand-400">
                    {a.kind === "link" ? <Link2 className="size-4 text-brand-600" /> : <FileText className="size-4 text-brand-600" />}{a.title}</button>)}
                </div>
              )}
              {lesson.content_md && <div className="card p-5 sm:p-8"><Markdown>{lesson.content_md}</Markdown></div>}
              <div className="mt-6 flex justify-between gap-3">
                {prev && !prev.locked ? <Link href={`/cursos/${slug}/aula/${prev.lesson_id}`}><Button variant="secondary"><ArrowLeft className="size-4" />Anterior</Button></Link> : <span />}
                {next && (next.locked ? <Link href="/planos"><Button variant="secondary"><Lock className="size-4" />Próxima no plano pago</Button></Link>
                  : <Link href={`/cursos/${slug}/aula/${next.lesson_id}`}><Button variant="navy">Próxima aula<ArrowRight className="size-4" /></Button></Link>)}
              </div>
            </article>
          )}
      </div>

      <aside className="hidden xl:block">
        <div className="card sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto p-4">
          <div className="mb-4 px-2"><p className="text-xs text-slate-500">{outline.done} de {outline.total} aulas · {pct}%</p>
            <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div></div>
          {sidebar}
        </div>
      </aside>
      {showOutline && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setShowOutline(false)} />
          <div className="absolute inset-y-0 right-0 w-80 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between"><p className="font-bold text-navy-900">Aulas</p><button onClick={() => setShowOutline(false)} className="rounded-lg p-1.5 hover:bg-slate-100"><X className="size-5" /></button></div>
            {sidebar}
          </div>
        </div>
      )}
    </div>
  );
}
