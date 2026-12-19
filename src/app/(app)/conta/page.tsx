"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Camera, KeyRound, UserCircle } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR } from "@/lib/format";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const ROLE_LABEL = { admin: "Administrador", support: "Equipe de suporte", user: "Aluno" } as const;

export default function AccountPage() {
  const { profile, plan } = useSession();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: profile.full_name ?? "", phone: profile.phone ?? "", business_name: profile.business_name ?? "",
    city: profile.city ?? "", state: profile.state ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pw, setPw] = useState({ a: "", b: "" });
  const [pwSaving, setPwSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.full_name.trim().length < 3) return toast.error("Informe seu nome completo.");
    setSaving(true);
    const { error } = await createClient().from("profiles").update({
      full_name: form.full_name.trim(), phone: form.phone.trim() || null, business_name: form.business_name.trim() || null,
      city: form.city.trim() || null, state: form.state || null,
    }).eq("id", profile.id);
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Dados atualizados.");
    router.refresh();
  }

  async function uploadAvatar(file: File) {
    if (!file.type.startsWith("image/")) return toast.error("Envie uma imagem (JPG, PNG ou WEBP).");
    if (file.size > 2 * 1024 * 1024) return toast.error("A imagem deve ter no máximo 2 MB.");
    setUploading(true);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (up.error) { setUploading(false); return toast.error(friendlyError(up.error)); }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const { error } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", profile.id);
    setUploading(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Foto atualizada.");
    router.refresh();
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.a.length < 8) return toast.error("A senha deve ter pelo menos 8 caracteres.");
    if (pw.a !== pw.b) return toast.error("As senhas não coincidem.");
    setPwSaving(true);
    const { error } = await createClient().auth.updateUser({ password: pw.a });
    setPwSaving(false);
    if (error) return toast.error(friendlyError(error));
    setPw({ a: "", b: "" });
    toast.success("Senha alterada.");
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <PageHeader title="Minha conta" description="Seus dados pessoais e de acesso." />
      <div className="grid gap-6 lg:grid-cols-3">
        <aside className="card flex flex-col items-center p-6 text-center">
          <div className="relative">
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt="Foto de perfil" className="size-28 rounded-full object-cover ring-4 ring-navy-50" />
              : <span className="grid size-28 place-items-center rounded-full bg-navy-100 text-navy-600"><UserCircle className="size-14" /></span>}
            <label className="absolute bottom-0 right-0 grid size-9 cursor-pointer place-items-center rounded-full bg-brand-500 text-white shadow-lg hover:bg-brand-600" title="Alterar foto">
              <Camera className="size-4" />
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading}
                onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
            </label>
          </div>
          {uploading && <p className="mt-2 text-xs text-slate-500">Enviando…</p>}
          <p className="mt-4 font-bold text-navy-900">{profile.full_name || "Sem nome"}</p>
          <p className="text-sm text-slate-500">{profile.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Badge tone="blue">{ROLE_LABEL[profile.role]}</Badge>
            <Badge tone="brand">Plano {plan?.name ?? "—"}</Badge>
          </div>
          <p className="mt-4 text-xs text-slate-400">Membro desde {dateBR(profile.created_at)}</p>
        </aside>

        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={save} className="card space-y-4 p-6">
            <h2 className="font-bold text-navy-900">Dados pessoais</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className="label">Nome completo</label><input className="input" value={form.full_name} onChange={set("full_name")} /></div>
              <div><label className="label">WhatsApp</label><input className="input" inputMode="tel" value={form.phone} onChange={set("phone")} /></div>
              <div><label className="label">Nome da empresa</label><input className="input" value={form.business_name} onChange={set("business_name")} /></div>
              <div><label className="label">Cidade</label><input className="input" value={form.city} onChange={set("city")} /></div>
              <div><label className="label">Estado</label>
                <select className="input" value={form.state} onChange={set("state")}>
                  <option value="">Selecione</option>{UFS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end"><Button type="submit" loading={saving}>Salvar alterações</Button></div>
          </form>

          <form onSubmit={changePassword} className="card space-y-4 p-6">
            <h2 className="flex items-center gap-2 font-bold text-navy-900"><KeyRound className="size-4" />Alterar senha</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Nova senha</label><input type="password" autoComplete="new-password" className="input" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></div>
              <div><label className="label">Confirmar</label><input type="password" autoComplete="new-password" className="input" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></div>
            </div>
            <div className="flex justify-end"><Button type="submit" variant="navy" loading={pwSaving}>Alterar senha</Button></div>
          </form>
        </div>
      </div>
    </>
  );
}
