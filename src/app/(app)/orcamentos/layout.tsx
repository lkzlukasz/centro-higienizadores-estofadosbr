"use client";
import { usePathname } from "next/navigation";
import { FeatureGate } from "@/components/feature-gate";
import { TabNav } from "@/components/ui/tabs";

export default function QuotesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEditor = pathname === "/orcamentos/novo" || /^\/orcamentos\/[0-9a-f-]{36}$/.test(pathname);
  return (
    <FeatureGate feature="module.calculator">
      {!isEditor && (
        <TabNav tabs={[
          { href: "/orcamentos", label: "Orçamentos", exact: true },
          { href: "/orcamentos/clientes", label: "Clientes" },
          { href: "/orcamentos/precos", label: "Minha tabela de preços" },
        ]} />
      )}
      {children}
    </FeatureGate>
  );
}
