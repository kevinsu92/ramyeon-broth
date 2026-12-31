import type { MetadataRoute } from "next";
import { QUESTIONS } from "@/lib/picks";
import { DEFAULT_ID, RAMEN } from "@/lib/ramen";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await siteUrl();
  const paths = ["/", "/new", ...QUESTIONS.map((q) => `/q/${q}`), ...RAMEN.filter((r) => r.id !== DEFAULT_ID).map((r) => `/ramen/${r.id}`)];
  return paths.map((p) => ({ url: `${site}${p}` }));
}
