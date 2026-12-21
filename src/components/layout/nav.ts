import {
  BadgeCheck, BookOpen, Calculator, CalendarDays, CreditCard, GraduationCap, LayoutDashboard, LifeBuoy, Package, Star,
  UserCircle, Wallet, Wrench, type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; feature?: string; flag?: string }

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, feature: "module.dashboard" },
  { href: "/cursos", label: "Cursos", icon: BookOpen, feature: "module.courses" },
  { href: "/mentorias", label: "Mentorias", icon: GraduationCap, feature: "module.mentorships", flag: "mentorships_enabled" },
  { href: "/orcamentos", label: "Calculadora de orçamentos", icon: Calculator, feature: "module.calculator" },
  { href: "/financeiro", label: "Gestão financeira", icon: Wallet, feature: "module.finance" },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, feature: "module.services" },
  { href: "/servicos", label: "Serviços realizados", icon: Wrench, feature: "module.services" },
  { href: "/produtos", label: "Produtos e equipamentos", icon: Package, feature: "module.products", flag: "products_enabled" },
  { href: "/avaliacoes", label: "Avaliações", icon: Star, feature: "module.reviews", flag: "reviews_enabled" },
  { href: "/suporte", label: "Central de suporte", icon: LifeBuoy, feature: "module.support" },
  { href: "/conta", label: "Minha conta", icon: UserCircle },
  { href: "/planos", label: "Planos e assinaturas", icon: CreditCard },
];

export const ADMIN_NAV: NavItem = { href: "/admin", label: "Painel administrativo", icon: BadgeCheck };
