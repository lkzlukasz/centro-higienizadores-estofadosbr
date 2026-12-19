"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpenCheck, Calculator, CreditCard, GraduationCap, LifeBuoy, MousePointerClick, Star, UserPlus, Users, Wrench } from "lucide-react";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { num } from "@/lib/format";

interface Stats {
  users_total: number; users_30d: number; users_by_plan: { plan: string; total: number }[]; active_subscriptions: number;
  tickets_open: number; reviews_pending: number; mentorship_pending: number; lessons_completed_30d: number;
  quotes_30d: number; services_30d: number; product_clicks: number; signups_series: { month: string; total: number }[];
}

export default function AdminOverview() {
  const [s, setS] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    createClient().rpc("admin_platform_stats").then(({ data, error }) => { if (error) setError(friendlyError(error)); else setS(data as Stats); });
  }, []);
  const loading = !s && !error;
  return (
    <>
      <PageHeader title="Visão geral da plataforma" description="Indicadores gerais de uso." />
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Usuários cadastrados" icon={Users} value={num(s?.users_total)} hint={`${num(s?.users_30d)} nos últimos 30 dias`} />
        <StatCard loading={loading} label="Assinaturas ativas" icon={CreditCard} tone="brand" value={num(s?.active_subscriptions)} />
        <StatCard loading={loading} label="Aulas concluídas (30 dias)" icon={BookOpenCheck} tone="green" value={num(s?.lessons_completed_30d)} />
        <StatCard loading={loading} label="Cliques em produtos" icon={MousePointerClick} value={num(s?.product_clicks)} />
        <StatCard loading={loading} label="Orçamentos (30 dias)" icon={Calculator} value={num(s?.quotes_30d)} />
        <StatCard loading={loading} label="Serviços registrados (30 dias)" icon={Wrench} value={num(s?.services_30d)} />
        <Link href="/admin/tickets"><StatCard loading={loading} label="Tickets em aberto" icon={LifeBuoy} tone={s?.tickets_open ? "red" : "navy"} value={num(s?.tickets_open)} hint="Clique para atender" /></Link>
        <Link href="/admin/mentorias"><StatCard loading={loading} label="Mentorias a agendar" icon={GraduationCap} tone="brand" value={num(s?.mentorship_pending)} /></Link>
        <Link href="/admin/avaliacoes"><StatCard loading={loading} label="Avaliações pendentes" icon={Star} tone="brand" value={num(s?.reviews_pending)} /></Link>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-bold text-navy-900"><UserPlus className="size-4" />Novos cadastros por mês</h2>
          <div className="mt-4 h-64">{s && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.signups_series} margin={{ left: -20 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><Tooltip />
                <Bar dataKey="total" name="Cadastros" fill="#0f2547" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>)}</div>
        </section>
        <section className="card p-5">
          <h2 className="font-bold text-navy-900">Usuários por plano</h2>
          <ul className="mt-4 space-y-3">{s?.users_by_plan.map((p) => (
            <li key={p.plan}><div className="flex justify-between text-sm"><span className="text-slate-600">{p.plan}</span><b className="text-navy-900">{num(p.total)}</b></div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${s.users_total ? (p.total / s.users_total) * 100 : 0}%` }} /></div></li>))}</ul>
        </section>
      </div>
    </>
  );
}
