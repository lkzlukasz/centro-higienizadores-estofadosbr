import { SITE_URL } from "@/lib/env";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = SITE_URL.replace(/\/+$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/", "/login", "/cadastro"], disallow: ["/dashboard", "/admin", "/auth", "/cursos", "/orcamentos", "/financeiro", "/servicos", "/agenda", "/suporte", "/conta", "/planos", "/avaliacoes", "/produtos", "/mentorias"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
