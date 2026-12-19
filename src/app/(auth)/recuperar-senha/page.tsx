"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/redefinir-senha`,
    });
    setLoading(false);
    if (error) setError(friendlyError(error)); else setSent(true);
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold text-navy-900">Recuperar senha</h1>
      <p className="mt-2 text-sm text-slate-500">Enviaremos um link para você criar uma nova senha.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {error && <Alert>{error}</Alert>}
        {sent && <Alert tone="green">Se o e-mail estiver cadastrado, você receberá o link em instantes.</Alert>}
        <div><label className="label" htmlFor="e">E-mail</label><input id="e" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <Button type="submit" size="lg" loading={loading} className="w-full">Enviar link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link href="/login" className="font-semibold text-brand-600 hover:underline">Voltar para o login</Link></p>
    </>
  );
}
