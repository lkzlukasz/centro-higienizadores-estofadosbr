"use client";
import { accessUntilText } from "@/lib/subscription-text";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, CreditCard, Crown, GraduationCap, Lock, Minus, Sparkles } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { BILLING_PERIODS, KIND_TITLES, SUB_STATUS, type Feature } from "@/components/plans/types";
import { Button } from "@/components/ui/button";
import { Alert, Badge, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, money } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Plan, PlanFeature } from "@/lib/types";

interface Sub { id: string; status: string; source: string; started_at: string; current_period_end: string | null; canceled_at: string | null; plans: { name: string } | null }
interface PlanCourse { plan_id: string; courses: { title: string; status: string } | null }
interface Payments { provider?: string | null; checkout_enabled?: boolean; contact_message?: string | null }

export default function PlansPage() {
  return <Suspense><PlansView /></Suspense>;
}

function PlansView() {
  const { profile, isStaff } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const [online, setOnline] = useState<{ provider: string | null; enabled: boolean }>({ provider: null, enabled: false });
  const [mpPlan, setMpPlan] = useState<Plan | null>(null);
  const [payerEmail, setPayerEmail] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [redirecting, setRedirecting] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [pf, setPf] = useState<PlanFeature[]>([]);
  const [courses, setCourses] = useState<PlanCourse[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [payments, setPayments] = useState<Payments>({});
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState<Plan | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const s = createClient();
    const [p, f, x, c, sb, pay] = await Promise.all([
      s.from("plans").select("*").eq("is_active", true).order("sort_order"),
      s.from("features").select("*").order("sort_order"),
      s.from("plan_features").select("*"),
      s.from("plan_courses").select("plan_id, courses(title, status)"),
      s.from("subscriptions").select("id, status, source, started_at, current_period_end, canceled_at, plans(name)").eq("user_id", profile.id).order("created_at", { ascending: false }),
      s.from("app_settings").select("value").eq("key", "payments").maybeSingle(),
    ]);
    if (p.error) toast.error(friendlyError(p.error));
    setPlans((p.data as Plan[]) ?? []); setFeatures((f.data as Feature[]) ?? []); setPf((x.data as PlanFeature[]) ?? []);
    setCourses((c.data as unknown as PlanCourse[]) ?? []); setSubs((sb.data as unknown as Sub[]) ?? []);
    setPayments((pay.data?.value as Payments) ?? {}); setLoading(false);
  }, [profile.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/assinatura/config").then((r) => r.json()).then((d) => setOnline({ provider: d.provider ?? null, enabled: !!d.enabled })).catch(() => {}); }, []);

  // Volta da página de pagamento: a Stripe avisa o servidor em segundos; recarrega até o plano aparecer.
  const result = search.get("pagamento");
  useEffect(() => {
    if (result !== "sucesso") return;
    let n = 0;
    const preapprovalId = search.get("preapproval_id");
    const sync = () => fetch("/api/assinatura/sincronizar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preapprovalId }) }).catch(() => {});
    sync();
    const t = setInterval(async () => { n++; await sync(); load(); router.refresh(); if (n >= 6) clearInterval(t); }, 4000);
    return () => clearInterval(t);
  }, [result, load, router, search]);

  async function goTo(endpoint: string, body: object, key: string) {
    setRedirecting(key);
    try {
      const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) { setRedirecting(null); return toast.error(d.error ?? "Não foi possível continuar. Tente novamente."); }
      window.location.href = d.url;
    } catch { setRedirecting(null); toast.error("Sem conexão. Verifique a internet e tente novamente."); }
  }

  const cell = useMemo(() => {
    const m = new Map<string, PlanFeature>();
    for (const x of pf) m.set(`${x.plan_id}:${x.feature_key}`, x);
    return (planId: string, key: string) => m.get(`${planId}:${key}`);
  }, [pf]);

  async function request() {
    if (!requesting) return;
    setSending(true);
    const { data, error } = await createClient().rpc("request_plan_upgrade", { p_plan: requesting.id, p_message: message });
    setSending(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Pedido enviado! Nossa equipe vai responder na Central de suporte.");
    router.push(`/suporte?t=${data}`);
  }

  const current = plans.find((p) => p.id === profile.plan_id);
  const gatewaySub = subs.find((s) => s.source === "gateway" && ["active", "trialing", "past_due"].includes(s.status));

  function subscribe(p: Plan) {
    if (online.provider === "mercadopago") { setPayerEmail(profile.email ?? ""); setMpPlan(p); }
    else goTo("/api/assinatura/checkout", { planId: p.id }, p.id);
  }
  async function cancelMp() {
    setCanceling(true);
    const r = await fetch("/api/assinatura/cancelar", { method: "POST" });
    const d = await r.json().catch(() => ({}));
    setCanceling(false); setCancelOpen(false);
    if (!r.ok) return toast.error(d.error ?? "Não foi possível cancelar.");
    toast.success(d.periodEnd
      ? `Assinatura cancelada. Nenhuma nova cobrança será feita e seu plano continua liberado até ${dateBR(d.periodEnd)}.`
      : "Assinatura cancelada. Nenhuma nova cobrança será feita.");
    load(); router.refresh();
  }
  const groups = (["module", "feature", "limit"] as const).map((k) => ({ kind: k, items: features.filter((f) => f.kind === k) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Planos e assinaturas" description="Compare os planos e veja o que cada um libera na plataforma." />
      {result === "sucesso" && <div className="mb-6"><Alert tone="green">Pagamento recebido! Seu plano é liberado automaticamente em alguns segundos. Se não aparecer, atualize a página.</Alert></div>}
      {result === "cancelado" && <div className="mb-6"><Alert tone="amber">O pagamento não foi concluído. Nada foi cobrado; você pode tentar de novo quando quiser.</Alert></div>}
      {current && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-brand-100 text-brand-600"><Crown className="size-5" /></span>
            <div><p className="text-sm text-slate-500">Seu plano atual</p><p className="text-lg font-bold text-navy-900">{current.name}</p></div></div>
          <div className="flex flex-wrap items-center gap-2">
            {isStaff && <Badge tone="blue">Equipe: acesso total, independente do plano</Badge>}
            {gatewaySub && <>
              {gatewaySub.status === "past_due" && <Badge tone="red">Pagamento pendente: atualize o cartão</Badge>}
              {gatewaySub.canceled_at
                ? <Badge tone="amber">{accessUntilText(gatewaySub.current_period_end)}</Badge>
                : online.provider === "mercadopago"
                ? <Button variant="secondary" onClick={() => setCancelOpen(true)}>Cancelar assinatura</Button>
                : <Button variant="secondary" loading={redirecting === "portal"} onClick={() => goTo("/api/assinatura/portal", {}, "portal")}><CreditCard className="size-4" />Gerenciar assinatura</Button>}
            </>}
          </div>
        </div>
      )}

      {loading ? <div className="grid gap-5 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="skeleton h-96" />)}</div> : (
        <>
          <div className={cn("grid gap-5", plans.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
            {plans.map((p) => {
              const isCurrent = p.id === profile.plan_id;
              const planCourses = courses.filter((c) => c.plan_id === p.id && c.courses?.status === "published");
              return (
                <article key={p.id} className={cn("card relative flex flex-col p-6", p.highlight && "ring-2 ring-brand-500")}>
                  {p.highlight && <span className="absolute -top-3 left-6 flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white"><Sparkles className="size-3.5" />Recomendado</span>}
                  <h2 className="text-xl font-bold text-navy-900">{p.name}</h2>
                  {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
                  <p className="mt-4">
                    {p.is_free ? <span className="text-3xl font-extrabold text-navy-900">Grátis</span>
                      : p.price != null ? <><span className="text-3xl font-extrabold text-navy-900">{money(p.price)}</span>{p.billing_period && <span className="text-sm text-slate-500"> / {BILLING_PERIODS[p.billing_period]}</span>}</>
                      : <span className="text-lg font-semibold text-slate-500">Valor sob consulta</span>}
                  </p>
                  <ul className="mt-5 flex-1 space-y-2 text-sm">
                    {p.benefits.map((b) => <li key={b} className="flex gap-2 text-slate-700"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{b}</li>)}
                    {planCourses.map((c) => <li key={c.courses!.title} className="flex gap-2 text-slate-700"><GraduationCap className="mt-0.5 size-4 shrink-0 text-brand-600" />Curso: {c.courses!.title}</li>)}
                  </ul>
                  <div className="mt-6">
                    {isCurrent ? <Button variant="secondary" className="w-full" disabled>Plano atual</Button>
                      : p.is_free ? <p className="text-center text-xs text-slate-500">Plano disponível para todas as contas.</p>
                      : online.enabled && p.price != null && p.billing_period && p.billing_period !== "one_time"
                        ? <>
                            <Button className="w-full" loading={redirecting === p.id} disabled={!!gatewaySub || !!redirecting}
                              onClick={() => subscribe(p)}><CreditCard className="size-4" />Assinar agora</Button>
                            <p className="mt-2 flex items-center justify-center gap-1 text-center text-xs text-slate-500"><Lock className="size-3" />Pagamento seguro pelo {online.provider === "mercadopago" ? "Mercado Pago" : "Stripe"} · cancele quando quiser</p>
                          </>
                        : <Button className="w-full" onClick={() => { setRequesting(p); setMessage(""); }}>Quero assinar</Button>}
                  </div>
                </article>
              );
            })}
          </div>

          {plans.length > 0 && groups.length > 0 && (
            <section className="card mt-8 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <caption className="px-5 pt-5 text-left text-lg font-bold text-navy-900">Comparação detalhada</caption>
                <thead><tr className="border-b border-slate-200 text-left">
                  <th className="px-5 py-3 font-medium text-slate-500">Recurso</th>
                  {plans.map((p) => <th key={p.id} className={cn("px-4 py-3 text-center font-semibold text-navy-900", p.id === profile.plan_id && "bg-brand-50")}>{p.name}</th>)}
                </tr></thead>
                {groups.map((g) => (
                  <tbody key={g.kind}>
                    <tr><th colSpan={plans.length + 1} className="bg-slate-50 px-5 py-2 text-left text-xs font-bold uppercase tracking-wider text-slate-500">{KIND_TITLES[g.kind]}</th></tr>
                    {g.items.map((f) => (
                      <tr key={f.key} className="border-b border-slate-100">
                        <td className="px-5 py-2.5 text-slate-700"><span className="font-medium">{f.label}</span>{f.description && <span className="block text-xs text-slate-400">{f.description}</span>}</td>
                        {plans.map((p) => {
                          const v = cell(p.id, f.key);
                          const on = !!v?.enabled;
                          return (
                            <td key={p.id} className={cn("px-4 py-2.5 text-center", p.id === profile.plan_id && "bg-brand-50/60")}>
                              {f.kind === "limit"
                                ? (on ? <span className="font-semibold text-navy-900">{v?.limit_value == null ? "Ilimitado" : v.limit_value}</span> : <Minus className="mx-auto size-4 text-slate-300" aria-label="Não incluso" />)
                                : on ? <Check className="mx-auto size-5 text-emerald-600" aria-label="Incluso" /> : <Minus className="mx-auto size-4 text-slate-300" aria-label="Não incluso" />}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </section>
          )}

          {subs.length > 0 && (
            <section className="card mt-8 p-5">
              <h2 className="font-semibold text-navy-900">Histórico de assinaturas</h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {subs.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="font-medium text-navy-900">{s.plans?.name ?? "Plano"}</span>
                    <span className="text-slate-500">desde {dateBR(s.started_at)}{s.current_period_end && ` · até ${dateBR(s.current_period_end)}`}{s.canceled_at && (s.status === "active" ? ` · cancelada em ${dateBR(s.canceled_at)}` : ` · encerrada em ${dateBR(s.canceled_at)}`)}</span>
                    <Badge tone={SUB_STATUS[s.status]?.tone ?? "slate"}>{SUB_STATUS[s.status]?.label ?? s.status}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <Modal open={!!mpPlan} onClose={() => setMpPlan(null)} title={`Assinar o plano ${mpPlan?.name ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setMpPlan(null)}>Cancelar</Button>
          <Button loading={redirecting === mpPlan?.id} onClick={() => mpPlan && goTo("/api/assinatura/checkout", { planId: mpPlan.id, payerEmail }, mpPlan.id)}><CreditCard className="size-4" />Ir para o Mercado Pago</Button></>}>
        <div className="space-y-4 text-sm">
          <p className="text-slate-600">Você será levado ao <b>Mercado Pago</b> para cadastrar o cartão. A cobrança de <b>{mpPlan?.price != null ? money(mpPlan.price) : ""}</b> se repete automaticamente a cada {mpPlan?.billing_period ? BILLING_PERIODS[mpPlan.billing_period] : "período"}, e você pode cancelar quando quiser aqui nesta página.</p>
          <div><label className="label" htmlFor="mp-email">E-mail da sua conta Mercado Pago</label>
            <input id="mp-email" type="email" className="input" value={payerEmail} onChange={(e) => setPayerEmail(e.target.value)} autoComplete="email" />
            <p className="mt-1 text-xs text-slate-500">Use o mesmo e-mail com que você entra no Mercado Pago.</p></div>
          <p className="text-xs text-slate-500">O plano é liberado automaticamente assim que o pagamento for aprovado.</p>
        </div>
      </Modal>

      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={cancelMp} loading={canceling} danger
        title="Cancelar assinatura" confirmLabel="Cancelar assinatura"
        message={`A cobrança mensal é interrompida e você continua com o plano até ${gatewaySub?.current_period_end ? dateBR(gatewaySub.current_period_end) : "o fim do período já pago"}. Depois disso, a conta volta para o plano gratuito. Seus orçamentos, serviços e lançamentos continuam salvos.`} />

      <Modal open={!!requesting} onClose={() => setRequesting(null)} title={`Assinar o plano ${requesting?.name ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setRequesting(null)}>Cancelar</Button><Button onClick={request} loading={sending}>Enviar pedido</Button></>}>
        <div className="space-y-4">
          <Alert tone="blue">{payments.contact_message || "Nossa equipe vai entrar em contato pela Central de suporte para combinar a assinatura."}</Alert>
          <p className="text-sm text-slate-600">O pagamento on-line ainda não está disponível. Ao enviar, abrimos um chamado de assinatura e a equipe responde por lá com as condições. O plano é liberado assim que a assinatura for confirmada.</p>
          <div><label className="label" htmlFor="up-msg">Mensagem (opcional)</label>
            <textarea id="up-msg" className="input min-h-24" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex.: prefiro pagamento anual; melhor horário para contato…" /></div>
        </div>
      </Modal>
    </>
  );
}
