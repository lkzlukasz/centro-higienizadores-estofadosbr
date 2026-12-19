"use client";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { groupOutline, type Course, type ModuleOutline, type OutlineRow } from "./types";

export function useCourse(slug: string) {
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<ModuleOutline[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: c } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
    if (!c) { setNotFound(true); setLoading(false); return; }
    const { data } = await supabase.rpc("course_outline", { p_course: c.id });
    setCourse(c as Course);
    setModules(groupOutline((data ?? []) as OutlineRow[]));
    setLoading(false);
  }, [slug]);
  useEffect(() => { load(); }, [load]);

  const lessons = modules.flatMap((m) => m.lessons);
  const done = lessons.filter((l) => l.completed).length;
  return { course, modules, lessons, done, total: lessons.length, loading, notFound, reload: load };
}

/** URL temporária (1 h) para arquivos privados do curso; o Storage verifica o acesso pelo RLS. */
export async function signedUrl(path: string) {
  const { data } = await createClient().storage.from("course-media").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
