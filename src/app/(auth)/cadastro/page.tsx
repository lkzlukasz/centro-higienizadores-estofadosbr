"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

const schema = z.object({
  full_name: z.string().trim().min(3, "Informe seu nome completo."),
  phone: z.string().trim().regex(/^[\d\s()+-]{10,20}$/, "Informe um WhatsApp válido com DDD.").or(z.literal("")),
  email: z.string().trim().email("E-mail inválido."),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
  terms: z.boolean().refine((v) => v, "Aceite os termos para continuar."),
});

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", password: "", terms: false });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    createClient().from("app_settings").select("value").eq("key", "feature_flags").maybeSingle()
      .then(({ data }) => setClosed((data?.value as { signup_enabled?: boolean } | undefined)?.signup_enabled === false));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = schema.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setLoading(true);
    const { data, error } = await createClient().auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.full_name, phone: parsed.data.phone || null },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    setLoading(false);
    if (error) { setError(friendlyError(error)); return; }
    if (data.session) { router.replace("/dashboard"); router.refresh(); } else setDone(true);
  }

  if (done) {
    return (
      <div>
        <h1 className="text-3xl font-extrabold text-navy-900">Confirme seu e-mail</h1>
        <p className="mt-3 text-slate-600">Enviamos um link de confirmação para <b>{form.email}</b>. Clique nele para ativar sua conta.</p>
        <Link href="/login"><Button variant="secondary" className="mt-6">Voltar para o login</Button></Link>
      </div>
    );
  }

  if (closed) {
    return (
      <div>
        <h1 className="text-3xl font-extrabold text-navy-900">Cadastros fechados</h1>
        <p className="mt-3 text-slate-600">No momento não estamos aceitando novos cadastros. Volte em breve.</p>
        <Link href="/login"><Button variant="secondary" className="mt-6">Já tenho conta</Button></Link>
      </div>
    );
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <>
      <h1 className="text-3xl font-extrabold text-navy-900">Crie sua conta grátis</h1>
      <p className="mt-2 text-sm text-slate-500">Comece no plano gratuito. Sem cartão de crédito.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <div><label className="label" htmlFor="n">Nome completo</label><input id="n" className="input" autoComplete="name" value={form.full_name} onChange={set("full_name")} /></div>
        <div><label className="label" htmlFor="p">WhatsApp (opcional)</label><input id="p" className="input" inputMode="tel" placeholder="(11) 99999-9999" value={form.phone} onChange={set("phone")} /></div>
        <div><label className="label" htmlFor="e">E-mail</label><input id="e" type="email" className="input" autoComplete="email" value={form.email} onChange={set("email")} /></div>
        <div><label className="label" htmlFor="s">Senha</label><input id="s" type="password" className="input" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={form.password} onChange={set("password")} /></div>
        <label className="flex items-start gap-2.5 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={form.terms} onChange={set("terms")} />
          <span>Concordo com o uso dos meus dados para acesso à plataforma, conforme a LGPD.</span>
        </label>
        <Button type="submit" size="lg" loading={loading} className="w-full">Criar conta</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Já tem conta? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Entrar</Link>
      </p>
    </>
  );
}
