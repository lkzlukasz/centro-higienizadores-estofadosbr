"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { usePricing, type PriceItem } from "@/components/quotes/use-pricing";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { MODE_LABEL, type PricingMode } from "@/lib/quote-calc";

type Draft = Omit<PriceItem, "id"> & { id?: string; _deleted?: boolean };

export default function PricingPage() {
  const { profile } = useSession();
  const { items, settings, types, loading, error, reload } = usePricing();
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const [cfg, setCfg] = useState<typeof settings>(null);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const rows = draft ?? items;
  const conf = cfg ?? settings;

  const edit = (idx: number, patch: Partial<Draft>) => setDraft(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const addRow = () => setDraft([...rows, { type_key: types[0]?.key ?? "outro", label: "", pricing_mode: "unit", base_price: 0, cushion_price: 0, notes: null, sort_order: rows.length + 1, is_active: true }]);

  async function save() {
    const supabase = createClient();
    const live = rows.filter((r) => !(r as Draft)._deleted);
    if (live.some((r) => !r.label.trim())) return toast.error("Preencha o nome de todos os itens.");
    if (live.some((r) => r.base_price < 0 || r.cushion_price < 0 || Number.isNaN(r.base_price))) return toast.error("Os preços devem ser números positivos.");
    setSaving(true);
    try {
      const deleted = rows.filter((r) => (r as Draft)._deleted && r.id).map((r) => r.id!);
      if (deleted.length) { const { error } = await supabase.from("user_pricing").delete().in("id", deleted); if (error) throw error; }
      const upserts = live.map((r, i) => ({ ...(r.id ? { id: r.id } : {}), type_key: r.type_key, label: r.label.trim(), pricing_mode: r.pricing_mode, base_price: r.base_price, cushion_price: r.cushion_price, notes: r.notes, sort_order: i + 1, is_active: r.is_active }));
      const existing = upserts.filter((u) => "id" in u), fresh = upserts.filter((u) => !("id" in u));
      if (existing.length) { const { error } = await supabase.from("user_pricing").upsert(existing); if (error) throw error; }
      if (fresh.length) { const { error } = await supabase.from("user_pricing").insert(fresh); if (error) throw error; }
      if (conf) {
        const { error } = await supabase.from("user_quote_settings").update({
          travel_included_km: conf.travel_included_km, travel_price_per_km: conf.travel_price_per_km, minimum_visit: conf.minimum_visit,
          quote_validity_days: conf.quote_validity_days, business_name: conf.business_name || null, business_phone: conf.business_phone || null,
          business_document: conf.business_document || null, footer_text: conf.footer_text || null,
        }).eq("user_id", profile.id);
        if (error) throw error;
      }
      toast.success("Tabela de preços salva.");
      setDraft(null); setCfg(null); await reload();
    } catch (e) { toast.error(friendlyError(e)); } finally { setSaving(false); }
  }

  async function reset() {
    const { error } = await createClient().rpc("reset_user_pricing");
    setResetOpen(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Tabela restaurada para o padrão.");
    setDraft(null); await reload();
  }

  const setC = (k: keyof NonNullable<typeof settings>, numeric = false) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    conf && setCfg({ ...conf, [k]: numeric ? Number(e.target.value) : e.target.value });

  if (loading) return <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}</div>;
  return (
    <>
      <PageHeader title="Minha tabela de preços" description="Seus preços são individuais: ajuste à sua região e aos seus custos."
        actions={<>
          <Button variant="secondary" onClick={() => setResetOpen(true)}><RotateCcw className="size-4" />Restaurar padrão</Button>
          <Button onClick={save} loading={saving} disabled={!draft && !cfg}><Save className="size-4" />Salvar</Button>
        </>} />
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}
      <Alert tone="blue">Os valores iniciais são exemplos da Aula 3.6 do curso (referência dez/2026). Refaça as contas com seus custos, como ensinado no Módulo 3.</Alert>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-navy-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Categoria</th><th className="px-2 py-3">Item</th><th className="px-2 py-3">Cobrança</th><th className="px-2 py-3">Preço (R$)</th><th className="px-2 py-3">Almofada (R$)</th><th className="px-2 py-3 text-center">Ativo</th><th /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => (r as Draft)._deleted ? null : (
              <tr key={r.id ?? `n${i}`}>
                <td className="px-4 py-2"><select className="input !py-1.5" value={r.type_key} onChange={(e) => edit(i, { type_key: e.target.value })}>{types.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></td>
                <td className="px-2 py-2"><input className="input !py-1.5" value={r.label} onChange={(e) => edit(i, { label: e.target.value })} /></td>
                <td className="px-2 py-2"><select className="input !py-1.5" value={r.pricing_mode} onChange={(e) => edit(i, { pricing_mode: e.target.value as PricingMode })}>{Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                <td className="px-2 py-2"><input type="number" min={0} step="0.01" className="input !w-28 !py-1.5" value={r.base_price} onChange={(e) => edit(i, { base_price: Number(e.target.value) })} /></td>
                <td className="px-2 py-2"><input type="number" min={0} step="0.01" className="input !w-24 !py-1.5" value={r.cushion_price} onChange={(e) => edit(i, { cushion_price: Number(e.target.value) })} /></td>
                <td className="px-2 py-2 text-center"><input type="checkbox" className="size-4 accent-brand-500" checked={r.is_active} onChange={(e) => edit(i, { is_active: e.target.checked })} /></td>
                <td className="px-2 py-2"><button className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Remover" onClick={() => edit(i, { _deleted: true })}><Trash2 className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-slate-100 p-3"><Button variant="ghost" size="sm" onClick={addRow}><Plus className="size-4" />Adicionar item</Button></div>
      </div>

      {conf && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="card space-y-4 p-6">
            <h2 className="font-bold text-navy-900">Deslocamento e regras</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Km rodados inclusos (ida e volta)</label><input type="number" min={0} className="input" value={conf.travel_included_km} onChange={setC("travel_included_km", true)} /></div>
              <div><label className="label">Preço por km excedente (R$)</label><input type="number" min={0} step="0.01" className="input" value={conf.travel_price_per_km} onChange={setC("travel_price_per_km", true)} /></div>
              <div><label className="label">Taxa mínima por visita (R$)</label><input type="number" min={0} step="0.01" className="input" value={conf.minimum_visit} onChange={setC("minimum_visit", true)} /></div>
              <div><label className="label">Validade do orçamento (dias)</label><input type="number" min={1} className="input" value={conf.quote_validity_days} onChange={setC("quote_validity_days", true)} /></div>
            </div>
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-bold text-navy-900">Dados no PDF do orçamento</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Nome da empresa</label><input className="input" value={conf.business_name ?? ""} onChange={setC("business_name")} /></div>
              <div><label className="label">WhatsApp</label><input className="input" value={conf.business_phone ?? ""} onChange={setC("business_phone")} /></div>
              <div className="sm:col-span-2"><label className="label">CNPJ / CPF (opcional)</label><input className="input" value={conf.business_document ?? ""} onChange={setC("business_document")} /></div>
              <div className="sm:col-span-2"><label className="label">Texto de rodapé</label><textarea rows={2} className="input" placeholder="Ex.: Pagamento via Pix ou cartão. Secagem de 6 a 8 horas." value={conf.footer_text ?? ""} onChange={setC("footer_text")} /></div>
            </div>
          </section>
        </div>
      )}
      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} onConfirm={reset} title="Restaurar tabela padrão"
        message="Sua tabela será substituída pelos preços padrão definidos pela plataforma. Orçamentos já salvos não mudam." confirmLabel="Restaurar" />
    </>
  );
}
