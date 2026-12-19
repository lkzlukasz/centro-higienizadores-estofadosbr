import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-6 text-center">
      <div>
        <div className="mb-8 flex justify-center"><Logo /></div>
        <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Erro 404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-navy-900">Página não encontrada</h1>
        <p className="mt-2 text-slate-600">O endereço pode ter mudado ou não existe mais.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Página inicial</Link>
          <Link href="/dashboard" className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Ir para o painel</Link>
        </div>
      </div>
    </main>
  );
}
