import products from "../../data/products.json" with { type: "json" };
import broth from "../../data/broth-share.json" with { type: "json" };
import facts from "../../data/facts.json" with { type: "json" };
import saved from "../../data/asked.json" with { type: "json" };
import { describeFailure, getQuestionResults, type Deps } from "./genrank-api.ts";
import { QUESTIONS, calledIn, toAsked, type AskedWeek } from "./picks.ts";
import { shortName } from "./words.ts";
import type { Kept } from "./weekly.ts";

export interface Ramen {
  id: string;
  name: string;
  sodiumMg: number;
  kcal: number;
  grams: number;
  soup: boolean;
  noodle: string;
  match: string;
  brothShare: { value: number | null; basis: string } | null;
  label: { url: string; asOf: string };
  tested?: { sodiumMg: number; publishedOn: string; url: string };
}

export const RAMEN: Ramen[] = products.items;
export const FACTS = facts.facts;
export const BROTH = broth;
export const DAILY_MG = products.dailySodiumMg;
export const CHECKED_ON = products.checkedOn;
export const DEFAULT_ID = "shin";
export const findRamen = (id: string) => RAMEN.find((r) => r.id === id);

/** 국물에 든 나트륨의 몫. 잰 값이 없는 국물 라면은 낮게 잡고 어림이라고 알린다 */
export function shareOf(r: Ramen): { share: number; guess: boolean } {
  if (!r.soup) return { share: 0, guess: false };
  const v = r.brothShare?.value;
  return v == null ? { share: broth.recommended.low, guess: true } : { share: v, guess: false };
}

/** 컵라면은 한 개가 작아 그릇을 낮게 채운다 */
export const isCup = (r: Ramen) => r.brothShare?.basis === "none-cup";

/** fetched 는 정적 빌드 직전에 GenRank API 에서 받은 때(ISO). 서버 배포에서는 없다 */
export interface Data { weeks: AskedWeek[]; latest: string; note: string | null; fetched?: string }

const latestOf = (weeks: AskedWeek[]) => weeks.map((w) => w.week).sort().at(-1) ?? "";

/** 저장한 주들에, GenRank 에서 더 새 주를 읽으면 그 주를 더한다. 두 질문의 주가 섞이지 않게 둘 다 성공해야 쓴다 */
export async function loadWeeks(deps: Deps = {}): Promise<Data> {
  const keep = (note: string | null): Data => ({ weeks: saved, latest: latestOf(saved), note });
  const built = (deps.env ?? process.env).LIVE_WEEKS;
  if (built) return fromBuild(built) ?? keep("GenRank 응답이 예상과 달라 저장해 둔 값을 보여 드려요.");
  const results = await Promise.all(QUESTIONS.map((slug) => getQuestionResults(slug, deps)));
  const failed = results.find((r) => !r.ok);
  if (failed && !failed.ok) return keep(describeFailure(failed));
  // 모양이 다른 응답은 화면을 깨지 말고 저장본으로 돌아간다
  let got: AskedWeek[] = [];
  try {
    got = results.flatMap((r) => (r.ok && Array.isArray(r.data?.responses) && typeof r.data.question?.text === "string" ? [{ ...toAsked(r.data), auto: true }] : []));
  } catch {}
  if (!pair(got)) return keep("GenRank 응답이 예상과 달라 저장해 둔 값을 보여 드려요.");
  if (got[0].week <= latestOf(saved)) return keep(null);
  return { weeks: [...saved, ...got], latest: got[0].week, note: null };
}

/** 두 질문의 같은 주 답이 모두 있는가 */
export const pair = (got: AskedWeek[]) => got.length === QUESTIONS.length && got[0].week === got[1].week && got.every((w) => w.answers.length > 0 && /^\d{4}-\d\d-\d\d$/.test(w.week));

/** scripts/build-pages.mjs 가 빌드 직전에 받아 넘긴 값. 저장한 주와 같으면 사람이 읽은 저장본을 그대로 쓴다 */
function fromBuild(text: string): Data | null {
  let at: string, got: AskedWeek[];
  try {
    ({ at, weeks: got } = JSON.parse(text));
    if (!pair(got) || Number.isNaN(Date.parse(at))) return null;
  } catch { return null; }
  const last = latestOf(saved), week = got[0].week;
  if (week < last) return null;
  const said = (w: AskedWeek) => JSON.stringify(w.answers.map((a) => [a.ai, a.names, a.leave]).sort());
  const same = week === last && got.every((g) => saved.some((w) => w.week === week && w.slug === g.slug && said(w) === said(g)));
  const weeks = same ? saved : [...saved.filter((w) => w.week !== week), ...got.map((w) => ({ ...w, auto: true }))];
  return { weeks, latest: week, note: null, fetched: at };
}

export const latestWeeks = (d: Data) => d.weeks.filter((w) => w.week === d.latest);

/** 이번 주에 이 라면을 부른 질문별 AI. 부른 AI 가 없는 질문은 뺀다 */
export function calls(r: Ramen, d: Data) {
  const re = new RegExp(r.match);
  return latestWeeks(d).flatMap((w) => {
    const ais = calledIn(w, (n) => re.test(n));
    return ais.length ? [{ slug: w.slug, text: w.text, week: w.week, ais, of: w.answers.length }] : [];
  });
}

export const ASK: Record<string, string> = { "food-instant-best-spicy-ramen": "매운 라면", "food-instant-best-diet-meal": "저칼로리 라면" };
/** 그 질문의 답에서 나트륨을 말한 곳과 mg 까지 적은 곳. 0곳이 아니면 "없었다"고 적지 않는다 */
export function mgLine({ mentioned, withMg }: { mentioned: number; withMg: number }) {
  if (!mentioned) return "나트륨을 말한 AI는 없었어요.";
  if (!withMg) return `AI ${mentioned}곳이 나트륨을 말했지만 몇 mg인지 적은 곳은 없었어요.`;
  return withMg < mentioned ? `AI ${mentioned}곳이 나트륨을 말했는데 몇 mg인지는 ${withMg}곳만 적었어요.` : `AI ${mentioned}곳이 나트륨을 말했고 몇 mg인지도 적었어요.`;
}

const DIET = "food-instant-best-diet-meal", SPICY = "food-instant-best-spicy-ramen";

/** 저장한 주와 새로 읽은 주를 합쳐 AI 가 부른 봉지라면. 국물 몫을 아는 국물 라면만 봉지로 친다(컵라면은 뺀다) */
export function bags(d: Data) {
  const bag = RAMEN.filter((r) => r.soup && r.brothShare?.value != null);
  const called = (slug: string) => bag.filter((r) => { const re = new RegExp(r.match); return d.weeks.some((w) => w.slug === slug && calledIn(w, (n) => re.test(n)).length); });
  return { hot: called(SPICY), light: called(DIET) };
}

/** 주마다 절반을 따른 그릇에 누가 남는가. 질문별로 오래된 주부터 */
export const keptWeeks = (d: Data): Kept[][] => QUESTIONS.map((slug) => d.weeks.filter((w) => w.slug === slug).sort((a, b) => a.week.localeCompare(b.week)).map((w) => {
  const of = (leave: boolean) => w.answers.filter((a) => a.leave === leave).map((a) => shortName(a.ai));
  return { ask: ASK[slug], week: w.week, stay: of(true), go: of(false), ...(w.auto && { auto: true }) };
}));

/** 국물을 두고 간 것과 견줄 "라면을 바꿨다면". 국물 있는 봉지라면끼리만 견준다. less 는 바꿔서 줄어드는 나트륨(mg).
 *  first 는 따르기 전 첫 화면에, after 는 두고 간 양을 받아 결과 화면에 적는 한 문장 */
export function swapOf(r: Ramen, d: Data): { less: number; first: string; after: string } | null {
  const mg = (v: number) => v.toLocaleString("ko-KR");
  if (r.id === "shin-gunmyun") {
    const less = Math.max(0, findRamen("shin")!.sodiumMg - r.sodiumMg);
    return {
      less,
      first: less ? `신라면에서 바꾸면 나트륨이 ${mg(less)}mg 줄어요.` : "신라면에서 바꿔도 나트륨은 똑같아요.",
      after: less ? `신라면에서 이 라면으로 바꾸면 ${mg(less)}mg 줄어요.` : "신라면에서 이 라면으로 바꿔도 나트륨은 똑같아요.",
    };
  }
  const { hot, light } = bags(d);
  if (!light.length || !hot.includes(r) || light.includes(r)) return null;
  const less = Math.max(0, r.sodiumMg - Math.min(...light.map((x) => x.sodiumMg)));
  return {
    less,
    first: `AI가 부른 저칼로리 국물 라면으로 ${less ? `바꾸면 많아야 ${mg(less)}mg 줄어요` : "바꿔도 줄지 않아요"}.`,
    after: `AI가 부른 저칼로리 국물 라면으로 ${less ? `바꾸면 많아야 ${mg(less)}mg 줄어요` : "바꿔도 줄지 않아요"}.`,
  };
}

/** 저칼로리 질문의 답을 모든 주에서 합쳐 센 수 */
export function dietTotals(d: Data) {
  const weeks = d.weeks.filter((w) => w.slug === DIET).sort((a, b) => a.week.localeCompare(b.week));
  const sum = (f: (w: AskedWeek) => number) => weeks.reduce((n, w) => n + f(w), 0);
  return { weeks: weeks.length, from: weeks[0]?.week ?? "", to: weeks.at(-1)?.week ?? "", answers: sum((w) => w.answers.length), kcal: sum((w) => w.kcal), withMg: sum((w) => w.sodium.withMg) };
}

/** 이 라면의 그릇에 뜨는 조각. 이 라면을 부른 질문에 답한 AI 마다 하나. 부른 AI 가 없으면 없다 */
export function piecesOf(r: Ramen, d: Data) {
  const top = proofOf(r, d);
  const week = latestWeeks(d).find((w) => w.slug === top.slug);
  if (!r.soup || !week || !calls(r, d).length) return null;
  const re = new RegExp(r.match);
  // 조각은 이 라면이 아니라 이 질문에 답한 AI 다. 남는 곳이 이 라면도 꼽았는지 따로 센다
  return {
    slug: week.slug,
    ask: ASK[week.slug],
    mg: mgLine(week.sodium),
    auto: !!week.auto,
    spicy: week.slug === "food-instant-best-spicy-ramen",
    overlap: week.answers.some((a) => a.leave && a.names.some((n) => re.test(n))),
    pieces: week.answers.map((a) => ({ ai: a.ai, leave: a.leave, worry: !!(a as { worry?: boolean }).worry })),
  };
}

/** 다른 질문의 그릇. 그 질문의 AI 가 가장 많이 부른 국물 라면 */
export function otherBowl(slug: string, d: Data) {
  const week = latestWeeks(d).find((w) => w.slug !== slug);
  const top = week && ordered(d).find(({ r, count }) => count > 0 && r.soup && proofOf(r, d).slug === week.slug);
  // 남기라는 곳이 하나도 없는 질문은 잇지 않는다("영 곳"이라고 적지 않는다)
  const count = week?.answers.filter((a) => a.leave).length ?? 0;
  return week && top && count > 0 ? { id: top.r.id, name: top.r.name, ask: ASK[week.slug], count } : null;
}

/** 첫 화면에 적는 한두 줄. 이 라면을 더 많이 부른 질문 하나를 고른다(같으면 저칼로리 질문) */
export function proofOf(r: Ramen, d: Data): { slug: string; line: string } {
  const diet = "food-instant-best-diet-meal";
  const top = calls(r, d).sort((a, b) => b.ais.length - a.ais.length || Number(b.slug === diet) - Number(a.slug === diet))[0];
  if (!top) return { slug: diet, line: "AI에게 라면을 물은 두 질문의 답에는 없던 라면이에요." };
  return {
    slug: top.slug,
    line: `${ASK[top.slug]} 답에서 AI ${top.of}곳 중 ${top.ais.length}곳이 불렀어요.`,
  };
}

/** 이번 주에 부른 AI 가 많은 라면부터. 아무도 부르지 않은 라면은 뒤에 둔다 */
export function ordered(d: Data) {
  const count = (r: Ramen) => new Set(calls(r, d).flatMap((c) => c.ais)).size;
  return RAMEN.map((r) => ({ r, count: count(r) })).sort((a, b) => b.count - a.count);
}

/** 이 질문의 답에 지난 두 주에는 없다가 이번 주에 나온 것. 값을 확인한 라면은 제품으로, 나머지는 이름으로 견준다 */
export function newNames(d: Data, slug: string) {
  const weeks = d.weeks.filter((w) => w.slug === slug).sort((a, b) => a.week.localeCompare(b.week));
  const now = weeks.at(-1);
  if (!now) return { products: [] as Ramen[], names: [] as string[] };
  const before = weeks.slice(-3, -1).flatMap((w) => w.answers.flatMap((a) => a.names));
  const known = (n: string) => RAMEN.find((r) => new RegExp(r.match).test(n));
  const today = [...new Set(now.answers.flatMap((a) => a.names))];
  const products = [...new Set(today.flatMap((n) => known(n) ?? []))].filter((r) => !before.some((n) => new RegExp(r.match).test(n)));
  // 회사 이름, 띄어쓰기, 끝의 "라면"만 다른 표기는 새 이름이 아니다. 한쪽이 다른 쪽에 들어 있어도 뺀다
  const bare = (n: string) => n.replace(/\s/g, "").replace(/^(농심|오뚜기|삼양식품|삼양|팔도|풀무원|하림)/, "").replace(/라면$/, "");
  const old = before.map(bare).filter((x) => x.length > 1);
  const seen = (n: string) => old.some((x) => x.includes(bare(n)) || bare(n).includes(x));
  return { products, names: today.filter((n) => !known(n) && !seen(n)) };
}

/** 저칼로리를 물은 답이 신라면건면을 몇 번 불렀나. 두 라면의 나트륨이 같고 열량만 적을 때만 값이 있다 */
export function sameSalt(d: Data) {
  const base = findRamen("shin")!, dry = findRamen("shin-gunmyun")!;
  const weeks = d.weeks.filter((w) => w.slug === "food-instant-best-diet-meal").sort((a, b) => a.week.localeCompare(b.week));
  const answers = weeks.flatMap((w) => w.answers);
  const hit = answers.filter((a) => a.names.some((n) => new RegExp(dry.match).test(n))).length;
  if (!hit || base.sodiumMg !== dry.sodiumMg || dry.kcal >= base.kcal) return null;
  const day = (w: string) => `${Number(w.slice(5, 7))}.${Number(w.slice(8))}`;
  return { hit, total: answers.length, span: `${day(weeks[0].week)}~${day(weeks.at(-1)!.week)} 주`, base, dry };
}
