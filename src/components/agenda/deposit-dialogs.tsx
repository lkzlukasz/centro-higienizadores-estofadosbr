"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { friendlyError } from "@/lib/errors";
import { money } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

export type ServiceWithMoney = { id: string; client_name: string; amount: number; deposit_amount: number; status: string };

const balanceOf = (s: ServiceWithMoney) => Math.max(Number(s.amount) - Number(s.deposit_amount), 0);

function MoneyLines({ s }: { s: ServiceWithMoney }) {
  return (
    <dl className="space-y-1 rounded-xl bg-slate-50 p-3 tabular-nums">
      <div className="flex justify-between"><dt>Valor do serviço</dt><dd>{money(s.amount)}</dd></div>
      {Number(s.deposit_amount) > 0 && <div className="flex justify-between"><dt>Sinal já recebido</dt><dd>− {money(s.deposit_amount)}</dd></div>}
      <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-navy-900"><dt>Saldo a lançar</dt><dd>{money(balanceOf(s))}</dd></div>
    </dl>
  );
}

/** Serviço concluído: lança no financeiro só o saldo (valor − sinal). */
export function CompleteServiceDialog({ service, onClose, onDone }: {
  service: ServiceWithMoney | null; onClose: () => void; onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  async function confirm() {
    if (!service) return;
    setBusy(true);
    const { data, error } = await createClient().rpc("register_service_income", { p_service: service.id });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    if (data === null) toast.success("Serviço já quitado pelo sinal.");
    else toast.success(Number(service.deposit_amount) > 0 ? `Saldo de ${money(balanceOf(service))} lançado no financeiro.` : "Receita lançada no financeiro.");
    onClose(); onDone();
  }
  async function settledOutside() {
    if (!service) return;
    setBusy(true);
    const { error } = await createClient().from("services").update({ settled_outside: true }).eq("id", service.id);
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Ok, nada foi lançado. O serviço sai dos valores a receber.");
    onClose(); onDone();
  }
  const paidOff = service ? balanceOf(service) <= 0 : false;
  return (
    <Modal open={!!service} onClose={onClose} title="Serviço concluído" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Agora não</Button>
        {!paidOff && <Button variant="ghost" onClick={settledOutside} disabled={busy}>Já lancei à mão</Button>}
        <Button onClick={confirm} loading={busy}>{paidOff ? "Ok" : "Lançar no financeiro"}</Button></>}>
      {service && <div className="space-y-3 text-sm text-slate-600">
        <p>{paidOff ? <>O serviço de <b>{service.client_name}</b> já foi pago pelo sinal. Nada mais será lançado.</>
          : <>Lançar o saldo de <b>{service.client_name}</b> como entrada no financeiro? O sistema impede lançamentos duplicados.</>}</p>
        <MoneyLines s={service} />
      </div>}
    </Modal>
  );
}

/** Serviço cancelado com sinal: manter o sinal como receita ou registrar a devolução. */
export function CancelDepositDialog({ service, onClose, onDone }: {
  service: ServiceWithMoney | null; onClose: () => void; onDone: () => void;
}) {
  const [busy, setBusy] = useState<"" | "keep" | "refund">("");
  async function resolve(action: "keep" | "refund") {
    if (!service) return;
    setBusy(action);
    const { error } = await createClient().rpc("resolve_service_deposit", { p_service: service.id, p_action: action });
    setBusy("");
    if (error) return toast.error(friendlyError(error));
    toast.success(action === "refund"
      ? `Devolução de ${money(service.deposit_amount)} lançada como saída no financeiro.`
      : "O sinal continua registrado como receita.");
    onClose(); onDone();
  }
  return (
    <Modal open={!!service} onClose={onClose} title="Serviço cancelado: e o sinal?" size="sm"
      footer={<><Button variant="secondary" onClick={() => resolve("keep")} loading={busy === "keep"} disabled={!!busy}>Manter o sinal</Button>
        <Button variant="danger" onClick={() => resolve("refund")} loading={busy === "refund"} disabled={!!busy}>Registrar devolução</Button></>}>
      {service && <p className="text-sm text-slate-600">
        <b>{service.client_name}</b> pagou um sinal de <b>{money(service.deposit_amount)}</b>. Se você devolveu o valor ao cliente,
        registre a devolução: ela entra como saída no financeiro. Se ficou com o sinal, ele continua como receita.
      </p>}
    </Modal>
  );
}
