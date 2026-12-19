export interface Course { id: string; slug: string; title: string; subtitle: string | null; description: string | null; cover_url: string | null; level: string | null; is_free: boolean; sort_order: number }
export interface OutlineRow {
  module_id: string; module_title: string; module_order: number; lesson_id: string | null; lesson_title: string | null; lesson_order: number | null;
  duration_minutes: number | null; has_video: boolean; has_audio: boolean; is_free_preview: boolean; locked: boolean; completed: boolean;
}
export interface ModuleOutline { id: string; title: string; lessons: OutlineRow[] }

export function groupOutline(rows: OutlineRow[]): ModuleOutline[] {
  const map = new Map<string, ModuleOutline>();
  rows.forEach((r) => {
    if (!map.has(r.module_id)) map.set(r.module_id, { id: r.module_id, title: r.module_title, lessons: [] });
    if (r.lesson_id) map.get(r.module_id)!.lessons.push(r);
  });
  return [...map.values()];
}
