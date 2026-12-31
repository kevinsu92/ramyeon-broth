import { llmsTxt } from "@/lib/geo";
import { loadWeeks } from "@/lib/ramen";
import { siteUrl } from "@/lib/site";

export const revalidate = 21600;

export async function GET() {
  return new Response(llmsTxt(await siteUrl(), await loadWeeks()), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
