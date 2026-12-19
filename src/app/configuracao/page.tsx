import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { isSupabaseConfigured } from "@/lib/env";

export default function ConfigPage() {
  if (isSupabaseConfigured) redirect("/");
  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <div className="card max-w-lg space-y-4 p-8">
        <Logo />
        <h1 className="text-xl font-bold text-navy-900">Configuração pendente</h1>
        <p className="text-sm text-slate-600">
          Defina as variáveis <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
          <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> no arquivo <code>.env.local</code>{" "}
          (ou nas variáveis do servidor de hospedagem) e reinicie a aplicação. Veja o README.
        </p>
      </div>
    </div>
  );
}
