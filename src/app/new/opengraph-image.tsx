import { ogImage, ogSize } from "@/lib/og";
import { latestWeeks, loadWeeks, newNames } from "@/lib/ramen";

export const alt = "새로 불린 라면";
export const size = ogSize;
export const contentType = "image/png";

export const revalidate = 21600;

export default async function Image() {
  const data = await loadWeeks();
  const fresh = latestWeeks(data).map((w) => newNames(data, w.slug));
  const names = [...new Set([...fresh.flatMap((f) => f.products.map((r) => r.name)), ...fresh.flatMap((f) => f.names)])].slice(0, 3);
  return ogImage("새로 불린 라면이에요", "지난 두 주 AI 답에는 없던 이름", names.length ? { names } : {});
}
