"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, LogOut, Menu, X } from "lucide-react";
import { AssistantWidget } from "@/components/assistant/assistant-widget";
import { Logo } from "@/components/logo";
import { useSession } from "@/components/session-provider";
import { storageKey } from "@/lib/assistant";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";
import { BrandGreeting } from "./brand-greeting";
import { AreaIcon } from "@/components/areas/area-icon";
import { areaById, areaStyle, showsForArea } from "@/lib/areas";
import { ADMIN_NAV, CASA_ONLY_PATHS, NAV, type NavItem } from "./nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { area, isStaff } = useSession();
  useEffect(() => setOpen(false), [pathname]);
  const blocked = !isStaff && area !== null && area !== "casa" && CASA_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <div className="min-h-dvh lg:pl-72" style={areaStyle(area) as React.CSSProperties | undefined}>
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-navy-900 text-navy-100 transition-transform duration-200 lg:translate-x-0",
        open ? "translate-x-0 shadow-2xl" : "-translate-x-full")}>
        <div className="flex h-[72px] items-center justify-between border-b border-white/5 px-5">
          <Link href="/dashboard"><Logo dark /></Link>
          <button className="rounded-lg p-1.5 text-navy-100 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X className="size-5" />
          </button>
        </div>
        <AreaChip />
        <SidebarNav />
        <SidebarFooter />
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-navy-950/50 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}

      {/* Topbar mobile */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <button className="rounded-lg p-2 text-navy-800 hover:bg-slate-100" onClick={() => setOpen(true)} aria-label="Abrir menu">
          <Menu className="size-6" />
        </button>
        <Logo compact />
        <span className="w-10" />
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10"><BrandGreeting />{blocked ? <NotInArea /> : children}</main>
      <AssistantWidget />
    </div>
  );
}

function SidebarNav() {
  const pathname = usePathname();
  const { has, isStaff, flag, area } = useSession();
  const items: NavItem[] = (isStaff ? [...NAV, ADMIN_NAV] : NAV)
    .filter((i) => !i.flag || flag(i.flag) || isStaff)
    .filter((i) => isStaff || showsForArea(i.areas, area));
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {items.map((item, i) => {
        const heading = item.group && item.group !== items[i - 1]?.group ? item.group : null;
        const active = activeHref(items, pathname) === item.href;
        const locked = item.feature ? !has(item.feature) : false;
        const Icon = item.icon;
        return (
          <div key={item.href}>
          {heading && <p className={cn("px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-navy-100/40", i > 0 && "mt-4")}>{heading}</p>}
          <Link href={item.href}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              active ? "bg-white/10 text-white" : "text-navy-100/75 hover:bg-white/5 hover:text-white",
              item.href === "/admin" && "mt-3 border-t border-white/5 pt-3.5")}>
            <span className={cn("grid size-8 place-items-center rounded-lg transition",
              active ? "bg-brand-500 text-white shadow-lg shadow-brand-500/30" : "bg-white/5 text-navy-100/80 group-hover:text-white")}>
              <Icon className="size-[17px]" />
            </span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-400">{item.badge}</span>}
            {locked && <Lock className="size-3.5 text-navy-100/50" />}
          </Link>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const { profile, plan } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try { sessionStorage.removeItem(storageKey(profile.id)); } catch { /* armazenamento indisponível */ }
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }
  const initials = (profile.full_name || profile.email || "?").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="border-t border-white/5 p-4">
      <div className="flex items-center gap-3">
        {profile.avatar_url
          ? <img src={profile.avatar_url} alt="" className="size-10 rounded-full object-cover" />
          : <span className="grid size-10 place-items-center rounded-full bg-navy-700 text-sm font-bold text-white">{initials}</span>}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{profile.full_name || "Meu perfil"}</p>
          <Link href="/planos" className="text-xs font-semibold text-brand-400 hover:underline">Plano {plan?.name ?? "—"}</Link>
        </div>
        <button onClick={signOut} disabled={busy} className="rounded-lg p-2 text-navy-100/70 hover:bg-white/10 hover:text-white" title="Sair" aria-label="Sair">
          <LogOut className="size-[18px]" />
        </button>
      </div>
    </div>
  );
}

/** Item do menu mais específico que corresponde ao endereço atual. */
function activeHref(items: NavItem[], pathname: string): string | undefined {
  return items.map((i) => i.href)
    .filter((h) => pathname === h || pathname.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
}

/** Área do prestador, com a cor dela, no topo do menu. */
function AreaChip() {
  const { area, isStaff } = useSession();
  if (!area && !isStaff) return null;
  const a = area ? areaById(area) : null;
  return (
    <div className="mx-3 mt-4 flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-brand-500 text-white">{a ? <AreaIcon area={a.id} className="size-4" /> : "·"}</span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-navy-100/50">Área {a ? a.name : "· equipe"}</p>
        <p className="truncate text-xs font-medium text-white">{a ? a.tagline : "Sem área: vendo tudo"}</p>
      </div>
      {isStaff && <Link href="/escolher-area" className="text-xs font-semibold text-brand-400 hover:underline">Trocar</Link>}
    </div>
  );
}

function NotInArea() {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-xl font-bold text-navy-900">Disponível só na área Casa</h1>
      <p className="mt-2 text-slate-600">Curso, mentorias e produtos são da área de higienização. As ferramentas de gestão estão no menu ao lado.</p>
      <Link href="/dashboard" className="mt-5 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Ir para o painel</Link>
    </div>
  );
}

