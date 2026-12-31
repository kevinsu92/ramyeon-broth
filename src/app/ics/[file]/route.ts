import { morningIcs } from "@/lib/broth";
import { SITE } from "@/lib/site";

// /ics/20261231.ics. 정적 파일로도 만들 수 있게 날짜마다 주소가 하나다. 범위는 2026년 12월부터 2028년 말까지
export const dynamicParams = false;
export function generateStaticParams() {
  const out: { file: string }[] = [];
  for (let t = Date.UTC(2026, 11, 1); t <= Date.UTC(2028, 11, 31); t += 86_400_000) out.push({ file: `${new Date(t).toISOString().slice(0, 10).replaceAll("-", "")}.ics` });
  return out;
}

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const day = (await params).file.replace(/\.ics$/, "");
  const ics = morningIcs(day, `${SITE || new URL(request.url).origin}/`);
  if (!ics) return new Response("날짜가 올바르지 않아요.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(ics, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="broth.ics"' } });
}
