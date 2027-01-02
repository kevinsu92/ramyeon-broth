import { ogImage, ogSize } from "@/lib/og";
import { DISHES, findDish } from "@/lib/dishes";

export const dynamic = "force-static";

export const alt = "국물 음식 한 그릇의 나트륨";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => DISHES.map((d) => ({ id: d.id }));

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const d = findDish((await params).id);
  if (!d) return new Response(null, { status: 404 });
  return ogImage(d.name, "한 그릇의 나트륨. 국물, 두고 갈래요?", { big: `${d.sodiumMg.toLocaleString("ko-KR")}mg`, mg: d.sodiumMg, dry: false });
}
