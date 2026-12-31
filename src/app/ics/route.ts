import { morningIcs } from "@/lib/broth";

export function GET(request: Request) {
  const url = new URL(request.url);
  const ics = morningIcs(url.searchParams.get("day") ?? "", `${url.origin}/`);
  if (!ics) return new Response("날짜가 올바르지 않아요.", { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(ics, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="broth.ics"' } });
}
