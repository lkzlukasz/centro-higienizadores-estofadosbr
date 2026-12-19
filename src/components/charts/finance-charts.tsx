"use client";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { money, monthLabel } from "@/lib/format";

export interface MonthPoint { month: string; income: number; expense: number; services: number; service_revenue: number }

const axis = { fontSize: 12, fill: "#64748b" };
const compact = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(v));

export function RevenueChart({ data }: { data: MonthPoint[] }) {
  const d = data.map((p) => ({ ...p, label: monthLabel(p.month) }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={d} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={compact} width={56} />
        <Tooltip formatter={(v) => money(Number(v))} cursor={{ fill: "#f2f5fa" }} contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar name="Entradas" dataKey="income" fill="#0f2547" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar name="Saídas" dataKey="expense" fill="#f47316" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BalanceChart({ data }: { data: MonthPoint[] }) {
  let acc = 0;
  const d = data.map((p) => { acc += Number(p.income) - Number(p.expense); return { label: monthLabel(p.month), saldo: Math.round(acc * 100) / 100 }; });
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={d} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="g-bal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f47316" stopOpacity={0.35} /><stop offset="1" stopColor="#f47316" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={compact} width={56} />
        <Tooltip formatter={(v) => money(Number(v))} contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }} />
        <Area name="Saldo acumulado (12 meses)" type="monotone" dataKey="saldo" stroke="#e0610e" strokeWidth={2.5} fill="url(#g-bal)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ServicesChart({ data }: { data: MonthPoint[] }) {
  const d = data.map((p) => ({ label: monthLabel(p.month), services: Number(p.services) }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={d} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip cursor={{ fill: "#f2f5fa" }} contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }} />
        <Bar name="Serviços concluídos" dataKey="services" fill="#2d5a96" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
