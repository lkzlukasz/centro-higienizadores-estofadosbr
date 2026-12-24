import { Car, Flower2, HeartPulse, Home, Sparkles, type LucideProps } from "lucide-react";
import type { AreaId } from "@/lib/areas";

const ICONS = { casa: Home, carro: Car, beleza: Sparkles, saude: HeartPulse, "bem-estar": Flower2 } as const;

export function AreaIcon({ area, ...props }: { area: AreaId } & LucideProps) {
  const Icon = ICONS[area];
  return <Icon {...props} />;
}
