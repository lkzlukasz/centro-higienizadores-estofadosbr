"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(params.get("bloqueado") ? "Sua conta está desativada. Fale com o suporte." : null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setError(friendlyError(error)); setLoading(false); return; }
    const next = params.get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold text-navy-900">Bem-vindo de volta</h1>
      <p className="mt-2 text-sm text-slate-500">Entre para acessar seus cursos e ferramentas.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {error && <Alert>{error}</Alert>}
        {params.get("confirmado") && <Alert tone="green">E-mail confirmado! Agora é só entrar.</Alert>}
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">Senha</label>
            <Link href="/recuperar-senha" className="mb-1.5 text-xs font-semibold text-brand-600 hover:underline">Esqueci minha senha</Link>
          </div>
          <input id="password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" size="lg" loading={loading} className="w-full">Entrar</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Ainda não tem conta? <Link href="/cadastro" className="font-semibold text-brand-600 hover:underline">Cadastre-se grátis</Link>
      </p>
    </>
  );
}
