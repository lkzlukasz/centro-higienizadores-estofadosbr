"use client";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { BRAND } from "@/lib/brand";
import { greetingFor, phraseForDay } from "@/lib/greeting";

/** Assinatura da marca nas telas logadas: data, saudação pela hora e frase do dia. */
export function BrandGreeting() {
  const { profile } = useSession();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <div className="h-12" aria-hidden />;

  const first = (profile.full_name ?? "").trim().split(/\s+/)[0];
  const date = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="mb-6 flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-2.5 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="text-navy-900">
        <span className="font-semibold">{greetingFor(now.getHours())}{first ? `, ${first}` : ""}!</span>
        <span className="ml-2 text-slate-500 first-letter:uppercase">{date}</span>
      </p>
      <p className="flex items-start gap-1.5 text-slate-600 sm:max-w-[55%] sm:text-right">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand-500 sm:order-last" aria-hidden />
        <span><span className="italic">{phraseForDay(now.getDate())}</span> <span className="whitespace-nowrap text-xs font-semibold text-brand-600">· {BRAND.name}</span></span>
      </p>
    </div>
  );
}
