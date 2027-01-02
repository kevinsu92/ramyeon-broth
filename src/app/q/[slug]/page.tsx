import JsonLd from "@/components/JsonLd";
import { breadcrumb, questionPage } from "@/lib/geo";
import { siteUrl } from "@/lib/site";
import Source from "@/components/Source";
import { entityUrl } from "@/lib/survey";
import Kitchen from "@/components/Kitchen";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchedText, formatWeek, genrankQuestionUrl } from "@/lib/genrank";
import { QUESTIONS } from "@/lib/picks";
import { shortName } from "@/lib/words";
import { ASK, RAMEN, latestWeeks, loadWeeks } from "@/lib/ramen";

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => QUESTIONS.map((slug) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => {
  const data = await loadWeeks();
  return { data, week: latestWeeks(data).find((w) => w.slug === slug) };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { week } = await find(slug);
  if (!week) return {};
  return {
    title: week.text,
    description: `“${week.text}”에 AI ${week.answers.length}곳이 답한 라면을 모으고, 값을 확인한 것은 한 개 나트륨을 붙였어요. ${slug === "food-instant-best-spicy-ramen" ? "국물을 남길지는 묻지 않은 질문이에요. " : ""}GenRank.com ${formatWeek(week.week)}.`,
    alternates: { canonical: `/q/${slug}` },
    openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website", url: `/q/${slug}` },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { data, week } = await find(slug);
  if (!week) notFound();
  return (
    <main className="doc page">
      <Kitchen />
      <JsonLd data={breadcrumb(await siteUrl(), `${ASK[slug]} 질문의 답`, `/q/${slug}`)} />
      <JsonLd data={questionPage(await siteUrl(), slug, week.text, week.answers.flatMap((a) => a.names))} />
      <Source />
      <p><Link href="/">국물 두고 가</Link></p>
      <h1>{ASK[slug]} 질문에서 라면 고르기</h1>
      <p><b>“{week.text}”</b></p>
      <p>AI {week.answers.length}곳이 답했어요. 그중 {week.sodium.mentioned}곳이 나트륨을 말했고 몇 mg인지까지 적은 곳은 {week.sodium.withMg ? `${week.sodium.withMg}곳이에요` : "없어요"}. <a href={genrankQuestionUrl(slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[slug]}</a>, <span className="nowrap">{formatWeek(week.week)} 측정</span></p>
      {week.auto && <p>이번 주 답은 규칙으로만 골랐고 사람이 읽기 전이에요.</p>}
      {slug === "food-instant-best-spicy-ramen" && <p>이 질문은 추천만 물었고 국물을 남길지는 묻지 않았어요.</p>}
      {week.answers.length === 0 && <p>이번 주에는 답이 없어요.</p>}
      {week.answers.map((a) => (
        <section key={a.ai}>
          <h2>{a.leave && <span className="ring" aria-hidden="true" />}{shortName(a.ai)}</h2>
          {a.leave && <p>국물이나 스프를 덜 먹는 법을 적었어요{(a as { worry?: boolean }).worry && "(매운 것이 걱정될 때)"}.</p>}
          {a.names.length === 0 ? <p>라면 이름을 말하지 않았어요.</p> : (
            <ul>
              {a.names.map((name) => {
                const r = RAMEN.find((x) => new RegExp(x.match).test(name));
                return <li key={name}>{r ? <Link href={`/ramen/${r.id}`}>{name} (나트륨 {r.sodiumMg.toLocaleString("ko-KR")}mg)</Link> : name}{r && entityUrl(r.id) && <> <a href={entityUrl(r.id)!} rel="noreferrer">GenRank.com</a></>}</li>;
              })}
            </ul>
          )}
        </section>
      ))}
      <p><a href={genrankQuestionUrl(slug)} rel="noreferrer">GenRank.com에서 원문 보기</a>, {formatWeek(week.week)} 측정. 나트륨 값이 붙은 이름은 식약처 값을 확인한 제품이에요.</p>
      <p>{QUESTIONS.filter((q) => q !== slug).map((q) => <Link key={q} href={`/q/${q}`}>{ASK[q]} 질문의 답 보기</Link>)}</p>
      <p><Link href="/new">새로 불린 라면 보기</Link></p>
      {data.note && <p role="status">{data.note}</p>}
      {data.fetched && <p role="status">AI의 답은 {fetchedText(data.fetched)}에 GenRank API에서 받았어요.</p>}
    </main>
  );
}
