import { shortWeek } from "@/lib/genrank";
import { ogImage, ogSize } from "@/lib/og";
import { QUESTIONS } from "@/lib/picks";
import { latestWeeks, loadWeeks } from "@/lib/ramen";

export const alt = "AI에게 라면을 물은 질문과, 답한 AI 가운데 국물이나 스프를 덜 먹는 법을 적은 곳. 출처: GenRank.com";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 21600;
export const generateStaticParams = () => QUESTIONS.map((slug) => ({ slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const week = latestWeeks(await loadWeeks()).find((w) => w.slug === slug);
  if (!week) return new Response(null, { status: 404 });
  const n = week.answers.filter((a) => a.leave).length;
  const said = n ? `${n}곳이 국물이나 스프를 덜 먹는 법을 적었어요` : "국물이나 스프를 덜 먹는 법을 적은 곳은 없었어요";
  const note = `AI ${week.answers.length}곳 중 ${said}`;
  return ogImage(week.text, note, {
    sub: `${shortWeek(week.week)} 답${slug === "food-instant-best-spicy-ramen" ? ". 국물을 남길지는 묻지 않았어요" : ""}`, bowls: week.answers.map((a) => a.leave).sort((a, b) => Number(b) - Number(a)) });
}
