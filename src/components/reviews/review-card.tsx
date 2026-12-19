import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { dateBR } from "@/lib/format";

export interface PublicReview {
  id: string; rating: number; body: string; display_name: string; photo_url: string | null;
  plan_name: string | null; is_featured: boolean; created_at: string;
}

export function Stars({ value, size = "size-4" }: { value: number; size?: string }) {
  return (
    <span className="flex gap-0.5" aria-label={`${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn(size, i <= value ? "fill-brand-500 text-brand-500" : "text-slate-300")} />)}
    </span>
  );
}

export function ReviewCard({ r }: { r: PublicReview }) {
  return (
    <figure className={cn("card flex h-full flex-col p-5", r.is_featured && "ring-2 ring-brand-400")}>
      <div className="flex items-center justify-between gap-2"><Stars value={r.rating} />
        {r.is_featured && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">Destaque</span>}</div>
      <blockquote className="mt-3 flex-1 whitespace-pre-line text-sm text-slate-700">“{r.body}”</blockquote>
      <figcaption className="mt-4 flex items-center gap-3">
        {r.photo_url ? <img src={r.photo_url} alt="" className="size-10 rounded-full object-cover" />
          : <span className="grid size-10 place-items-center rounded-full bg-navy-800 text-sm font-bold text-white">{r.display_name[0]?.toUpperCase()}</span>}
        <div className="min-w-0"><p className="truncate font-semibold text-navy-900">{r.display_name}</p>
          <p className="text-xs text-slate-500">{[r.plan_name && `Plano ${r.plan_name}`, dateBR(r.created_at)].filter(Boolean).join(" · ")}</p></div>
      </figcaption>
    </figure>
  );
}
