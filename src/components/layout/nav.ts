import {
  BadgeCheck, BookOpen, Calculator, Users, CalendarDays, CreditCard, GraduationCap, LayoutDashboard, LifeBuoy, Package, Star,
  UserCircle, Wallet, Wrench, type LucideIcon,
} from "lucide-react";

import type { AreaId } from "@/lib/areas";

export interface NavItem { href: string; label: string; icon: LucideIcon; feature?: string; flag?: string; group?: string; badge?: string; areas?: AreaId[] }

/** Páginas que só existem na área Casa (higienização). */
export const CASA_ONLY_PATHS = ["/cursos", "/mentorias", "/produtos"];

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, feature: "module.dashboard", group: "Gestão" },
  { href: "/orcamentos", label: "Calculadora de orçamentos", icon: Calculator, feature: "module.calculator", group: "Gestão" },
  { href: "/orcamentos/clientes", label: "Clientes", icon: Users, feature: "module.calculator", group: "Gestão" },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, feature: "module.services", group: "Gestão" },
  { href: "/servicos", label: "Serviços realizados", icon: Wrench, feature: "module.services", group: "Gestão" },
  { href: "/financeiro", label: "Gestão financeira", icon: Wallet, feature: "module.finance", group: "Gestão" },
  { href: "/cursos", label: "Curso", icon: BookOpen, feature: "module.courses", group: "Bônus e apoio", badge: "Bônus", areas: ["casa"] },
  { href: "/mentorias", label: "Mentorias", icon: GraduationCap, feature: "module.mentorships", flag: "mentorships_enabled", group: "Bônus e apoio", areas: ["casa"] },
  { href: "/produtos", label: "Produtos e equipamentos", icon: Package, feature: "module.products", flag: "products_enabled", group: "Bônus e apoio", areas: ["casa"] },
  { href: "/avaliacoes", label: "Avaliações", icon: Star, feature: "module.reviews", flag: "reviews_enabled", group: "Bônus e apoio" },
  { href: "/suporte", label: "Central de suporte", icon: LifeBuoy, feature: "module.support", group: "Bônus e apoio" },
  { href: "/conta", label: "Minha conta", icon: UserCircle, group: "Conta" },
  { href: "/planos", label: "Planos e assinaturas", icon: CreditCard, group: "Conta" },
];

export const ADMIN_NAV: NavItem = { href: "/admin", label: "Painel administrativo", icon: BadgeCheck };
