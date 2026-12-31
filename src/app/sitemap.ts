import type { MetadataRoute } from "next";
import { QUESTIONS } from "@/lib/picks";
import { DEFAULT_ID, RAMEN } from "@/lib/ramen";
import { siteUrl } from "@/lib/site";
import { pageUrl } from "@/lib/path";

export const dynamic = "force-static";
export const revalidate = 21600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await siteUrl();
  const paths = ["/", "/new", ...QUESTIONS.map((q) => `/q/${q}`), ...RAMEN.filter((r) => r.id !== DEFAULT_ID).map((r) => `/ramen/${r.id}`)];
  return paths.map((p) => ({ url: pageUrl(site, p) }));
}
