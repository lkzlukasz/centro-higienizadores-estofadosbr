"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquareQuote, Star, Trash2 } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { ReviewCard, Stars, type PublicReview } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR } from "@/lib/format";
import { cn } from "@/lib/cn";

interface MyReview { id: string; rating: number; body: string; display_name: string; status: "pending" | "approved" | "rejected"; rejection_reason: string | null; created_at: string }
const STATUS = { pending: { label: "Em análise", tone: "amber" }, approved: { label: "Publicada", tone: "green" }, rejected: { label: "Não aprovada", tone: "red" } } as const;

export default function ReviewsPage() {
  const { has, flag, isStaff, profile } = useSession();
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [mine, setMine] = useState<MyReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [writing, setWriting] = useState(false);
  const [removing, setRemoving] = useState<MyReview | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [pub, own] = await Promise.all([
      supabase.rpc("list_public_reviews", { p_limit: 100 }),
      supabase.from("reviews").select("id, rating, body, display_name, status, rejection_reason, created_at").eq("user_id", profile.id).order("created_at", { ascending: false }),
    ]);
    if (pub.error) toast.error(friendlyError(pub.error));
    setReviews((pub.data as PublicReview[]) ?? []); setMine((own.data as MyReview[]) ?? []); setLoading(false);
  }, [profile.id]);
  useEffect(() => { load(); }, [load]);

  async function remove() {
    if (!removing) return;
    const { error } = await createClient().from("reviews").delete().eq("id", removing.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Avaliação excluída."); setRemoving(null); load();
  }

  if (!flag("reviews_enabled") && !isStaff) {
    return <div className="card"><EmptyState icon={MessageSquareQuote} title="Avaliações indisponíveis no momento" /></div>;
  }
  const canSubmit = has("feature.review_submit");
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const hasPending = mine.some((r) => r.status === "pending");

  return (
    <>
      <PageHeader title="Avaliações" description="Depoimentos reais de profissionais que usam a plataforma. Toda avaliação é revisada antes de ser publicada."
        actions={canSubmit ? <Button onClick={() => setWriting(true)} disabled={hasPending}><Star className="size-4" />Avaliar a plataforma</Button> : undefined} />

      {!canSubmit && (
        <Alert tone="blue">O envio de avaliações é exclusivo para assinantes de planos pagos. <Link href="/planos" className="font-semibold underline">Conheça os planos</Link>.</Alert>
      )}
      {hasPending && <Alert tone="amber">Sua avaliação está em análise. Você poderá enviar outra depois da revisão.</Alert>}

      {mine.length > 0 && (
        <section className="card mt-5 p-5">
          <h2 className="font-semibold text-navy-900">Minhas avaliações</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {mine.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                    <span className="text-xs text-slate-500">{dateBR(r.created_at)}</span></div>
                  <p className="mt-1 line-clamp-3 text-sm text-slate-600">{r.body}</p>
                  {r.status === "rejected" && r.rejection_reason && <p className="mt-1 text-xs text-red-600">Motivo: {r.rejection_reason}</p>}
                </div>
                <Button size="sm" variant="ghost" onClick={() => setRemoving(r)} aria-label="Excluir avaliação"><Trash2 className="size-4" /></Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-bold text-navy-900">O que dizem os profissionais</h2>
          {reviews.length > 0 && <p className="flex items-center gap-2 text-sm text-slate-600"><Stars value={Math.round(avg)} />{avg.toFixed(1).replace(".", ",")} de 5 · {reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"}</p>}
        </div>
        {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-48" />)}</div>
          : reviews.length === 0 ? <div className="card"><EmptyState icon={MessageSquareQuote} title="Ainda não há avaliações publicadas" description="Os primeiros depoimentos aparecerão aqui depois de aprovados." /></div>
          : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</div>}
      </section>

      <ReviewForm open={writing} onClose={() => setWriting(false)} defaultName={profile.full_name ?? ""} hasPhoto={!!profile.avatar_url}
        onSaved={() => { setWriting(false); load(); }} />
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={remove} danger title="Excluir avaliação"
        message="A avaliação será removida e deixará de aparecer na plataforma." confirmLabel="Excluir" />
    </>
  );
}

function ReviewForm({ open, onClose, onSaved, defaultName, hasPhoto }: { open: boolean; onClose: () => void; onSaved: () => void; defaultName: string; hasPhoto: boolean }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [name, setName] = useState(defaultName);
  const [showPhoto, setShowPhoto] = useState(false);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setRating(5); setBody(""); setName(defaultName); setShowPhoto(false); setConsent(false); } }, [open, defaultName]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (body.trim().length < 20) return toast.error("Escreva pelo menos 20 caracteres.");
    if (name.trim().length < 2) return toast.error("Informe o nome que será exibido.");
    if (!consent) return toast.error("Autorize a publicação para enviar.");
    setSaving(true);
    const { error } = await createClient().from("reviews").insert({ rating, body: body.trim(), display_name: name.trim(), show_photo: showPhoto, consent });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Obrigado! Sua avaliação foi enviada para análise."); onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title="Avaliar a plataforma"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="review-form" loading={saving}>Enviar avaliação</Button></>}>
      <form id="review-form" onSubmit={submit} className="space-y-4">
        <fieldset><legend className="label">Sua nota</legend>
          <div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i} estrela${i > 1 ? "s" : ""}`} aria-pressed={rating === i}>
              <Star className={cn("size-8 transition", i <= rating ? "fill-brand-500 text-brand-500" : "text-slate-300 hover:text-brand-300")} /></button>
          ))}</div></fieldset>
        <div><label className="label" htmlFor="rv-body">Depoimento</label>
          <textarea id="rv-body" className="input min-h-32" maxLength={1500} value={body} onChange={(e) => setBody(e.target.value)}
            placeholder="Conte como a plataforma ajudou no seu trabalho." />
          <p className="mt-1 text-right text-xs text-slate-400">{body.trim().length}/1500 (mínimo 20)</p></div>
        <div><label className="label" htmlFor="rv-name">Nome exibido</label>
          <input id="rv-name" className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Ana S., Campinas" /></div>
        <label className={cn("flex items-start gap-2 text-sm", hasPhoto ? "text-slate-700" : "text-slate-400")}>
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={showPhoto} disabled={!hasPhoto} onChange={(e) => setShowPhoto(e.target.checked)} />
          <span>Exibir minha foto de perfil{!hasPhoto && " (adicione uma foto em Minha conta)"}</span></label>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Autorizo a publicação deste depoimento, com o nome indicado, nas páginas da plataforma. Posso excluir a avaliação a qualquer momento.</span></label>
      </form>
    </Modal>
  );
}
