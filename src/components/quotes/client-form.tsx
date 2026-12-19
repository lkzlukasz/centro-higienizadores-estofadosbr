"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export interface Client { id: string; name: string; phone: string | null; email: string | null; address: string | null; city: string | null; notes: string | null; created_at?: string }
const empty = { name: "", phone: "", email: "", address: "", city: "", notes: "" };

export function ClientFormModal({ open, onClose, client, onSaved }: {
  open: boolean; onClose: () => void; client?: Client | null; onSaved: (c: Client) => void;
}) {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = `${open}-${client?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    setForm(client ? { name: client.name, phone: client.phone ?? "", email: client.email ?? "", address: client.address ?? "", city: client.city ?? "", notes: client.notes ?? "" } : empty);
  }

  async function save() {
    if (form.name.trim().length < 2) return toast.error("Informe o nome do cliente.");
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("E-mail inválido.");
    setSaving(true);
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null])) as Record<string, string | null>;
    const supabase = createClient();
    const res = client
      ? await supabase.from("clients").update(payload).eq("id", client.id).select().single()
      : await supabase.from("clients").insert(payload).select().single();
    setSaving(false);
    if (res.error) return toast.error(friendlyError(res.error));
    toast.success(client ? "Cliente atualizado." : "Cliente cadastrado.");
    onSaved(res.data as Client);
    onClose();
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Modal open={open} onClose={onClose} title={client ? "Editar cliente" : "Novo cliente"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Nome *</label><input className="input" value={form.name} onChange={set("name")} autoFocus /></div>
        <div><label className="label">Telefone / WhatsApp</label><input className="input" inputMode="tel" value={form.phone} onChange={set("phone")} /></div>
        <div><label className="label">E-mail</label><input className="input" type="email" value={form.email} onChange={set("email")} /></div>
        <div className="sm:col-span-2"><label className="label">Endereço</label><input className="input" value={form.address} onChange={set("address")} /></div>
        <div><label className="label">Cidade</label><input className="input" value={form.city} onChange={set("city")} /></div>
        <div className="sm:col-span-2"><label className="label">Observações</label><textarea rows={3} className="input" value={form.notes} onChange={set("notes")} /></div>
      </div>
    </Modal>
  );
}
