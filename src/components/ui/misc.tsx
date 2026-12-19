import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint, tone = "navy", loading }: {
  label: string; value: ReactNode; icon: LucideIcon; hint?: ReactNode; tone?: "navy" | "brand" | "green" | "red"; loading?: boolean;
}) {
  const tones = {
    navy: "bg-navy-100 text-navy-700", brand: "bg-brand-100 text-brand-600",
    green: "bg-emerald-100 text-emerald-700", red: "bg-rose-100 text-rose-700",
  };
  return (
    <div className="card animate-fade-in p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tones[tone])}><Icon className="size-[18px]" /></span>
      </div>
      {loading ? <div className="skeleton mt-3 h-8 w-32" /> : <p className="mt-2 text-2xl font-bold tracking-tight text-navy-900">{value}</p>}
      {hint && !loading && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "red" | "amber" | "blue" | "brand" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700", green: "bg-emerald-100 text-emerald-800", red: "bg-rose-100 text-rose-800",
    amber: "bg-amber-100 text-amber-800", blue: "bg-navy-100 text-navy-700", brand: "bg-brand-100 text-brand-600",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-navy-50 text-navy-600"><Icon className="size-6" /></span>
      <p className="mt-3 font-semibold text-navy-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Alert({ children, tone = "red" }: { children: ReactNode; tone?: "red" | "green" | "amber" | "blue" }) {
  const tones = {
    red: "border-rose-200 bg-rose-50 text-rose-800", green: "border-emerald-200 bg-emerald-50 text-emerald-800",
    amber: "border-amber-200 bg-amber-50 text-amber-900", blue: "border-navy-100 bg-navy-50 text-navy-800",
  };
  return <div role="alert" className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}
