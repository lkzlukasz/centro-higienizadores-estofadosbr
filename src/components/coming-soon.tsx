import { Hammer } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";

/** Página provisória enquanto o módulo é entregue na etapa indicada. */
export function ComingSoon({ title, stage, description }: { title: string; stage: number; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-navy-50 text-navy-600"><Hammer className="size-6" /></span>
        <p className="mt-4 font-bold text-navy-900">Módulo em desenvolvimento · Etapa {stage}</p>
        <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      </div>
    </>
  );
}
