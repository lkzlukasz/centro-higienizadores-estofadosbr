"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setError("A senha deve ter pelo menos 8 caracteres.");
    if (pw !== pw2) return setError("As senhas não coincidem.");
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setLoading(false);
    if (error) return setError(friendlyError(error));
    toast.success("Senha alterada com sucesso.");
    router.replace("/dashboard");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <form onSubmit={onSubmit} className="card w-full max-w-md space-y-4 p-8">
        <Logo />
        <h1 className="pt-2 text-2xl font-extrabold text-navy-900">Nova senha</h1>
        {error && <Alert>{error}</Alert>}
        <div><label className="label">Nova senha</label><input type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div><label className="label">Confirmar senha</label><input type="password" className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        <Button type="submit" loading={loading} className="w-full">Salvar nova senha</Button>
      </form>
    </div>
  );
}
