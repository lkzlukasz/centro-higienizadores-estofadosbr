"use client";
import { TabNav } from "@/components/ui/tabs";

const ALL = [
  { href: "/admin", label: "Visão geral", exact: true, roles: ["admin", "support"] },
  { href: "/admin/usuarios", label: "Usuários", roles: ["admin", "support"] },
  { href: "/admin/planos", label: "Planos e limites", roles: ["admin"] },
  { href: "/admin/cursos", label: "Cursos", roles: ["admin"] },
  { href: "/admin/mentorias", label: "Mentorias", roles: ["admin", "support"] },
  { href: "/admin/produtos", label: "Produtos", roles: ["admin"] },
  { href: "/admin/avaliacoes", label: "Avaliações", roles: ["admin", "support"] },
  { href: "/admin/tickets", label: "Tickets", roles: ["admin", "support"] },
  { href: "/admin/assistente", label: "Assistente", roles: ["admin"] },
  { href: "/admin/configuracoes", label: "Configurações", roles: ["admin"] },
];

export function AdminTabs({ role }: { role: string }) {
  return <TabNav tabs={ALL.filter((t) => t.roles.includes(role))} />;
}
