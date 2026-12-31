import test from "node:test";
import assert from "node:assert/strict";
import saved from "../../../data/asked.json" with { type: "json" };
import { leftMg } from "../broth.ts";
import { toAsked } from "../picks.ts";
import { resetApiState } from "../genrank-api.ts";
import { DEFAULT_ID, RAMEN, bags, calls, dietTotals, findRamen, latestWeeks, loadWeeks, mgLine, newNames, ordered, otherBowl, piecesOf, proofOf, shareOf, swapOf, type Data } from "../ramen.ts";

// 값을 고정해 둔 시험은 12월 20일 주까지만 본다
const data: Data = { weeks: saved.filter((w) => w.week <= "2026-12-20"), latest: "2026-12-20", note: null };
const KEY = ["grk", "UNITTEST", "ONLY"].join("_");

test("라면 값: 이름이 겹치지 않고, 숫자와 근거 주소가 있다", () => {
  assert.equal(new Set(RAMEN.map((r) => r.id)).size, RAMEN.length);
  for (const r of RAMEN) {
    assert.ok(r.sodiumMg > 0, r.name);
    assert.match(r.label.url, /^https:\/\/various\.foodsafetykorea\.go\.kr\//, r.name);
  }
});
test("국물 몫: 볶음면은 0, 잰 값이 없는 컵라면은 낮춰 잡고 어림이라고 한다", () => {
  assert.deepEqual(shareOf(findRamen("buldak")!), { share: 0, guess: false });
  assert.deepEqual(shareOf(findRamen("shin-gunmyun")!), { share: 0.82, guess: false });
  assert.deepEqual(shareOf(findRamen("cupnoodle-hot")!), { share: 0.49, guess: true });
});
test("화면에 싣는 문장의 수는 자료와 맞는다", () => {
  const [shin, gun, cup, buldak] = ["shin", "shin-gunmyun", "cupnoodle-hot", "buldak"].map((id) => findRamen(id)!);
  assert.equal(shin.sodiumMg, gun.sodiumMg);
  assert.ok(gun.sodiumMg - leftMg(gun.sodiumMg, shareOf(gun).share, 1 / 3) < cup.sodiumMg);
  assert.ok(shin.tested!.sodiumMg > buldak.tested!.sodiumMg);
  assert.ok(shin.tested!.sodiumMg - leftMg(shin.tested!.sodiumMg, shareOf(shin).share, 0.4) < buldak.tested!.sodiumMg);
  const diet = latestWeeks(data).find((w) => w.slug === "food-instant-best-diet-meal")!;
  assert.deepEqual([diet.answers.length, diet.sodium], [6, { mentioned: 5, withMg: 0 }]);
});
test("라면 바꾸기와 국물 절반: 봉지라면끼리 견주면 96짝 모두 국물 쪽이 크다", () => {
  const all: Data = { weeks: saved, latest: "2026-12-27", note: null };
  const { hot, light } = bags(all);
  assert.deepEqual([hot.length, light.map((r) => r.id).sort()], [12, ["baekjjamppong", "hururuk", "myeolchi", "saeng-hot", "saeng-mild", "saeutang-dry", "shin-gunmyun", "yachae"]]);
  const half = (r: (typeof hot)[number]) => leftMg(r.sodiumMg, shareOf(r).share, 0.5);
  const less = hot.flatMap((a) => light.map((b) => a.sodiumMg - b.sodiumMg));
  assert.deepEqual([less.length, Math.min(...less), Math.max(...less), less.filter((v) => v <= 0).length], [96, -100, 350, 26]);
  assert.ok(hot.every((a) => light.every((b) => half(a) > a.sodiumMg - b.sodiumMg)));
  // 화면은 10mg 단위라 README 는 570~640mg 으로 적는다
  const raw = hot.map((r) => (r.sodiumMg * shareOf(r).share) / 2);
  assert.deepEqual([Math.round(Math.min(...raw)), Math.round(Math.max(...raw))], [575, 643]);
  assert.deepEqual([Math.min(...hot.map(half)), Math.max(...hot.map(half))], [570, 640]);
  assert.deepEqual(swapOf(findRamen("shin")!, all), { less: 250, first: "AI가 부른 저칼로리 국물 라면으로 바꾸면 많아야 250mg 줄어요.", after: "AI가 부른 저칼로리 국물 라면으로 바꾸면 많아야 250mg 줄어요." });
  assert.deepEqual(swapOf(findRamen("shin-gunmyun")!, all), { less: 0, first: "신라면에서 바꿔도 나트륨은 똑같아요.", after: "신라면에서 이 라면으로 바꿔도 나트륨은 똑같아요." });
  for (const id of ["saeng-hot", "yachae", "buldak", "cupnoodle-hot"]) assert.equal(swapOf(findRamen(id)!, all), null, id);
  const total = dietTotals(all);
  assert.deepEqual([total.weeks, total.answers, total.kcal, total.withMg], [4, 24, 24, 2]);
});
test("첫 그릇은 이번 주에 AI 가 부른 라면이고, 많이 부른 것부터 늘어놓는다", () => {
  assert.equal(calls(findRamen(DEFAULT_ID)!, data)[0].ais.length, 4);
  const counts = ordered(data).map((x) => x.count);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
});
test("첫 화면 줄: 이 라면을 부른 AI 수", () => {
  assert.deepEqual(proofOf(findRamen("shin-gunmyun")!, data), { slug: "food-instant-best-diet-meal", line: "저칼로리 라면 답에서 AI 6곳 중 3곳이 불렀어요." });
  assert.match(proofOf(findRamen("shin")!, data).line, /^매운 라면 답에서 AI 6곳 중 4곳/);
  assert.match(proofOf(findRamen("buldak")!, data).line, /^매운 라면 답에서 AI 6곳 중 4곳/);
});
test("국물을 덜 먹으라고 한 AI 수: 네 주 모두 사람이 읽고 확인한 값", () => {
  const count = (slug: string) => saved.filter((w) => w.slug === slug).sort((a, b) => a.week.localeCompare(b.week)).map((w) => w.answers.filter((a) => a.leave).length);
  assert.deepEqual(count("food-instant-best-diet-meal"), [5, 5, 4, 5]);
  assert.deepEqual(count("food-instant-best-spicy-ramen"), [0, 1, 1, 1]);
});
test("첫 그릇은 한 곳만 남는 신라면이고, 그 한 곳은 신라면을 꼽지 않았으며 매운 것이 걱정될 때의 말이다", () => {
  const first = piecesOf(findRamen(DEFAULT_ID)!, data)!;
  assert.deepEqual([DEFAULT_ID, first.overlap, first.spicy, first.pieces.filter((p) => p.leave).length], ["shin", false, true, 1]);
  const gun = piecesOf(findRamen("shin-gunmyun")!, data)!;
  assert.deepEqual([gun.overlap, gun.spicy], [true, false]);
  const shin = piecesOf(findRamen("shin")!, data)!;
  assert.deepEqual([shin.overlap, shin.spicy, shin.pieces.filter((p) => p.worry).map((p) => p.ai)], [false, true, ["Gemini 3.5 Flash-Lite"]]);
});
test("조각: 그 라면을 부른 질문의 AI 여섯 곳, 볶음면과 부르지 않은 라면은 없다", () => {
  const shin = piecesOf(findRamen("shin")!, data)!;
  assert.equal(shin.pieces.length, 6);
  assert.deepEqual(shin.pieces.filter((p) => p.leave).map((p) => p.ai), ["Gemini 3.5 Flash-Lite"]);
  assert.equal(piecesOf(findRamen("shin-gunmyun")!, data)!.pieces.filter((p) => p.leave).length, 4);
  assert.equal(piecesOf(findRamen("buldak")!, data), null);
  assert.deepEqual(otherBowl(shin.slug, data), { id: "shin-gunmyun", name: "신라면건면", ask: "저칼로리 라면", count: 4 });
});
test("다른 질문에 남기라는 곳이 없으면 그쪽 그릇을 잇지 않는다", () => {
  const spicy = "food-instant-best-spicy-ramen";
  const none: Data = { ...data, weeks: data.weeks.map((w) => (w.slug === spicy ? { ...w, answers: w.answers.map((a) => ({ ...a, leave: false })) } : w)) };
  assert.equal(otherBowl("food-instant-best-diet-meal", none), null);
});
test("새로 불린 것: 지난 두 주에 없던 것만", () => {
  const diet = newNames(data, "food-instant-best-diet-meal");
  assert.deepEqual(diet.products.map((r) => r.id).sort(), ["baekjjamppong", "myeolchi-bowl", "noodlefit-udon", "noodlefit-yukgaejang"]);
  assert.equal(diet.names.length, 2);
  assert.deepEqual(newNames(data, "없는 질문"), { products: [], names: [] });
});
test("새 이름: 회사 이름이나 띄어쓰기만 다른 표기는 새것이 아니다", () => {
  const now: Data = { weeks: saved, latest: "2026-12-27", note: null };
  const names = ["food-instant-best-spicy-ramen", "food-instant-best-diet-meal"].flatMap((slug) => newNames(now, slug).names);
  for (const old of ["삼양 불닭볶음면 오리지널", "삼양 맵탱", "컵누들", "생면식감", "빼빼곤약 라면"]) assert.ok(!names.includes(old), old);
  // 값을 확인한 라면은 이름만 있는 목록에서 빠진다
  assert.ok(!names.includes("팔도 킹뚜껑") && names.includes("농심 누들핏W"));
});
test("mg 문장: 질문마다 센 수를 그대로 적고, 0곳이 아니면 없었다고 하지 않는다", () => {
  assert.equal(mgLine({ mentioned: 5, withMg: 1 }), "AI 5곳이 나트륨을 말했는데 몇 mg인지는 1곳만 적었어요.");
  assert.equal(mgLine({ mentioned: 1, withMg: 1 }), "AI 1곳이 나트륨을 말했고 몇 mg인지도 적었어요.");
  assert.match(mgLine({ mentioned: 5, withMg: 0 }), /적은 곳은 없었어요/);
  assert.equal(mgLine({ mentioned: 0, withMg: 0 }), "나트륨을 말한 AI는 없었어요.");
});
test("이름이 섞이지 않는다", () => {
  const re = new RegExp(findRamen("shin")!.match);
  assert.ok(re.test("농심 신라면") && !re.test("신라면 더 레드") && !re.test("농심 신라면 건면"));
});
test("키가 없으면 저장본과 이유를 돌려준다", async () => {
  const d = await loadWeeks({ env: {} });
  assert.deepEqual([d.latest, d.weeks.length], ["2026-12-27", 8]);
  assert.ok(d.note);
});
const reply = (week: (n: number) => string) => {
  let n = 0;
  return (async () => new Response(JSON.stringify({ week_start: week(n++), question: { slug: "a", text: "b" }, models: [], responses: [{ model_id: "m", status: "ok", response_text: "", entities: [] }] }))) as typeof globalThis.fetch;
};
test("새 주를 두 질문 모두 읽으면 더하고, 섞이면 저장본을 쓴다", async () => {
  const more = await loadWeeks({ env: { GENRANK_API_KEY: KEY }, fetch: reply(() => "2027-01-03") });
  assert.deepEqual([more.latest, more.weeks.length, more.note], ["2027-01-03", 10, null]);
  const mixed = await loadWeeks({ env: { GENRANK_API_KEY: KEY }, fetch: reply((n) => `2027-01-1${n}`) });
  assert.equal(mixed.latest, "2026-12-27");
  assert.ok(mixed.note);
});
test("API 오류와 다른 모양의 응답: 화면을 깨지 않고 저장본과 이유를 돌려준다", async () => {
  const env = { GENRANK_API_KEY: KEY };
  const ok = { week_start: "2027-01-03", question: { slug: "a", text: "b" }, models: [], responses: [{ model_id: "m", status: "ok" }] };
  const cases: Record<string, () => Promise<Response>> = {
    "500": async () => new Response("", { status: 500 }),
    "429": async () => new Response("", { status: 429, headers: { "retry-after": "60" } }),
    "401": async () => new Response("", { status: 401 }),
    "JSON 아님": async () => new Response("<html>"),
    "null": async () => new Response("null"),
    "models 없음": async () => Response.json({ ...ok, models: undefined }),
    "빈 답": async () => Response.json({ ...ok, responses: [] }),
    "null 답": async () => Response.json({ ...ok, responses: [null] }),
    "주 없음": async () => Response.json({ ...ok, week_start: undefined }),
    "응답 지연": async () => { throw new DOMException("시간 초과", "TimeoutError"); },
    "연결 실패": async () => { throw new TypeError("fetch failed"); },
  };
  const log = console.error;
  console.error = () => {};
  try {
    for (const [name, reply] of Object.entries(cases)) {
      resetApiState();
      const d = await loadWeeks({ env, fetch: reply as typeof globalThis.fetch });
      assert.deepEqual([d.latest, d.weeks.length, !!d.note], ["2026-12-27", 8, true], name);
    }
  } finally {
    console.error = log;
    resetApiState();
  }
});
test("라면 이름이 없거나 글이 아닌 응답은 그 이름만 버린다", () => {
  const w = toAsked({ week_start: "2027-01-03", question: { slug: "a", text: "b" }, models: [], responses: [{ model_id: "m", status: "ok", response_text: "", entities: [{ name: "신라면" }, {}, { name: 3 }, null] }] } as never);
  assert.deepEqual(w.answers[0].names, ["신라면"]);
});
