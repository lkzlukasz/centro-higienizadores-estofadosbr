"use client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageCircle, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { ClientFormModal, type Client } from "@/components/quotes/client-form";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { whatsappLink } from "@/lib/quote-share";

export default function ClientsPage() {
  const { limit } = useSession();
  const [rows, setRows] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Client | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    createClient().from("clients").select("*").order("name").then(({ data, error }) => {
      if (error) toast.error(friendlyError(error));
      setRows((data as Client[]) ?? []); setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => rows.filter((c) => !q || [c.name, c.phone, c.city].some((v) => v?.toLowerCase().includes(q.toLowerCase()))), [rows, q]);
  const max = limit("limit.clients");

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    const { error } = await createClient().from("clients").delete().eq("id", toDelete.id);
    setDeleting(false);
    if (error) return toast.error(friendlyError(error));
    setRows((r) => r.filter((c) => c.id !== toDelete.id));
    setToDelete(null);
    toast.success("Cliente excluído.");
  }

  return (
    <>
      <PageHeader title="Clientes" description="Cadastro de clientes usado nos orçamentos e serviços."
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="size-4" />Novo cliente</Button>} />
      {max !== null && <div className="mb-4"><Alert tone={rows.length >= max ? "amber" : "blue"}>Clientes cadastrados: <b>{rows.length} de {max}</b> no seu plano.</Alert></div>}
      <div className="card">
        <div className="border-b border-slate-100 p-4">
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input className="input !pl-9" placeholder="Buscar por nome, telefone ou cidade" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        {loading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)}</div>
          : filtered.length === 0 ? <EmptyState icon={Users} title={rows.length ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"} />
          : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-100 text-sm font-bold text-navy-700">{c.name[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-navy-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">{[c.phone, c.address, c.city].filter(Boolean).join(" · ") || "Sem contato"}</p>
                  </div>
                  {c.phone && <a href={whatsappLink(c.phone, `Olá, ${c.name.split(" ")[0]}!`)} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50" title="WhatsApp"><MessageCircle className="size-4" /></a>}
                  <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Editar" onClick={() => { setEditing(c); setFormOpen(true); }}><Pencil className="size-4" /></button>
                  <button className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Excluir" onClick={() => setToDelete(c)}><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
      </div>
      <ClientFormModal open={formOpen} onClose={() => setFormOpen(false)} client={editing}
        onSaved={(c) => setRows((r) => (editing ? r.map((x) => (x.id === c.id ? c : x)) : [...r, c]).sort((a, b) => a.name.localeCompare(b.name)))} />
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={deleting} danger confirmLabel="Excluir"
        title="Excluir cliente" message={<>Excluir <b>{toDelete?.name}</b>? Orçamentos e serviços já registrados são mantidos.</>} />
    </>
  );
}
