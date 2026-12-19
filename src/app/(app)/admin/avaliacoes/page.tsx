"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, MessageSquareQuote, Sparkles, Trash2, X } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { Stars } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateTimeBR } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Row {
  id: string; rating: number; body: string; display_name: string; show_photo: boolean; photo_url: string | null; plan_name: string | null;
  status: "pending" | "approved" | "rejected"; is_featured: boolean; rejection_reason: string | null; created_at: string; reviewed_at: string | null;
  profiles: { full_name: string | null; email: string | null } | null;
}
const TABS = [["pending", "Pendentes"], ["approved", "Aprovadas"], ["rejected", "Rejeitadas"]] as const;

export default function AdminReviewsPage() {
  const { isAdmin } = useSession();
  const [tab, setTab] = useState<Row["status"]>("pending");
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<Row | null>(null);
  const [reason, setReason] = useState("");
  const [removing, setRemoving] = useState<Row | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [list, all] = await Promise.all([
      supabase.from("reviews").select("*, profiles!reviews_user_id_fkey(full_name, email)").eq("status", tab)
        .order(tab === "approved" ? "is_featured" : "created_at", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("reviews").select("status"),
    ]);
    if (list.error) toast.error(friendlyError(list.error));
    setRows((list.data as Row[]) ?? []);
    const c: Record<string, number> = {};
    for (const r of (all.data as { status: string }[]) ?? []) c[r.status] = (c[r.status] ?? 0) + 1;
    setCounts(c); setLoading(false);
  }, [tab]);
  useEffect(() => { setLoading(true); load(); }, [load]);

  async function patch(r: Row, values: Partial<Row>, msg: string) {
    const { error } = await createClient().from("reviews").update(values).eq("id", r.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(msg); load();
  }
  async function reject() {
    if (!rejecting) return;
    await patch(rejecting, { status: "rejected", rejection_reason: reason.trim() || null }, "Avaliação rejeitada.");
    setRejecting(null); setReason("");
  }
  async function remove() {
    if (!removing) return;
    const { error } = await createClient().from("reviews").delete().eq("id", removing.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Avaliação excluída."); setRemoving(null); load();
  }

  return (
    <>
      <PageHeader title="Avaliações" description="Aprove, recuse e destaque os depoimentos enviados pelos usuários." />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-medium", tab === k ? "bg-navy-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>
            {l} <span className="ml-1 opacity-70">{counts[k] ?? 0}</span></button>
        ))}
      </div>
      <p className="mb-4 text-sm text-slate-500">Somente avaliações aprovadas aparecem para os usuários e na página inicial. As destacadas aparecem primeiro.</p>
      {loading ? <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-36" />)}</div>
        : rows.length === 0 ? <div className="card"><EmptyState icon={MessageSquareQuote} title="Nenhuma avaliação nesta lista" /></div>
        : (
          <div className="space-y-3">
            {rows.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {r.show_photo && r.photo_url ? <img src={r.photo_url} alt="" className="size-10 rounded-full object-cover" />
                      : <span className="grid size-10 place-items-center rounded-full bg-navy-800 font-bold text-white">{r.display_name[0]?.toUpperCase()}</span>}
                    <div><p className="font-semibold text-navy-900">{r.display_name} {r.is_featured && <Badge tone="brand">Destaque</Badge>}</p>
                      <p className="text-xs text-slate-500">{r.profiles?.full_name ?? "—"} · {r.profiles?.email} · {r.plan_name ? `Plano ${r.plan_name}` : "sem plano"}</p></div>
                  </div>
                  <div className="text-right"><Stars value={r.rating} /><p className="mt-1 text-xs text-slate-500">{dateTimeBR(r.created_at)}</p></div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
                {r.status === "rejected" && r.rejection_reason && <p className="mt-2 text-xs text-red-600">Motivo informado: {r.rejection_reason}</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {r.status !== "approved" && <Button size="sm" onClick={() => patch(r, { status: "approved", rejection_reason: null }, "Avaliação aprovada e publicada.")}><Check className="size-4" />Aprovar</Button>}
                  {r.status === "approved" && <Button size="sm" variant="secondary" onClick={() => patch(r, { is_featured: !r.is_featured }, r.is_featured ? "Destaque removido." : "Avaliação destacada.")}>
                    <Sparkles className="size-4" />{r.is_featured ? "Remover destaque" : "Destacar"}</Button>}
                  {r.status !== "rejected" && <Button size="sm" variant="secondary" onClick={() => { setRejecting(r); setReason(""); }}><X className="size-4" />{r.status === "approved" ? "Despublicar" : "Rejeitar"}</Button>}
                  {isAdmin && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setRemoving(r)}><Trash2 className="size-4" />Excluir</Button>}
                </div>
              </article>
            ))}
          </div>
        )}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={rejecting?.status === "approved" ? "Despublicar avaliação" : "Rejeitar avaliação"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setRejecting(null)}>Cancelar</Button><Button variant="danger" onClick={reject}>Confirmar</Button></>}>
        <label className="label" htmlFor="rj-reason">Motivo (opcional, visível para o autor)</label>
        <textarea id="rj-reason" className="input min-h-24" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={remove} danger title="Excluir avaliação"
        message="A avaliação será apagada definitivamente." confirmLabel="Excluir" />
    </>
  );
}
