import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { BASE_PATH } from "@/lib/path";

export const dynamic = "force-static";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return { rules: { userAgent: "*", allow: "/", disallow: `${BASE_PATH}/ics` }, sitemap: `${await siteUrl()}/sitemap.xml` };
}
