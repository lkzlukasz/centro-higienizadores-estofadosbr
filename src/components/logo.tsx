import { cn } from "@/lib/cn";

/** Marca tipográfica: selo "CP" + nome oficial + selo "Vivendo de Higienização". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10", className)} aria-hidden>
      <defs>
        <linearGradient id="lg-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fb8f3c" /><stop offset="1" stopColor="#e0610e" /></linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#0a1a33" />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" fill="none" stroke="url(#lg-o)" strokeOpacity=".7" strokeWidth="1.5" />
      <path d="M14 29.5c0-6.4 4.4-11 10.4-11 2.7 0 4.9.9 6.6 2.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M11 33h26" stroke="url(#lg-o)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="34.5" cy="17" r="2.4" fill="url(#lg-o)" />
      <circle cx="29.5" cy="13.5" r="1.4" fill="#fb8f3c" fillOpacity=".75" />
    </svg>
  );
}

export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark className="size-10 shrink-0" />
      {!compact && (
        <div className="leading-tight">
          <p className={cn("font-display text-[13px] font-extrabold uppercase tracking-wide", dark ? "text-white" : "text-navy-900")}>
            Centro Profissional
          </p>
          <p className={cn("text-[10.5px] font-medium", dark ? "text-navy-100/70" : "text-slate-500")}>
            de Formação de Higienizadores de Estofados
          </p>
        </div>
      )}
    </div>
  );
}

export function Seal({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-brand-400/40 bg-brand-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-400", className)}>
      ★ Vivendo de Higienização
    </span>
  );
}
