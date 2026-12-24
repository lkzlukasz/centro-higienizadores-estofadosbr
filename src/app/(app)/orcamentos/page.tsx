"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Calculator, Plus, Search } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, money } from "@/lib/format";
import { QUOTE_STATUS } from "@/lib/quote-calc";

interface Row { id: string; number: number; client_name: string; quote_date: string; total: number; status: string; created_at: string }

export default function QuotesPage() {
  const { limit, area } = useSession();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    createClient().from("quotes").select("id,number,client_name,quote_date,total,status,created_at")
      .order("created_at", { ascending: false }).limit(500)
      .then(({ data, error }) => { if (error) setError(friendlyError(error)); setRows((data as Row[]) ?? []); setLoading(false); });
  }, []);

  const filtered = useMemo(() => rows.filter((r) =>
    (!status || r.status === status) &&
    (!q || r.client_name.toLowerCase().includes(q.toLowerCase()) || String(r.number) === q.trim())), [rows, q, status]);

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const usedThisMonth = rows.filter((r) => r.created_at >= monthStart).length;
  const max = limit("limit.quotes_per_month");

  return (
    <>
      <PageHeader title="Calculadora de orçamentos" description="Monte orçamentos com sua tabela de preços, gere PDF e envie pelo WhatsApp."
        actions={<Link href="/orcamentos/novo"><Button><Plus className="size-4" />Novo orçamento</Button></Link>} />
      {area && area !== "casa" && (
        <div className="mb-4"><Alert tone="blue">A tabela de preços pronta da sua área chega em breve. Por enquanto, monte o orçamento com o botão <b>Item livre</b>, descrevendo o serviço e o valor.</Alert></div>
      )}
      {max !== null && (
        <div className="mb-4"><Alert tone={usedThisMonth >= max ? "amber" : "blue"}>
          Você usou <b>{usedThisMonth} de {max}</b> orçamentos deste mês no seu plano.{usedThisMonth >= max && <> <Link href="/planos" className="font-semibold underline">Ver planos</Link></>}
        </Alert></div>
      )}
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}
      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input !pl-9" placeholder="Buscar por cliente ou número" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input sm:!w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos os status</option>
            {Object.entries(QUOTE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        {loading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)}</div>
          : filtered.length === 0 ? (
            <EmptyState icon={Calculator} title={rows.length ? "Nenhum orçamento encontrado" : "Nenhum orçamento ainda"}
              description={rows.length ? "Ajuste a busca ou o filtro." : "Crie seu primeiro orçamento em menos de um minuto."}
              action={!rows.length && <Link href="/orcamentos/novo"><Button><Plus className="size-4" />Novo orçamento</Button></Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <li key={r.id}>
                  <Link href={`/orcamentos/${r.id}`} className="flex items-center gap-4 px-4 py-3 transition hover:bg-navy-50/60">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-xs font-bold text-navy-700">#{r.number}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-navy-900">{r.client_name}</p>
                      <p className="text-xs text-slate-500">{dateBR(r.quote_date)}</p>
                    </div>
                    <Badge tone={QUOTE_STATUS[r.status]?.tone}>{QUOTE_STATUS[r.status]?.label}</Badge>
                    <p className="w-28 text-right font-semibold tabular-nums text-navy-900">{money(r.total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </div>
    </>
  );
}
