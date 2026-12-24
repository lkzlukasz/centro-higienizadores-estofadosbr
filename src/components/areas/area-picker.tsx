"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, GraduationCap } from "lucide-react";
import { AreaIcon } from "@/components/areas/area-icon";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { AREAS, areaById, type AreaId } from "@/lib/areas";
import { createClient } from "@/lib/supabase/client";

/** Primeiro acesso: o prestador escolhe a área em que atua. A escolha fica salva na conta. */
export function AreaPicker({ current, isStaff, firstName }: { current: AreaId | null; isStaff: boolean; firstName: string }) {
  const router = useRouter();
  const [picked, setPicked] = useState<AreaId | null>(current);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!picked) return;
    setSaving(true);
    const { error } = await createClient().auth.updateUser({ data: { service_area: picked } });
    setSaving(false); setConfirm(false);
    if (error) return toast.error(/AREA_LOCKED/.test(error.message) ? "Sua área já foi escolhida e não pode ser trocada. Fale com o suporte." : "Não foi possível salvar a sua área. Tente de novo.");
    toast.success(`Pronto! Sua área é ${areaById(picked).name}.`);
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-navy-50 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Logo />
        <h1 className="mt-10 text-3xl font-extrabold text-navy-900 sm:text-4xl">{firstName ? `${firstName}, em` : "Em"} qual área você presta serviço?</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Escolha a sua área para montar o seu painel com orçamentos, agenda, clientes e financeiro.
          {isStaff ? " Como equipe, você pode trocar de área para ver como cada uma fica." : " Essa escolha não pode ser trocada depois."}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a) => {
            const active = picked === a.id;
            return (
              <button key={a.id} type="button" onClick={() => setPicked(a.id)} aria-pressed={active}
                className="group relative rounded-2xl border-2 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                style={{ borderColor: active ? a.colors[500] : "transparent" }}>
                <span className="grid size-12 place-items-center rounded-xl text-white" style={{ background: a.colors[500] }}><AreaIcon area={a.id} className="size-6" /></span>
                <h2 className="mt-4 text-lg font-bold text-navy-900">{a.name}</h2>
                <p className="mt-1 text-sm text-slate-600">{a.examples}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold" style={{ color: a.colors[600] }}>
                  {a.hasCourse ? <><GraduationCap className="size-4" /> Ferramentas completas + curso de bônus</> : <>Orçamentos, agenda, clientes e financeiro</>}
                </p>
                {active && <CheckCircle2 className="absolute right-4 top-4 size-6" style={{ color: a.colors[500] }} />}
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button disabled={!picked} loading={saving} onClick={() => (isStaff ? save() : setConfirm(true))}>Continuar</Button>
          {isStaff && <Button variant="secondary" onClick={() => router.push("/dashboard")}>Voltar ao painel</Button>}
        </div>
      </div>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={save} loading={saving}
        title={picked ? `Confirmar a área ${areaById(picked).name}?` : "Confirmar área"} confirmLabel="Confirmar"
        message="Depois de confirmar, não dá para trocar de área. Se escolheu errado, fale com o suporte." />
    </div>
  );
}
