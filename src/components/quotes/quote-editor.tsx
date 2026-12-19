"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft, Check, FileDown, Lock, MessageCircle, Plus, Save, ThumbsDown, Trash2, UserPlus, Wrench, X,
} from "lucide-react";
import { ClientFormModal, type Client } from "./client-form";
import { usePricing } from "./use-pricing";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { money, toISODate } from "@/lib/format";
import { lineTotal, MODE_LABEL, QUOTE_STATUS, quoteTotals, travelFeeFromKm, type PricingMode, type QuoteItemInput } from "@/lib/quote-calc";
import { buildQuotePdf, whatsappLink, whatsappText, type QuoteForShare } from "@/lib/quote-share";

type Item = QuoteItemInput & { key: string };
let seq = 0;
const newKey = () => `i${++seq}`;

interface QuoteRow {
  id: string; number: number; client_id: string | null; client_name: string; client_phone: string | null; client_address: string | null;
  status: string; quote_date: string; valid_until: string | null; subtotal: number; discount_type: "value" | "percent"; discount_value: number;
  discount_amount: number; travel_km: number | null; travel_fee: number; total: number; notes: string | null;
}

export function QuoteEditor({ id }: { id?: string }) {
  const router = useRouter();
  const { has, profile } = useSession();
  const pricing = usePricing();
  const [clients, setClients] = useState<Client[]>([]);
  const [saved, setSaved] = useState<QuoteRow | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(!id);

  // formulário
  const [clientId, setClientId] = useState("");
  const [client, setClient] = useState({ name: "", phone: "", address: "" });
  const [items, setItems] = useState<Item[]>([]);
  const [discountType, setDiscountType] = useState<"value" | "percent">("value");
  const [discountValue, setDiscountValue] = useState(0);
  const [travelMode, setTravelMode] = useState<"km" | "manual">("km");
  const [travelKm, setTravelKm] = useState<number | "">("");
  const [travelManual, setTravelManual] = useState(0);
  const [quoteDate, setQuoteDate] = useState(toISODate(new Date()));
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");

  const [clientModal, setClientModal] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const settings = pricing.settings;
  const travelFee = travelMode === "km"
    ? (settings && travelKm !== "" ? travelFeeFromKm(Number(travelKm), settings.travel_included_km, settings.travel_price_per_km) : 0)
    : travelManual;
  const totals = useMemo(() => quoteTotals(items, discountType, discountValue, travelFee), [items, discountType, discountValue, travelFee]);
  const locked = saved?.status === "converted";

  // dados iniciais
  useEffect(() => {
    createClient().from("clients").select("*").order("name").then(({ data }) => setClients((data as Client[]) ?? []));
  }, []);

  const loadQuote = useCallback(async () => {
    if (!id) return;
    const supabase = createClient();
    const [q, it] = await Promise.all([
      supabase.from("quotes").select("*").eq("id", id).single(),
      supabase.from("quote_items").select("*").eq("quote_id", id).order("sort_order"),
    ]);
    if (q.error) { toast.error("Orçamento não encontrado."); router.replace("/orcamentos"); return; }
    const row = q.data as QuoteRow;
    setSaved(row);
    setClientId(row.client_id ?? "");
    setClient({ name: row.client_name, phone: row.client_phone ?? "", address: row.client_address ?? "" });
    setItems(((it.data ?? []) as (QuoteItemInput & { id: string })[]).map((i) => ({
      key: newKey(), type_key: i.type_key, description: i.description, pricing_mode: i.pricing_mode, quantity: Number(i.quantity),
      size_label: i.size_label, seats: i.seats, width_m: i.width_m ? Number(i.width_m) : null, length_m: i.length_m ? Number(i.length_m) : null,
      cushions: i.cushions, unit_price: Number(i.unit_price), cushion_price: Number(i.cushion_price),
    })));
    setDiscountType(row.discount_type); setDiscountValue(Number(row.discount_value));
    if (row.travel_km != null) { setTravelMode("km"); setTravelKm(Number(row.travel_km)); } else { setTravelMode("manual"); setTravelManual(Number(row.travel_fee)); }
    setQuoteDate(row.quote_date); setValidUntil(row.valid_until ?? ""); setNotes(row.notes ?? "");
    setDirty(false); setLoading(false);
  }, [id, router]);
  useEffect(() => { loadQuote(); }, [loadQuote]);

  useEffect(() => {
    if (!id && settings && !validUntil) {
      const d = new Date(); d.setDate(d.getDate() + settings.quote_validity_days); setValidUntil(toISODate(d));
    }
  }, [id, settings, validUntil]);

  const touch = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true); };

  function pickClient(cid: string) {
    setClientId(cid); setDirty(true);
    const c = clients.find((x) => x.id === cid);
    if (c) setClient({ name: c.name, phone: c.phone ?? "", address: [c.address, c.city].filter(Boolean).join(" - ") });
  }

  function addFromPrice(priceId: string) {
    const p = pricing.items.find((x) => x.id === priceId);
    if (!p) return;
    setItems((list) => [...list, {
      key: newKey(), type_key: p.type_key, description: p.label, pricing_mode: p.pricing_mode, quantity: 1, size_label: null,
      seats: p.pricing_mode === "seat" ? 3 : null, width_m: p.pricing_mode === "m2" ? 1 : null, length_m: p.pricing_mode === "m2" ? 1 : null,
      cushions: 0, unit_price: p.base_price, cushion_price: p.cushion_price,
    }]);
    setDirty(true);
  }
  function addBlank() {
    setItems((list) => [...list, { key: newKey(), type_key: "outro", description: "", pricing_mode: "unit", quantity: 1, seats: null, width_m: null, length_m: null, cushions: 0, unit_price: 0, cushion_price: 0 }]);
    setDirty(true);
  }
  const updateItem = (key: string, patch: Partial<Item>) => { setItems((l) => l.map((i) => (i.key === key ? { ...i, ...patch } : i))); setDirty(true); };
  const removeItem = (key: string) => { setItems((l) => l.filter((i) => i.key !== key)); setDirty(true); };

  function validate() {
    if (!client.name.trim()) return "Informe o nome do cliente.";
    if (!items.length) return "Adicione pelo menos um item.";
    for (const i of items) {
      if (!i.description.trim()) return "Preencha a descrição de todos os itens.";
      if (!(i.quantity > 0)) return `Quantidade inválida em "${i.description}".`;
      if (i.pricing_mode === "m2" && !(Number(i.width_m) > 0 && Number(i.length_m) > 0)) return `Informe largura e comprimento de "${i.description}".`;
      if (i.pricing_mode === "seat" && !(Number(i.seats) > 0)) return `Informe o número de lugares de "${i.description}".`;
      if (i.unit_price < 0) return "Os valores não podem ser negativos.";
    }
    if (discountType === "percent" && discountValue > 100) return "O desconto não pode passar de 100%.";
    return null;
  }

  async function save(nextStatus?: string): Promise<string | null> {
    const err = validate();
    if (err) { toast.error(err); return null; }
    setSaving(true);
    const { data, error } = await createClient().rpc("save_quote", {
      p_quote: {
        id: saved?.id ?? "", client_id: clientId, client_name: client.name, client_phone: client.phone, client_address: client.address,
        status: nextStatus ?? saved?.status ?? "draft", quote_date: quoteDate, valid_until: validUntil,
        discount_type: discountType, discount_value: discountValue,
        travel_km: travelMode === "km" && travelKm !== "" ? travelKm : "", travel_fee: travelFee, notes,
      },
      p_items: items.map((i) => { const { key, ...rest } = i; void key; return rest; }),
    });
    setSaving(false);
    if (error) { toast.error(friendlyError(error)); return null; }
    toast.success("Orçamento salvo.");
    setDirty(false);
    if (!saved) { router.replace(`/orcamentos/${data}`); return data as string; }
    await loadQuote();
    return data as string;
  }

  async function setStatus(status: string) {
    if (dirty) { await save(status); return; }
    const { error } = await createClient().from("quotes").update({ status }).eq("id", saved!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(`Orçamento marcado como ${QUOTE_STATUS[status].label.toLowerCase()}.`);
    loadQuote();
  }

  async function shareData(): Promise<QuoteForShare | null> {
    if (!saved || dirty) { toast.info("Salve o orçamento antes de compartilhar."); return null; }
    const { data } = await createClient().from("quote_items").select("*").eq("quote_id", saved.id).order("sort_order");
    return { ...saved, items: (data ?? []) as QuoteForShare["items"] };
  }
  const business = () => ({
    name: settings?.business_name || profile.business_name || profile.full_name || "Orçamento",
    phone: settings?.business_phone || profile.phone, document: settings?.business_document, footer: settings?.footer_text,
  });
  async function downloadPdf() {
    const q = await shareData(); if (!q) return;
    buildQuotePdf(q, business()).save(`orcamento-${q.number}-${q.client_name.replace(/\W+/g, "-").toLowerCase()}.pdf`);
    if (saved?.status === "draft") setStatus("sent");
  }
  async function sendWhatsapp() {
    const q = await shareData(); if (!q) return;
    window.open(whatsappLink(q.client_phone, whatsappText(q, business())), "_blank", "noopener");
    if (saved?.status === "draft") setStatus("sent");
  }
  async function remove() {
    const { error } = await createClient().from("quotes").delete().eq("id", saved!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Orçamento excluído."); router.replace("/orcamentos");
  }

  if (loading || pricing.loading) return <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}</div>;

  const belowMinimum = settings && totals.total > 0 && totals.total < settings.minimum_visit;

  return (
    <>
      <PageHeader
        title={saved ? `Orçamento nº ${saved.number}` : "Novo orçamento"}
        description={saved ? undefined : "Escolha os itens da sua tabela de preços. O total é calculado automaticamente."}
        actions={<Link href="/orcamentos"><Button variant="ghost"><ArrowLeft className="size-4" />Voltar</Button></Link>} />

      {saved && (
        <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
          <Badge tone={QUOTE_STATUS[saved.status].tone}>{QUOTE_STATUS[saved.status].label}</Badge>
          <div className="flex-1" />
          {has("feature.quote_pdf") ? <Button size="sm" variant="secondary" onClick={downloadPdf}><FileDown className="size-4" />PDF</Button>
            : <Link href="/planos"><Button size="sm" variant="secondary"><Lock className="size-3.5" />PDF</Button></Link>}
          {has("feature.quote_whatsapp") ? <Button size="sm" variant="secondary" onClick={sendWhatsapp}><MessageCircle className="size-4 text-emerald-600" />WhatsApp</Button>
            : <Link href="/planos"><Button size="sm" variant="secondary"><Lock className="size-3.5" />WhatsApp</Button></Link>}
          {!locked && saved.status !== "approved" && <Button size="sm" variant="secondary" onClick={() => setStatus("approved")}><Check className="size-4 text-emerald-600" />Aprovado</Button>}
          {!locked && saved.status !== "rejected" && <Button size="sm" variant="secondary" onClick={() => setStatus("rejected")}><ThumbsDown className="size-4 text-rose-600" />Recusado</Button>}
          {saved.status === "approved" && <Button size="sm" onClick={() => (dirty ? toast.info("Salve as alterações primeiro.") : setConvertOpen(true))}><Wrench className="size-4" />Transformar em serviço</Button>}
          {locked && <Link href="/servicos"><Button size="sm" variant="navy"><Wrench className="size-4" />Ver serviço</Button></Link>}
          {!locked && <Button size="sm" variant="ghost" onClick={() => setDeleteOpen(true)} title="Excluir"><Trash2 className="size-4 text-rose-600" /></Button>}
        </div>
      )}
      {locked && <div className="mb-4"><Alert tone="blue">Este orçamento já foi transformado em serviço e não pode mais ser editado.</Alert></div>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Cliente */}
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-navy-900">Cliente</h2>
              {!locked && <Button size="sm" variant="ghost" onClick={() => setClientModal(true)}><UserPlus className="size-4" />Cadastrar cliente</Button>}
            </div>
            <fieldset disabled={locked} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Cliente cadastrado</label>
                <select className="input" value={clientId} onChange={(e) => pickClient(e.target.value)}>
                  <option value="">— Cliente avulso (preencha abaixo) —</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` · ${c.phone}` : ""}</option>)}
                </select>
              </div>
              <div><label className="label">Nome *</label><input className="input" value={client.name} onChange={(e) => touch(setClient)({ ...client, name: e.target.value })} /></div>
              <div><label className="label">Telefone / WhatsApp</label><input className="input" inputMode="tel" value={client.phone} onChange={(e) => touch(setClient)({ ...client, phone: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label">Endereço</label><input className="input" value={client.address} onChange={(e) => touch(setClient)({ ...client, address: e.target.value })} /></div>
            </fieldset>
          </section>

          {/* Itens */}
          <section className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-navy-900">Itens</h2>
              {!locked && (
                <div className="flex flex-wrap gap-2">
                  <select className="input !w-auto !py-2" value="" onChange={(e) => addFromPrice(e.target.value)} aria-label="Adicionar item da tabela">
                    <option value="">+ Adicionar da minha tabela…</option>
                    {pricing.types.map((t) => {
                      const opts = pricing.items.filter((p) => p.is_active && p.type_key === t.key);
                      return opts.length ? <optgroup key={t.key} label={t.label}>{opts.map((p) => <option key={p.id} value={p.id}>{p.label} · {money(p.base_price)} {MODE_LABEL[p.pricing_mode]}</option>)}</optgroup> : null;
                    })}
                  </select>
                  <Button size="sm" variant="secondary" onClick={addBlank}><Plus className="size-4" />Item livre</Button>
                </div>
              )}
            </div>
            {items.length === 0 ? (
              <p className="rounded-xl border-2 border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">Nenhum item. Adicione itens da sua tabela de preços.</p>
            ) : (
              <ul className="space-y-3">
                {items.map((i) => (
                  <li key={i.key} className="rounded-xl border border-slate-200 p-4">
                    <fieldset disabled={locked} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                      <div className="col-span-2 sm:col-span-3"><label className="label">Descrição</label><input className="input" value={i.description} onChange={(e) => updateItem(i.key, { description: e.target.value })} /></div>
                      <div className="sm:col-span-2"><label className="label">Tipo</label>
                        <select className="input" value={i.type_key} onChange={(e) => updateItem(i.key, { type_key: e.target.value })}>{pricing.types.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></div>
                      <div><label className="label">Cobrança</label>
                        <select className="input" value={i.pricing_mode} onChange={(e) => updateItem(i.key, { pricing_mode: e.target.value as PricingMode, seats: e.target.value === "seat" ? i.seats ?? 3 : null, width_m: e.target.value === "m2" ? i.width_m ?? 1 : null, length_m: e.target.value === "m2" ? i.length_m ?? 1 : null })}>
                          {Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                      <div><label className="label">Qtd.</label><input type="number" min={1} step="1" className="input" value={i.quantity} onChange={(e) => updateItem(i.key, { quantity: Number(e.target.value) })} /></div>
                      <div><label className="label">Tamanho</label><input className="input" placeholder="Ex.: casal" value={i.size_label ?? ""} onChange={(e) => updateItem(i.key, { size_label: e.target.value })} /></div>
                      {i.pricing_mode === "seat" && <div><label className="label">Lugares</label><input type="number" min={1} className="input" value={i.seats ?? ""} onChange={(e) => updateItem(i.key, { seats: Number(e.target.value) })} /></div>}
                      {i.pricing_mode === "m2" && <>
                        <div><label className="label">Largura (m)</label><input type="number" min={0} step="0.01" className="input" value={i.width_m ?? ""} onChange={(e) => updateItem(i.key, { width_m: Number(e.target.value) })} /></div>
                        <div><label className="label">Compr. (m)</label><input type="number" min={0} step="0.01" className="input" value={i.length_m ?? ""} onChange={(e) => updateItem(i.key, { length_m: Number(e.target.value) })} /></div>
                      </>}
                      <div><label className="label">Almofadas</label><input type="number" min={0} className="input" value={i.cushions} onChange={(e) => updateItem(i.key, { cushions: Number(e.target.value) })} /></div>
                      <div><label className="label">Valor unit. (R$)</label><input type="number" min={0} step="0.01" className="input" value={i.unit_price} onChange={(e) => updateItem(i.key, { unit_price: Number(e.target.value) })} /></div>
                      {i.cushions > 0 && <div><label className="label">R$ / almofada</label><input type="number" min={0} step="0.01" className="input" value={i.cushion_price} onChange={(e) => updateItem(i.key, { cushion_price: Number(e.target.value) })} /></div>}
                    </fieldset>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      {!locked ? <button className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline" onClick={() => removeItem(i.key)}><X className="size-3.5" />Remover</button> : <span />}
                      <p className="text-sm text-slate-500">Total do item: <b className="text-navy-900">{money(lineTotal(i))}</b></p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Resumo */}
        <aside className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-bold text-navy-900">Valores</h2>
            <fieldset disabled={locked} className="space-y-4">
              <div>
                <label className="label">Desconto</label>
                <div className="flex gap-2">
                  <select className="input !w-24" value={discountType} onChange={(e) => touch(setDiscountType)(e.target.value as "value" | "percent")}><option value="value">R$</option><option value="percent">%</option></select>
                  <input type="number" min={0} step="0.01" className="input" value={discountValue} onChange={(e) => touch(setDiscountValue)(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className="label">Taxa de deslocamento</label>
                <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                  {(["km", "manual"] as const).map((m) => <button key={m} type="button" onClick={() => touch(setTravelMode)(m)} className={`flex-1 rounded-md py-1.5 ${travelMode === m ? "bg-white text-navy-900 shadow-sm" : "text-slate-500"}`}>{m === "km" ? "Calcular por km" : "Valor manual"}</button>)}
                </div>
                {travelMode === "km" ? (
                  <>
                    <input type="number" min={0} className="input" placeholder="Km rodados (ida e volta)" value={travelKm} onChange={(e) => touch(setTravelKm)(e.target.value === "" ? "" : Number(e.target.value))} />
                    {settings && <p className="mt-1 text-xs text-slate-500">{settings.travel_included_km} km inclusos · {money(settings.travel_price_per_km)} por km excedente</p>}
                  </>
                ) : <input type="number" min={0} step="0.01" className="input" value={travelManual} onChange={(e) => touch(setTravelManual)(Number(e.target.value))} />}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Data</label><input type="date" className="input" value={quoteDate} onChange={(e) => touch(setQuoteDate)(e.target.value)} /></div>
                <div><label className="label">Válido até</label><input type="date" className="input" value={validUntil} onChange={(e) => touch(setValidUntil)(e.target.value)} /></div>
              </div>
              <div><label className="label">Observações</label><textarea rows={3} className="input" placeholder="Condições, prazo de secagem, forma de pagamento…" value={notes} onChange={(e) => touch(setNotes)(e.target.value)} /></div>
            </fieldset>
          </section>

          <section className="card sticky top-20 overflow-hidden">
            <dl className="space-y-2 p-5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium tabular-nums">{money(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Desconto</dt><dd className="font-medium tabular-nums text-rose-600">− {money(totals.discount)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Deslocamento</dt><dd className="font-medium tabular-nums">{money(travelFee)}</dd></div>
            </dl>
            <div className="flex items-center justify-between bg-navy-900 px-5 py-4 text-white">
              <span className="text-sm font-medium text-navy-100">Total</span>
              <span className="text-2xl font-extrabold tabular-nums">{money(totals.total)}</span>
            </div>
            {belowMinimum && <p className="bg-amber-50 px-5 py-2 text-xs text-amber-800">Abaixo da sua taxa mínima por visita ({money(settings!.minimum_visit)}).</p>}
            {!locked && (
              <div className="p-4"><Button className="w-full" size="lg" onClick={() => save()} loading={saving} disabled={!dirty && !!saved}><Save className="size-4" />{saved ? (dirty ? "Salvar alterações" : "Salvo") : "Salvar orçamento"}</Button></div>
            )}
          </section>
        </aside>
      </div>

      <ClientFormModal open={clientModal} onClose={() => setClientModal(false)} onSaved={(c) => { setClients((l) => [...l, c].sort((a, b) => a.name.localeCompare(b.name))); pickClient(c.id); setClient({ name: c.name, phone: c.phone ?? "", address: [c.address, c.city].filter(Boolean).join(" - ") }); }} />
      {saved && <ConvertDialog open={convertOpen} onClose={() => setConvertOpen(false)} quote={saved} />}
      <ConfirmDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} onConfirm={remove} danger confirmLabel="Excluir"
        title="Excluir orçamento" message={`Excluir o orçamento nº ${saved?.number}? Esta ação não pode ser desfeita.`} />
    </>
  );
}

function ConvertDialog({ open, onClose, quote }: { open: boolean; onClose: () => void; quote: QuoteRow }) {
  const router = useRouter();
  const [date, setDate] = useState(toISODate(new Date()));
  const [done, setDone] = useState(false);
  const [payment, setPayment] = useState("pix");
  const [busy, setBusy] = useState(false);

  async function convert() {
    setBusy(true);
    const supabase = createClient();
    const { data: serviceId, error } = await supabase.rpc("convert_quote_to_service", { p_quote: quote.id, p_date: date });
    if (error) { setBusy(false); return toast.error(friendlyError(error)); }
    if (done) {
      const up = await supabase.from("services").update({ status: "completed", payment_method: payment }).eq("id", serviceId);
      if (up.error) { setBusy(false); return toast.error(friendlyError(up.error)); }
      const inc = await supabase.rpc("register_service_income", { p_service: serviceId });
      if (inc.error) { setBusy(false); return toast.error(friendlyError(inc.error)); }
      toast.success("Serviço registrado e receita lançada no financeiro.");
    } else toast.success("Serviço agendado a partir do orçamento.");
    setBusy(false);
    router.push("/servicos");
  }

  return (
    <Modal open={open} onClose={onClose} title="Transformar em serviço" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={convert} loading={busy}>Confirmar</Button></>}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">Será criado um serviço para <b>{quote.client_name}</b> no valor de <b>{money(quote.total)}</b>.</p>
        <div><label className="label">Data do serviço</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <label className="flex items-start gap-2.5"><input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={done} onChange={(e) => setDone(e.target.checked)} />
          <span>O serviço já foi realizado: marcar como concluído e lançar a receita no financeiro.</span></label>
        {done && <div><label className="label">Forma de pagamento</label>
          <select className="input" value={payment} onChange={(e) => setPayment(e.target.value)}>
            <option value="pix">Pix</option><option value="dinheiro">Dinheiro</option><option value="cartao_credito">Cartão de crédito</option>
            <option value="cartao_debito">Cartão de débito</option><option value="transferencia">Transferência</option><option value="boleto">Boleto</option><option value="outro">Outro</option>
          </select></div>}
      </div>
    </Modal>
  );
}
