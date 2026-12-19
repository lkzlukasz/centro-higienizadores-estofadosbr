"use client";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Info, Package, Search, Star } from "lucide-react";
import type { Product, ProductCategory } from "@/components/products/types";
import { useSession } from "@/components/session-provider";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";

export default function ProductsPage() {
  const { flag, isStaff } = useSession();
  const [items, setItems] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<ProductCategory[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("products").select("*").eq("is_active", true).order("is_featured", { ascending: false }).order("sort_order"),
      supabase.from("product_categories").select("*").order("sort_order"),
      supabase.from("app_settings").select("value").eq("key", "product_disclaimer").maybeSingle(),
    ]).then(([p, c, d]) => {
      setItems((p.data as Product[]) ?? []); setCats((c.data as ProductCategory[]) ?? []);
      setDisclaimer((d.data?.value as { text?: string } | undefined)?.text ?? "");
    });
  }, []);

  const shown = useMemo(() => (items ?? []).filter((p) =>
    (!cat || p.category_id === cat) &&
    (!q || `${p.name} ${p.description ?? ""} ${p.store_name ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [items, cat, q]);
  const featured = !cat && !q ? shown.filter((p) => p.is_featured) : [];
  const rest = featured.length ? shown.filter((p) => !p.is_featured) : shown;
  const usedCats = cats.filter((c) => (items ?? []).some((p) => p.category_id === c.id));

  function open(p: Product) {
    createClient().rpc("register_product_click", { p_product: p.id }).then(() => undefined);
    window.open(p.external_url, "_blank", "noopener,noreferrer");
  }

  if (!flag("products_enabled") && !isStaff) {
    return <><PageHeader title="Produtos e equipamentos" /><div className="card"><EmptyState icon={Package} title="Vitrine temporariamente indisponível" /></div></>;
  }

  return (
    <>
      <PageHeader title="Produtos e equipamentos" description="Produtos, químicos e equipamentos recomendados para o seu trabalho." />
      {disclaimer && <div className="mb-5 flex gap-3 rounded-xl border border-navy-100 bg-navy-50 px-4 py-3 text-sm text-navy-800"><Info className="mt-0.5 size-4 shrink-0" />{disclaimer}</div>}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative lg:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Buscar produto ou loja" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[{ id: "", name: "Todos" }, ...usedCats].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)}
              className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition", cat === c.id ? "bg-navy-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>{c.name}</button>))}
        </div>
      </div>

      {items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-80 rounded-2xl" />)}</div>
      ) : shown.length === 0 ? (
        <div className="card"><EmptyState icon={Package} title={items.length ? "Nenhum produto encontrado" : "Nenhum produto cadastrado ainda"} description={items.length ? "Tente outra busca ou categoria." : "Em breve a equipe publicará as recomendações."} /></div>
      ) : (
        <>
          {featured.length > 0 && <>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-brand-600"><Star className="size-4 fill-brand-500 text-brand-500" />Destaques</h2>
            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{featured.map((p) => <ProductCard key={p.id} p={p} cat={cats.find((c) => c.id === p.category_id)?.name} onOpen={open} />)}</div>
          </>}
          {rest.length > 0 && <>
            {featured.length > 0 && <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">Todos os produtos</h2>}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rest.map((p) => <ProductCard key={p.id} p={p} cat={cats.find((c) => c.id === p.category_id)?.name} onOpen={open} />)}</div>
          </>}
        </>
      )}
    </>
  );
}

function ProductCard({ p, cat, onOpen }: { p: Product; cat?: string; onOpen: (p: Product) => void }) {
  return (
    <article className={cn("card group flex animate-fade-in flex-col overflow-hidden", p.is_featured && "ring-2 ring-brand-200")}>
      <div className="relative aspect-[4/3] bg-gradient-to-br from-navy-50 to-slate-100">
        {p.image_url ? <img src={p.image_url} alt={p.name} className="size-full object-contain p-4 transition duration-300 group-hover:scale-[1.03]" loading="lazy" />
          : <div className="grid size-full place-items-center text-navy-200"><Package className="size-16" /></div>}
        {p.is_featured && <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-bold text-white">Destaque</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{cat ?? "Produto"}</p>
        <h3 className="mt-1 font-bold leading-snug text-navy-900">{p.name}</h3>
        {p.description && <p className="mt-2 line-clamp-3 text-sm text-slate-500">{p.description}</p>}
        <div className="mt-auto pt-4">
          {p.price != null && <p className="text-lg font-bold text-navy-900">{money(p.price)}<span className="ml-1 text-xs font-normal text-slate-400">{p.price_note || "valor de referência"}</span></p>}
          <p className="text-xs text-slate-500">Vendido por <b className="text-slate-700">{p.store_name || "loja parceira"}</b>{p.is_affiliate && " · link de afiliado"}</p>
          <button onClick={() => onOpen(p)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-700">
            Ver na loja <ExternalLink className="size-4" /></button>
        </div>
      </div>
    </article>
  );
}
