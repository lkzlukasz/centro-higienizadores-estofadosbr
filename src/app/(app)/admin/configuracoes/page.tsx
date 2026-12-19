"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { MODE_LABEL, type PricingMode } from "@/lib/quote-calc";
import { cn } from "@/lib/cn";

type Json = Record<string, unknown>;
interface UType { key: string; label: string; sort_order: number; is_active: boolean }
interface PDefault { id?: string; type_key: string; label: string; pricing_mode: PricingMode; base_price: number | string; cushion_price: number | string; notes: string | null; sort_order: number; is_active: boolean; _dirty?: boolean }

const SECTIONS = [["flags", "Funcionalidades"], ["brand", "Marca e contato"], ["quotes", "Orçamentos"], ["prices", "Preços-base"], ["texts", "Textos e pagamentos"]] as const;
const FLAGS: [string, string, string][] = [
  ["signup_enabled", "Novos cadastros", "Permite que novas pessoas criem conta pela página de cadastro."],
  ["mentorships_enabled", "Mentorias", "Mostra a área de mentorias no menu dos usuários."],
  ["products_enabled", "Produtos e equipamentos", "Mostra a vitrine de recomendações."],
  ["reviews_enabled", "Avaliações", "Mostra a área de avaliações e depoimentos."],
];

export default function AdminSettings() {
  const [tab, setTab] = useState<(typeof SECTIONS)[number][0]>("flags");
  const [settings, setSettings] = useState<Record<string, Json>>({});
  const [types, setTypes] = useState<UType[]>([]);
  const [prices, setPrices] = useState<PDefault[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const [del, setDel] = useState<PDefault | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [s, t, p] = await Promise.all([
      supabase.from("app_settings").select("key,value"),
      supabase.from("upholstery_types").select("*").order("sort_order"),
      supabase.from("pricing_defaults").select("*").order("sort_order"),
    ]);
    if (s.error) toast.error(friendlyError(s.error));
    setSettings(Object.fromEntries((s.data ?? []).map((r) => [r.key, r.value as Json])));
    setTypes((t.data as UType[]) ?? []); setPrices((p.data as PDefault[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const get = (key: string) => settings[key] ?? {};
  const set = (key: string, field: string, value: unknown) => setSettings((s) => ({ ...s, [key]: { ...(s[key] ?? {}), [field]: value } }));

  async function saveSetting(key: string, isPublic: boolean, validate?: (v: Json) => string | null) {
    const value = get(key);
    const err = validate?.(value); if (err) return toast.error(err);
    setSaving(key);
    const { error } = await createClient().from("app_settings").upsert({ key, value, is_public: isPublic });
    setSaving(null);
    if (error) return toast.error(friendlyError(error));
    toast.success("Configuração salva.");
  }

  async function savePrices() {
    const dirty = prices.filter((p) => p._dirty);
    for (const p of dirty) {
      if (!p.label.trim()) return toast.error("Todo preço precisa de um nome.");
      if (!(Number(p.base_price) >= 0) || !(Number(p.cushion_price) >= 0) || p.base_price === "") return toast.error(`Valor inválido em "${p.label}".`);
    }
    setSaving("prices");
    const supabase = createClient();
    for (const p of dirty) {
      const row = { type_key: p.type_key, label: p.label.trim(), pricing_mode: p.pricing_mode, base_price: Number(p.base_price), cushion_price: Number(p.cushion_price || 0), notes: p.notes || null, sort_order: p.sort_order, is_active: p.is_active };
      const { error } = p.id ? await supabase.from("pricing_defaults").update(row).eq("id", p.id) : await supabase.from("pricing_defaults").insert(row);
      if (error) { setSaving(null); return toast.error(friendlyError(error)); }
    }
    setSaving(null);
    toast.success(dirty.length ? "Tabela de preços-base salva." : "Nada para salvar."); load();
  }
  const editPrice = (i: number, change: Partial<PDefault>) => setPrices((l) => l.map((p, j) => (j === i ? { ...p, ...change, _dirty: true } : p)));
  async function removePrice() {
    const p = del!; setDel(null);
    if (p.id) { const { error } = await createClient().from("pricing_defaults").delete().eq("id", p.id); if (error) return toast.error(friendlyError(error)); }
    setPrices((l) => l.filter((x) => x !== p)); toast.success("Preço removido.");
  }
  async function saveType(t: UType, change: Partial<UType>) {
    const { error } = await createClient().from("upholstery_types").update(change).eq("key", t.key);
    if (error) return toast.error(friendlyError(error));
    setTypes((l) => l.map((x) => (x.key === t.key ? { ...x, ...change } : x)));
  }

  const saveBtn = (key: string, isPublic: boolean, validate?: (v: Json) => string | null) => (
    <div className="flex justify-end border-t border-slate-100 pt-4"><Button onClick={() => saveSetting(key, isPublic, validate)} loading={saving === key}><Save className="size-4" />Salvar</Button></div>);
  const num = (v: unknown) => (v === null || v === undefined ? "" : String(v));

  return (
    <>
      <PageHeader title="Configurações da plataforma" description="Ajuste funcionalidades, marca, regras da calculadora e textos sem mexer no código." />
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {SECTIONS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold", tab === k ? "bg-navy-800 text-white" : "text-slate-600")}>{l}</button>)}
      </div>

      {tab === "flags" && (
        <div className="card space-y-1 p-5">
          {FLAGS.map(([k, label, desc]) => (
            <label key={k} className="flex cursor-pointer items-center gap-4 rounded-xl px-2 py-3 hover:bg-slate-50">
              <div className="flex-1"><p className="font-semibold text-navy-900">{label}</p><p className="text-sm text-slate-500">{desc}</p></div>
              <input type="checkbox" className="peer sr-only" checked={get("feature_flags")[k] !== false} onChange={(e) => set("feature_flags", k, e.target.checked)} />
              <span className="relative h-6 w-11 rounded-full bg-slate-300 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-brand-500 peer-checked:after:translate-x-5" />
            </label>))}
          <p className="px-2 pt-2 text-xs text-slate-500">Os módulos de cada plano (o que o gratuito e o pago acessam) são definidos em <b>Planos e limites</b>. Aqui você liga ou desliga a funcionalidade para todos.</p>
          {saveBtn("feature_flags", true)}
        </div>)}

      {tab === "brand" && (
        <div className="card grid gap-4 p-5 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="label">Nome oficial</span><input className="input" value={String(get("branding").name ?? "")} onChange={(e) => set("branding", "name", e.target.value)} /></label>
          <label><span className="label">Nome curto</span><input className="input" value={String(get("branding").short_name ?? "")} onChange={(e) => set("branding", "short_name", e.target.value)} /></label>
          <label><span className="label">Selo</span><input className="input" value={String(get("branding").seal ?? "")} onChange={(e) => set("branding", "seal", e.target.value)} /></label>
          <label><span className="label">E-mail de contato</span><input className="input" type="email" value={String(get("branding").support_email ?? "")} onChange={(e) => set("branding", "support_email", e.target.value || null)} /></label>
          <label><span className="label">WhatsApp de atendimento</span><input className="input" placeholder="(00) 00000-0000" value={String(get("branding").whatsapp ?? "")} onChange={(e) => set("branding", "whatsapp", e.target.value || null)} /></label>
          <div className="sm:col-span-2">{saveBtn("branding", true, (v) => !String(v.name ?? "").trim() ? "Informe o nome oficial." : v.support_email && !/^\S+@\S+\.\S+$/.test(String(v.support_email)) ? "E-mail inválido." : null)}</div>
        </div>)}

      {tab === "quotes" && (
        <div className="card space-y-4 p-5">
          <Alert tone="blue">Valores iniciais aplicados a cada novo usuário. Cada profissional pode ajustar depois os próprios valores na calculadora.</Alert>
          <div className="grid gap-4 sm:grid-cols-2">
            {([["travel_included_km", "Km incluídos sem taxa de deslocamento", "1"], ["travel_price_per_km", "Valor por km excedente (R$)", "0.01"], ["minimum_visit", "Valor mínimo por visita (R$)", "0.01"], ["quote_validity_days", "Validade do orçamento (dias)", "1"]] as const).map(([k, l, step]) => (
              <label key={k}><span className="label">{l}</span><input className="input" type="number" min={0} step={step} value={num(get("quote_defaults")[k])} onChange={(e) => set("quote_defaults", k, e.target.value === "" ? null : Number(e.target.value))} /></label>))}
          </div>
          {saveBtn("quote_defaults", false, (v) => Object.values(v).some((x) => x === null || Number(x) < 0) ? "Preencha todos os campos com valores positivos." : null)}
        </div>)}

      {tab === "prices" && (
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="mb-1 font-bold text-navy-900">Tipos de estofado</h3>
            <p className="mb-3 text-sm text-slate-500">Categorias exibidas na calculadora. Desative as que não quiser oferecer.</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {types.map((t) => (
                <div key={t.key} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  <input className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none" defaultValue={t.label} aria-label={`Nome de ${t.key}`}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== t.label && saveType(t, { label: e.target.value.trim() })} />
                  <input type="checkbox" className="size-4 accent-brand-500" checked={t.is_active} onChange={(e) => saveType(t, { is_active: e.target.checked })} aria-label="Ativo" />
                </div>))}
            </div>
          </div>
          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4">
              <div><h3 className="font-bold text-navy-900">Tabela de preços-base</h3><p className="text-sm text-slate-500">Preços sugeridos copiados para cada novo usuário (que pode restaurar esta tabela a qualquer momento).</p></div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setPrices((l) => [...l, { type_key: types[0]?.key ?? "outro", label: "", pricing_mode: "unit", base_price: "", cushion_price: 0, notes: null, sort_order: l.length + 1, is_active: true, _dirty: true }])}><Plus className="size-4" />Adicionar</Button>
                <Button size="sm" onClick={savePrices} loading={saving === "prices"}><Save className="size-4" />Salvar alterações</Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-wider text-slate-400"><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Item</th><th className="px-3 py-2">Cobrança</th><th className="px-3 py-2">Preço (R$)</th><th className="px-3 py-2">Almofada (R$)</th><th className="px-3 py-2">Ativo</th><th /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {prices.map((p, i) => (
                    <tr key={p.id ?? `new-${i}`} className={cn(p._dirty && "bg-brand-50/40")}>
                      <td className="px-3 py-2"><select className="input py-1.5" value={p.type_key} onChange={(e) => editPrice(i, { type_key: e.target.value })}>{types.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></td>
                      <td className="px-3 py-2"><input className="input py-1.5" value={p.label} onChange={(e) => editPrice(i, { label: e.target.value })} /></td>
                      <td className="px-3 py-2"><select className="input py-1.5" value={p.pricing_mode} onChange={(e) => editPrice(i, { pricing_mode: e.target.value as PricingMode })}>{(Object.keys(MODE_LABEL) as PricingMode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}</select></td>
                      <td className="px-3 py-2"><input className="input w-28 py-1.5" type="number" min={0} step="0.01" value={p.base_price} onChange={(e) => editPrice(i, { base_price: e.target.value })} /></td>
                      <td className="px-3 py-2"><input className="input w-28 py-1.5" type="number" min={0} step="0.01" value={p.cushion_price} onChange={(e) => editPrice(i, { cushion_price: e.target.value })} /></td>
                      <td className="px-3 py-2"><input type="checkbox" className="size-4 accent-brand-500" checked={p.is_active} onChange={(e) => editPrice(i, { is_active: e.target.checked })} /></td>
                      <td className="px-3 py-2"><button onClick={() => setDel(p)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50" aria-label="Remover"><Trash2 className="size-4" /></button></td>
                    </tr>))}
                </tbody>
              </table>
            </div>
          </div>
        </div>)}

      {tab === "texts" && (
        <div className="space-y-4">
          <div className="card space-y-3 p-5">
            <h3 className="font-bold text-navy-900">Aviso da vitrine de produtos</h3>
            <textarea className="input min-h-24" value={String(get("product_disclaimer").text ?? "")} onChange={(e) => set("product_disclaimer", "text", e.target.value)} />
            {saveBtn("product_disclaimer", true, (v) => String(v.text ?? "").trim().length < 20 ? "Mantenha um aviso claro de que os produtos são de terceiros." : null)}
          </div>
          <div className="card space-y-3 p-5">
            <h3 className="font-bold text-navy-900">Assinatura do plano pago</h3>
            <Alert tone="amber">Nenhum gateway de pagamento está configurado. Enquanto isso, a página de planos mostra esta mensagem e a liberação é feita manualmente em <b>Usuários</b>.</Alert>
            <label><span className="label">Mensagem exibida para quem quer assinar</span>
              <textarea className="input min-h-20" value={String(get("payments").contact_message ?? "")} onChange={(e) => set("payments", "contact_message", e.target.value)} /></label>
            {saveBtn("payments", true)}
          </div>
        </div>)}

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={removePrice} danger title="Remover preço-base" confirmLabel="Remover"
        message={<>Remover <b>{del?.label || "este item"}</b> da tabela padrão? Usuários que já copiaram a tabela não são afetados.</>} />
    </>
  );
}
