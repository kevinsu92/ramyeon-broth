// 검색과 AI 가 읽는 구조화 데이터와 llms.txt. 화면에 있는 사실만 옮긴다.
import { fetchedText, genrankQuestionUrl, formatWeek } from "./genrank.ts";
import { pageUrl } from "./path.ts";
import { RAMEN, latestWeeks, type Data, type Ramen } from "./ramen.ts";

export const SITE_NAME = "라면 국물 두고 가";

export const website = (site: string) => ({ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: `${site}/`, inLanguage: "ko" });

/** 첫 화면에서 이 화면까지의 길 */
export const breadcrumb = (site: string, name: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${site}/` },
    { "@type": "ListItem", position: 2, name, item: pageUrl(site, path) },
  ],
});

/** 질문 화면의 답에 나오고 값을 확인한 라면. 순위가 아니다 */
export function askedRamen(names: string[]): Ramen[] {
  return RAMEN.filter((r) => { const re = new RegExp(r.match); return names.some((n) => re.test(n)); });
}

export const questionPage = (site: string, slug: string, question: string, names: string[]) => {
  const found = askedRamen(names);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: question,
    url: pageUrl(site, `/q/${slug}`),
    inLanguage: "ko",
    citation: genrankQuestionUrl(slug),
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListUnordered",
      numberOfItems: found.length,
      itemListElement: found.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.name, url: pageUrl(site, `/ramen/${r.id}`) })),
    },
  };
};

export function llmsTxt(site: string, data: Data): string {
  const weeks = latestWeeks(data);
  const mg = (v: number) => v.toLocaleString("ko-KR");
  return [
    `# ${SITE_NAME}`,
    "",
    "> 폰을 기울여 라면 국물을 두고 가면, 두고 간 만큼의 나트륨을 어림해 보여 줍니다. 라면은 GenRank.com에 기록된 AI 답에 나온 것들입니다.",
    "",
    `## 라면 질문과 AI의 답 (${formatWeek(data.latest)} 측정${data.note ? ", 저장해 둔 값" : data.fetched ? `, ${fetchedText(data.fetched)} API 수신` : ""})`,
    "",
    ...weeks.map((w) => `- [${w.text}](${pageUrl(site, `/q/${w.slug}`)}): AI ${w.answers.length}곳이 답했고, 국물이나 스프를 덜 먹는 법을 적은 곳은 ${w.answers.filter((a) => a.leave).length}곳, 나트륨을 말한 곳은 ${w.sodium.mentioned}곳, 몇 mg인지까지 적은 곳은 ${w.sodium.withMg}곳입니다.${w.slug === "food-instant-best-spicy-ramen" ? " 추천만 물었고 국물을 남길지는 묻지 않았습니다." : ""} 원문: ${genrankQuestionUrl(w.slug)}`),
    `- [새로 불린 라면](${pageUrl(site, "/new")}): 지난 두 주에 없다가 가장 최근 답에 나온 이름`,
    "",
    "## 라면 한 개의 나트륨 (식약처 식품영양성분 DB)",
    "",
    ...RAMEN.map((r) => `- [${r.name}](${pageUrl(site, `/ramen/${r.id}`)}): ${mg(r.sodiumMg)}mg${r.soup ? "" : ", 따라 버릴 국물이 없는 라면"}`),
    "",
    "## 한계",
    "",
    ...(weeks.some((w) => w.auto) ? ["- 이번 주의 덜 먹으라는 말은 규칙으로만 골랐고 사람이 읽어 확인하지 않았습니다."] : []),
    "- 화면의 국물은 흉내라서 실제로 두고 간 양은 재지 않습니다.",
    "- 실제 포장과 제조사 홈페이지는 보지 않았습니다.",
    "- AI의 답은 그날 받은 것이라 다시 물으면 달라질 수 있습니다.",
    "",
  ].join("\n");
}
