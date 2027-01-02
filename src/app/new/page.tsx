import type { Metadata } from "next";
import Link from "next/link";
import Source from "@/components/Source";
import JsonLd from "@/components/JsonLd";
import { breadcrumb } from "@/lib/geo";
import { siteUrl } from "@/lib/site";
import Kitchen from "@/components/Kitchen";
import { fetchedText, formatWeek, genrankQuestionUrl, shortWeek } from "@/lib/genrank";
import { ASK, latestWeeks, loadWeeks, newNames } from "@/lib/ramen";

export const revalidate = 21600;
export const metadata: Metadata = {
  title: "새로 불린 라면",
  description: "지난 두 주에는 없다가 가장 최근 AI 답에 나온 라면이에요. 그릇에 담아 국물을 두고 가 보세요. 출처: GenRank.com",
  alternates: { canonical: "/new" },
  openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website", url: "/new" },
};

export default async function Page() {
  const data = await loadWeeks();
  return (
    <main className="doc page">
      <Kitchen />
      <Source />
      <JsonLd data={breadcrumb(await siteUrl(), "새로 불린 라면", "/new")} />
      <p><Link href="/">국물 두고 가</Link></p>
      <h1>새로 불린 라면이에요</h1>
      <p>{formatWeek(data.latest)} AI 답에 나왔고 지난 두 주에는 없던 이름이에요. 답에 적힌 글자를 견주다 보니 같은 제품의 다른 표기가 섞일 수 있어요.</p>
      {latestWeeks(data).map((w) => {
        const fresh = newNames(data, w.slug);
        return (
          <section key={w.slug}>
            <h2><Link href={`/q/${w.slug}`}>{w.text}</Link></h2>
            {fresh.products.length + fresh.names.length === 0 ? <p>{shortWeek(w.week)}에는 새 이름이 없어요.</p> : (
              <ul>
                {fresh.products.map((r) => <li key={r.id}><Link href={`/ramen/${r.id}`}>{r.name} 담아 보기</Link></li>)}
                {fresh.names.map((x) => <li key={x}>{x}</li>)}
              </ul>
            )}
            <p><a href={genrankQuestionUrl(w.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[w.slug]}</a></p>
          </section>
        );
      })}
      {data.note && <p role="status">{data.note}</p>}
      {data.fetched && <p role="status">AI의 답은 {fetchedText(data.fetched)}에 GenRank API에서 받았어요.</p>}
    </main>
  );
}
