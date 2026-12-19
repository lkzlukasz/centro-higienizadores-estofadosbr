"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, MousePointerClick, Package, Pencil, Plus, Star, Tags, Trash2, X } from "lucide-react";
import { FileUploadButton } from "@/components/admin/file-input";
import { isValidExternalUrl, type Product, type ProductCategory } from "@/components/products/types";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { money } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { uploadPublic } from "@/lib/upload";
import { cn } from "@/lib/cn";

type Draft = Partial<Product> & { priceText?: string };

export default function AdminProducts() {
  const [view, setView] = useState<"products" | "categories">("products");
  const [items, setItems] = useState<Product[]>([]);
  const [cats, setCats] = useState<ProductCategory[]>([]);
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Product | null>(null);
  const [catEdit, setCatEdit] = useState<Partial<ProductCategory> | null>(null);
  const [catDel, setCatDel] = useState<ProductCategory | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [p, c] = await Promise.all([
      supabase.from("products").select("*").order("sort_order").order("created_at"),
      supabase.from("product_categories").select("*").order("sort_order"),
    ]);
    if (p.error) toast.error(friendlyError(p.error));
    setItems((p.data as Product[]) ?? []); setCats((c.data as ProductCategory[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!edit) return;
    const name = edit.name?.trim(); const url = edit.external_url?.trim() ?? "";
    if (!name) return toast.error("Informe o nome do produto.");
    if (!isValidExternalUrl(url)) return toast.error("Informe um link válido, começando com https://");
    const priceText = (edit.priceText ?? "").replace(/\./g, "").replace(",", ".").trim();
    const price = priceText === "" ? null : Number(priceText);
    if (price !== null && (!Number.isFinite(price) || price < 0)) return toast.error("Preço inválido. Deixe em branco se não quiser exibir.");
    const payload = {
      name, external_url: url, description: edit.description?.trim() || null, image_url: edit.image_url || null,
      category_id: edit.category_id || null, price, price_note: edit.price_note?.trim() || null, store_name: edit.store_name?.trim() || null,
      is_affiliate: !!edit.is_affiliate, is_featured: !!edit.is_featured, is_active: edit.is_active ?? true,
    };
    setSaving(true);
    const supabase = createClient();
    const { error } = edit.id ? await supabase.from("products").update(payload).eq("id", edit.id)
      : await supabase.from("products").insert({ ...payload, sort_order: (items.at(-1)?.sort_order ?? 0) + 1 });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success(edit.id ? "Produto atualizado." : "Produto adicionado."); setEdit(null); load();
  }

  async function patch(p: Product, change: Partial<Product>, msg: string) {
    const { error } = await createClient().from("products").update(change).eq("id", p.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(msg); load();
  }

  async function move(index: number, dir: -1 | 1) {
    const list = [...items]; const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    setItems(list);
    const { error } = await createClient().rpc("reorder_products", { p_ids: list.map((p) => p.id) });
    if (error) { toast.error(friendlyError(error)); load(); }
  }

  async function remove() {
    const { error } = await createClient().from("products").delete().eq("id", del!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Produto removido."); setDel(null); load();
  }

  async function saveCat() {
    const name = catEdit?.name?.trim();
    if (!name) return toast.error("Informe o nome da categoria.");
    const supabase = createClient();
    const { error } = catEdit!.id ? await supabase.from("product_categories").update({ name }).eq("id", catEdit!.id)
      : await supabase.from("product_categories").insert({ name, slug: `${slugify(name)}-${Date.now().toString(36)}`, sort_order: cats.length + 1 });
    if (error) return toast.error(friendlyError(error));
    toast.success("Categoria salva."); setCatEdit(null); load();
  }
  async function moveCat(index: number, dir: -1 | 1) {
    const a = cats[index], b = cats[index + dir];
    if (!a || !b) return;
    const supabase = createClient();
    const r = await Promise.all([
      supabase.from("product_categories").update({ sort_order: b.sort_order }).eq("id", a.id),
      supabase.from("product_categories").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    if (r.some((x) => x.error)) toast.error("Não foi possível reordenar.");
    load();
  }
  async function removeCat() {
    const { error } = await createClient().from("product_categories").delete().eq("id", catDel!.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Categoria removida. Os produtos dela ficaram sem categoria."); setCatDel(null); load();
  }

  const shown = items.filter((p) => !filter || p.category_id === filter);
  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name ?? "Sem categoria";

  return (
    <>
      <PageHeader title="Produtos e anúncios" description="Gerencie a vitrine de recomendações. As alterações aparecem na hora para os usuários."
        actions={view === "products"
          ? <Button onClick={() => setEdit({ is_active: true, priceText: "" })}><Plus className="size-4" />Novo produto</Button>
          : <Button onClick={() => setCatEdit({})}><Plus className="size-4" />Nova categoria</Button>} />

      <div className="mb-4 inline-flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {([["products", `Produtos (${items.length})`], ["categories", `Categorias (${cats.length})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", view === k ? "bg-navy-800 text-white" : "text-slate-600")}>{l}</button>))}
      </div>

      {view === "products" ? (
        <div className="card">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-3">
            <select className="input max-w-xs" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrar por categoria">
              <option value="">Todas as categorias</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {filter && <p className="text-xs text-slate-500">Para reordenar, mostre todas as categorias.</p>}
          </div>
          {shown.length === 0 ? <EmptyState icon={Package} title="Nenhum produto" description="Adicione produtos de qualquer loja usando o link externo." /> : (
            <ul className="divide-y divide-slate-100">
              {shown.map((p) => {
                const idx = items.indexOf(p);
                return (
                  <li key={p.id} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", !p.is_active && "opacity-60")}>
                    {!filter && <div className="hidden flex-col sm:flex">
                      <button onClick={() => move(idx, -1)} disabled={idx === 0} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Subir"><ArrowUp className="size-4" /></button>
                      <button onClick={() => move(idx, 1)} disabled={idx === items.length - 1} className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Descer"><ArrowDown className="size-4" /></button>
                    </div>}
                    <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100">
                      {p.image_url ? <img src={p.image_url} alt="" className="size-full object-contain" /> : <Package className="size-6 text-slate-300" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-navy-900">{p.name}</p>
                        {p.is_featured && <Badge tone="brand">Destaque</Badge>}{!p.is_active && <Badge>Oculto</Badge>}{p.is_affiliate && <Badge tone="blue">Afiliado</Badge>}</div>
                      <p className="text-xs text-slate-500">{catName(p.category_id)} · {p.store_name || "Loja não informada"}{p.price != null && ` · ${money(p.price)}`}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><MousePointerClick className="size-3" />{p.click_count} cliques</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" variant="ghost" title={p.is_featured ? "Remover destaque" : "Destacar"} onClick={() => patch(p, { is_featured: !p.is_featured }, p.is_featured ? "Destaque removido." : "Produto destacado.")}>
                        <Star className={cn("size-4", p.is_featured && "fill-brand-500 text-brand-500")} /></Button>
                      <Button size="sm" variant="ghost" title={p.is_active ? "Ocultar" : "Publicar"} onClick={() => patch(p, { is_active: !p.is_active }, p.is_active ? "Produto ocultado." : "Produto publicado.")}>
                        {p.is_active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</Button>
                      <Button size="sm" variant="secondary" onClick={() => setEdit({ ...p, priceText: p.price != null ? String(p.price).replace(".", ",") : "" })}><Pencil className="size-4" />Editar</Button>
                      <Button size="sm" variant="ghost" onClick={() => setDel(p)} aria-label="Remover"><Trash2 className="size-4 text-rose-600" /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="card">
          {cats.length === 0 ? <EmptyState icon={Tags} title="Nenhuma categoria" /> : (
            <ul className="divide-y divide-slate-100">
              {cats.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 p-4">
                  <div className="flex flex-col">
                    <button onClick={() => moveCat(i, -1)} disabled={i === 0} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Subir"><ArrowUp className="size-4" /></button>
                    <button onClick={() => moveCat(i, 1)} disabled={i === cats.length - 1} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Descer"><ArrowDown className="size-4" /></button>
                  </div>
                  <p className="flex-1 font-medium text-navy-900">{c.name}</p>
                  <span className="text-xs text-slate-500">{items.filter((p) => p.category_id === c.id).length} produtos</span>
                  <Button size="sm" variant="secondary" onClick={() => setCatEdit(c)}><Pencil className="size-4" />Renomear</Button>
                  <Button size="sm" variant="ghost" onClick={() => setCatDel(c)} aria-label="Remover"><Trash2 className="size-4 text-rose-600" /></Button>
                </li>))}
            </ul>
          )}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar produto" : "Novo produto"} size="lg"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 flex items-center gap-4">
              <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100">
                {edit.image_url ? <img src={edit.image_url} alt="" className="size-full object-contain" /> : <ImagePlus className="size-8 text-slate-300" />}
              </div>
              <div className="space-y-2">
                <FileUploadButton accept="image/png,image/jpeg,image/webp" maxMb={5} label={edit.image_url ? "Trocar foto" : "Enviar foto"}
                  onUpload={async (f) => { const url = await uploadPublic("products", f); setEdit((e) => e && { ...e, image_url: url }); }} />
                {edit.image_url && <button type="button" onClick={() => setEdit({ ...edit, image_url: null })} className="flex items-center gap-1 text-xs text-rose-600"><X className="size-3" />Remover foto</button>}
                <p className="text-xs text-slate-400">PNG, JPG ou WebP até 5 MB.</p>
              </div>
            </div>
            <label className="sm:col-span-2"><span className="label">Nome *</span><input className="input" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={160} /></label>
            <label className="sm:col-span-2"><span className="label">Link do produto *</span><input className="input" type="url" placeholder="https://..." value={edit.external_url ?? ""} onChange={(e) => setEdit({ ...edit, external_url: e.target.value })} /></label>
            <label><span className="label">Categoria</span>
              <select className="input" value={edit.category_id ?? ""} onChange={(e) => setEdit({ ...edit, category_id: e.target.value || null })}>
                <option value="">Sem categoria</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label><span className="label">Loja ou fornecedor</span><input className="input" value={edit.store_name ?? ""} onChange={(e) => setEdit({ ...edit, store_name: e.target.value })} /></label>
            <label><span className="label">Preço (opcional)</span><input className="input" inputMode="decimal" placeholder="Em branco = não exibir" value={edit.priceText ?? ""} onChange={(e) => setEdit({ ...edit, priceText: e.target.value })} /></label>
            <label><span className="label">Observação do preço</span><input className="input" placeholder="Ex.: preço consultado em 12/2026" value={edit.price_note ?? ""} onChange={(e) => setEdit({ ...edit, price_note: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className="label">Descrição</span><textarea className="input min-h-24" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
            <div className="sm:col-span-2 flex flex-wrap gap-5 text-sm">
              {([["is_active", "Publicado"], ["is_featured", "Destaque"], ["is_affiliate", "Link de afiliado"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-500" checked={k === "is_active" ? edit.is_active ?? true : !!edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.checked })} />{l}</label>))}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!catEdit} onClose={() => setCatEdit(null)} title={catEdit?.id ? "Renomear categoria" : "Nova categoria"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setCatEdit(null)}>Cancelar</Button><Button onClick={saveCat}>Salvar</Button></>}>
        <label><span className="label">Nome</span><input className="input" autoFocus value={catEdit?.name ?? ""} onChange={(e) => setCatEdit({ ...catEdit, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && saveCat()} /></label>
      </Modal>

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} danger title="Remover produto" confirmLabel="Remover"
        message={<>Remover <b>{del?.name}</b> da vitrine? Para apenas esconder, use o botão de ocultar.</>} />
      <ConfirmDialog open={!!catDel} onClose={() => setCatDel(null)} onConfirm={removeCat} danger title="Remover categoria" confirmLabel="Remover"
        message={<>Remover a categoria <b>{catDel?.name}</b>? Os produtos dela continuam na vitrine, sem categoria.</>} />
    </>
  );
}
