import { SITE_URL } from "@/lib/env";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = SITE_URL.replace(/\/+$/, "");
  return ["/", "/login", "/cadastro"].map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly", priority: p === "/" ? 1 : 0.5 }));
}
