"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, EyeOff, MessageCircleQuestion, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { cn } from "@/lib/cn";

type Faq = { id: string; question: string; answer: string; sort_order: number; is_active: boolean };
type Draft = Partial<Faq>;

const Q_MAX = 200;
const A_MAX = 2000;

/** Dúvidas frequentes do assistente: criar, editar, reordenar, ativar e excluir. */
export default function AdminAssistant() {
  const [items, setItems] = useState<Faq[] | null>(null);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Faq | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("faq_items").select("*").order("sort_order").order("created_at");
    if (error) toast.error(friendlyError(error));
    setItems((data as Faq[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!edit) return;
    const question = edit.question?.trim() ?? "";
    const answer = edit.answer?.trim() ?? "";
    if (question.length < 3) return toast.error("Escreva a pergunta.");
    if (answer.length < 3) return toast.error("Escreva a resposta.");
    setSaving(true);
    const supabase = createClient();
    const payload = { question: question.slice(0, Q_MAX), answer: answer.slice(0, A_MAX), is_active: edit.is_active ?? true };
    const { error } = edit.id
      ? await supabase.from("faq_items").update(payload).eq("id", edit.id)
      : await supabase.from("faq_items").insert({ ...payload, sort_order: (items?.at(-1)?.sort_order ?? 0) + 1 });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success(edit.id ? "Dúvida atualizada." : "Dúvida adicionada.");
    setEdit(null);
    load();
  }

  async function move(index: number, dir: -1 | 1) {
    if (!items) return;
    const a = items[index], b = items[index + dir];
    if (!a || !b) return;
    const supabase = createClient();
    // Ordens iguais (ex.: itens criados juntos) ganham posições distintas antes da troca.
    const aOrder = b.sort_order === a.sort_order ? a.sort_order + dir : b.sort_order;
    const [r1, r2] = await Promise.all([
      supabase.from("faq_items").update({ sort_order: aOrder }).eq("id", a.id),
      supabase.from("faq_items").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    const error = r1.error ?? r2.error;
    if (error) toast.error(friendlyError(error));
    load();
  }

  async function toggle(f: Faq) {
    const { error } = await createClient().from("faq_items").update({ is_active: !f.is_active }).eq("id", f.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(f.is_active ? "Dúvida escondida do assistente." : "Dúvida visível no assistente.");
    load();
  }

  async function remove() {
    if (!del) return;
    setDeleting(true);
    const { error } = await createClient().from("faq_items").delete().eq("id", del.id);
    setDeleting(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Dúvida excluída.");
    setDel(null);
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Assistente" description="Dúvidas frequentes que aparecem no botão do assistente, no canto da tela."
        actions={<Button onClick={() => setEdit({ is_active: true })}><Plus className="size-4" />Nova dúvida</Button>} />
      <Alert tone="blue">
        As respostas aceitam **negrito** e listas. Os limites de perguntas à IA ficam em{" "}
        <Link href="/admin/planos" className="font-semibold underline">Planos e limites</Link>.
      </Alert>

      {items === null ? null : items.length === 0 ? (
        <EmptyState icon={MessageCircleQuestion} title="Nenhuma dúvida cadastrada" description="Cadastre as perguntas que seus alunos mais fazem."
          action={<Button onClick={() => setEdit({ is_active: true })}><Plus className="size-4" />Nova dúvida</Button>} />
      ) : (
        <ul className="space-y-2">
          {items.map((f, i) => (
            <li key={f.id} className={cn("flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200", !f.is_active && "opacity-60")}>
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir" className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowUp className="size-4" /></button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Descer" className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"><ArrowDown className="size-4" /></button>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-900">{f.question}</p>
                  {!f.is_active && <Badge>Escondida</Badge>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{f.answer}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => toggle(f)} title={f.is_active ? "Esconder" : "Mostrar"} aria-label={f.is_active ? "Esconder" : "Mostrar"} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                  {f.is_active ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
                <button onClick={() => setEdit(f)} title="Editar" aria-label="Editar" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil className="size-4" /></button>
                <button onClick={() => setDel(f)} title="Excluir" aria-label="Excluir" className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar dúvida" : "Nova dúvida"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
        {edit && (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Pergunta</span>
              <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                value={edit.question ?? ""} maxLength={Q_MAX} onChange={(e) => setEdit({ ...edit, question: e.target.value })} />
              <span className="mt-1 block text-right text-xs text-slate-400">{(edit.question ?? "").length}/{Q_MAX}</span>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Resposta</span>
              <textarea className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none" rows={7}
                value={edit.answer ?? ""} maxLength={A_MAX} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} />
              <span className="mt-1 block text-right text-xs text-slate-400">{(edit.answer ?? "").length}/{A_MAX}</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={edit.is_active ?? true} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} />
              Mostrar no assistente
            </label>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={deleting} danger
        title="Excluir dúvida" message={`Excluir "${del?.question ?? ""}"? Ela some do assistente.`} confirmLabel="Excluir" />
    </div>
  );
}
