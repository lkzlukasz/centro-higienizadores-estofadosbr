"use client";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";

/** Exibe o conteúdo apenas se o plano liberar o recurso; caso contrário, convite para o plano pago. */
export function FeatureGate({ feature, children, title }: { feature: string; children: React.ReactNode; title?: string }) {
  const { has } = useSession();
  if (has(feature)) return <>{children}</>;
  return <UpgradeCard title={title} />;
}

export function UpgradeCard({ title = "Recurso disponível no plano pago", description }: { title?: string; description?: string }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-100 text-brand-600"><Lock className="size-6" /></span>
      <h2 className="mt-4 text-lg font-bold text-navy-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">
        {description ?? "Este recurso não faz parte do seu plano atual. Compare os planos para liberar mais ferramentas e conteúdos."}
      </p>
      <Link href="/planos" className="mt-5"><Button>Ver planos</Button></Link>
    </div>
  );
}
