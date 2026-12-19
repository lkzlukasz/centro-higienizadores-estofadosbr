"use client";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[60dvh] place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Algo deu errado</h1>
        <p className="mt-2 text-slate-600">Não foi possível carregar esta página. Tente novamente em instantes.</p>
        {error.digest && <p className="mt-1 font-mono text-xs text-slate-400">Código: {error.digest}</p>}
        <button onClick={reset} className="mt-6 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Tentar novamente</button>
      </div>
    </main>
  );
}
