import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    rules: [{ userAgent: "*", allow: ["/", "/login", "/cadastro"], disallow: ["/dashboard", "/admin", "/auth", "/cursos", "/orcamentos", "/financeiro", "/servicos", "/suporte", "/conta", "/planos", "/avaliacoes", "/produtos", "/mentorias"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
