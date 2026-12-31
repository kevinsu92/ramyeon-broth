import { ogImage, ogSize } from "@/lib/og";
import { RAMEN, findRamen } from "@/lib/ramen";

export const dynamic = "force-static";

export const alt = "라면 한 개의 나트륨";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => RAMEN.map((r) => ({ id: r.id }));

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const r = findRamen((await params).id);
  if (!r) return new Response(null, { status: 404 });
  return ogImage(r.name, `한 개의 나트륨. ${r.soup ? "국물, 두고 갈래요?" : "두고 갈 국물이 없어요"}`, { big: `${r.sodiumMg.toLocaleString("ko-KR")}mg`, mg: r.sodiumMg, dry: !r.soup });
}
