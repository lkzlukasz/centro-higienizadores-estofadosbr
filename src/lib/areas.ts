// Áreas de atuação do prestador (testado em tests/areas.test.ts).

export type AreaId = "casa" | "carro" | "beleza" | "saude" | "bem-estar";

export interface Area {
  id: AreaId;
  name: string;
  /** Linha curta sob o nome da área. */
  tagline: string;
  examples: string;
  /** Só a área Casa traz o curso de higienização de estofados. */
  hasCourse: boolean;
  colors: { 50: string; 100: string; 400: string; 500: string; 600: string };
}

export const AREAS: Area[] = [
  { id: "casa", name: "Casa", tagline: "Gestão para higienizadores de estofados", hasCourse: true,
    examples: "Higienização de estofados, sofás, colchões, tapetes e carpetes",
    colors: { 50: "#eff6ff", 100: "#dbeafe", 400: "#60a5fa", 500: "#2563eb", 600: "#1d4ed8" } },
  { id: "carro", name: "Carro", tagline: "Gestão para serviços automotivos", hasCourse: false,
    examples: "Troca de óleo, estética automotiva, lavagem e polimento",
    colors: { 50: "#fef2f2", 100: "#fee2e2", 400: "#f87171", 500: "#dc2626", 600: "#b91c1c" } },
  { id: "beleza", name: "Beleza", tagline: "Gestão para profissionais da beleza", hasCourse: false,
    examples: "Cabelo, unhas, sobrancelhas, maquiagem e estética",
    colors: { 50: "#fdf2f8", 100: "#fce7f3", 400: "#f472b6", 500: "#db2777", 600: "#be185d" } },
  { id: "saude", name: "Saúde", tagline: "Gestão para profissionais da saúde", hasCourse: false,
    examples: "Fisioterapia, nutrição, cuidadores e atendimento domiciliar",
    colors: { 50: "#ecfdf5", 100: "#d1fae5", 400: "#34d399", 500: "#059669", 600: "#047857" } },
  { id: "bem-estar", name: "Bem-estar", tagline: "Gestão para profissionais de bem-estar", hasCourse: false,
    examples: "Massagem, personal trainer, yoga e terapias",
    colors: { 50: "#f5f3ff", 100: "#ede9fe", 400: "#a78bfa", 500: "#7c3aed", 600: "#6d28d9" } },
];

export function areaById(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!;
}

/** Valida o valor salvo na conta do usuário. */
export function parseArea(v: unknown): AreaId | null {
  return typeof v === "string" && AREAS.some((a) => a.id === v) ? (v as AreaId) : null;
}

/** Um item restrito a certas áreas aparece só para elas; sem área (equipe), aparece tudo. */
export function showsForArea(only: AreaId[] | undefined, area: AreaId | null): boolean {
  return !only || area === null || only.includes(area);
}

/** Variáveis de cor que trocam o destaque da interface para a cor da área. */
export function areaStyle(id: AreaId | null): Record<string, string> | undefined {
  if (!id) return undefined;
  const c = areaById(id).colors;
  return { "--color-brand-50": c[50], "--color-brand-100": c[100], "--color-brand-400": c[400], "--color-brand-500": c[500], "--color-brand-600": c[600] };
}
