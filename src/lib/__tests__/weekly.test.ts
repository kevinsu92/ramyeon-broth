import assert from "node:assert/strict";
import { test } from "node:test";
import { isMine, parseBowls, readSent, writeSent, type Sent } from "../broth.ts";
import { keptWeeks, loadWeeks } from "../ramen.ts";
import { beforeLine, changed, resultLine, weekText, whenOf, type Kept } from "../weekly.ts";

const k = (week: string, stay: string[], go: string[]): Kept => ({ ask: "매운 라면", week, stay, go });

test("저장한 네 주에서는 주가 넘어갈 때마다 두 질문 중 하나는 남는 AI 가 바뀌었다", async () => {
  const weeks = keptWeeks(await loadWeeks({ env: {} }));
  for (const i of [1, 2, 3]) assert.ok(weeks.some((w) => changed(w[i - 1], w[i])), `${i}번째 넘어감`);
  const [spicy, diet] = weeks;
  assert.deepEqual(spicy.map((w) => w.stay.join()), ["", "제미나이", "제미나이", "구글 AI 개요"]);
  assert.equal(beforeLine(spicy[2], spicy[3], "한 주 전엔"), "한 주 전엔 제미나이가 남았어요.");
  assert.equal(beforeLine(spicy[1], spicy[2], "한 주 전엔"), "한 주 전에도 같은 곳이 남았어요.");
  assert.equal(beforeLine(spicy[0], spicy[1], "지난번엔"), "지난번엔 남은 곳이 없었어요.");
  assert.equal(beforeLine(diet[2], diet[3], "한 주 전엔"), "한 주 전엔 GPT가 없었어요.");
  assert.equal(beforeLine(diet[1], diet[2], "지난번엔"), "지난번엔 GPT까지 남았어요.");
});

test("그 주에 답이 없던 AI 를 두고 바뀌었다고 하지 않는다", () => {
  assert.equal(changed(k("2026-12-20", ["클로드", "GPT"], ["제미나이"]), k("2026-12-27", ["클로드"], ["제미나이"])), false);
  assert.equal(changed(k("2026-12-20", ["클로드"], []), k("2026-12-27", ["클로드", "GPT"], [])), false);
});

test("바로 앞 주가 아니면 날짜로 적는다", () => {
  assert.equal(whenOf("2026-12-27", "2027-01-03"), "한 주 전엔");
  assert.equal(whenOf("2026-12-27", "2027-01-10"), "12월 27일 주엔");
});

test("깨진 기록은 그릇만 남기고 버린다", () => {
  const bowl = { at: 1, id: "shin", remain: 0.4, salt: 1 };
  assert.deepEqual(parseBowls(JSON.stringify([{ ...bowl, kept: { ask: 1 } }])), [bowl]);
  assert.deepEqual(parseBowls(JSON.stringify([{ ...bowl, kept: k("2026-12-20", [], []) }]))[0].kept, k("2026-12-20", [], []));
});

test("새 주를 읽으면 따로 고치지 않아도 그 주와 견준다", async () => {
  // 시험용 응답이다. 화면이나 자료에는 들어가지 않는다
  const fetch = (async (url: string | URL | Request) => new Response(JSON.stringify({
    week_start: "2027-01-03", question: { slug: String(url).includes("spicy") ? "food-instant-best-spicy-ramen" : "food-instant-best-diet-meal", text: "시험" },
    models: [{ model_id: "c", name: "Claude Haiku 5.5" }, { model_id: "g", name: "Google AI Overviews" }],
    responses: [{ model_id: "c", status: "ok", response_text: "국물은 절반 남기세요.", entities: [] }, { model_id: "g", status: "ok", response_text: "맛있어요.", entities: [] }],
  }))) as typeof globalThis.fetch;
  const [spicy] = keptWeeks(await loadWeeks({ env: { GENRANK_API_KEY: "grk_testtest" }, fetch }));
  const now = spicy.at(-1)!, before = spicy.at(-2)!;
  assert.deepEqual([now.week, now.stay, now.go], ["2027-01-03", ["클로드"], ["구글 AI 개요"]]);
  assert.ok(changed(before, now));
  assert.equal(beforeLine(before, now, whenOf(before.week, now.week)), "한 주 전엔 구글 AI 개요가 남았어요.");
  // 새 주는 읽기 전이라는 표시를 달고 온다. 결과 화면은 이 표시가 있으면 견주지 않는다
  assert.equal(now.auto, true);
  assert.equal(before.auto, undefined);
  assert.equal(weekText(now), "클로드 (사람이 읽기 전)");
  assert.equal(resultLine(now, before, null), null);
  assert.equal(resultLine(now, before, before), null);
  assert.equal(resultLine(before, spicy.at(-3)!, null), "한 주 전엔 제미나이가 남았어요.");
});

test("가족이 같은 라면, 같은 비율, 같은 부르는 말로 보내도 내 주소로 여기지 않는다", () => {
  const known = () => true;
  const sent: Sent = { id: "shin", poured: 0.6, who: "home", n: "a1b2" };
  const mine = [writeSent(sent)];
  assert.equal(isMine(readSent(writeSent(sent), known)!, mine), true);
  assert.equal(isMine(readSent(writeSent({ ...sent, n: "z9y8" }), known)!, mine), false);
  // 임의의 글자가 없는 주소는 알 수 없으니 받은 그릇으로 보인다
  assert.equal(isMine(readSent("r=shin&l=60&w=home", known)!, ["r=shin&l=60&w=home"]), false);
});

test("펼침글의 한 주: 모두 남으면 '빠짐'을 적지 않고, 답이 없던 것은 따로 적는다", () => {
  const six = ["클로드", "제미나이", "GPT", "구글 AI 개요", "네이버 AI 탭", "네이버 브리핑"];
  assert.equal(weekText(k("2026-12-27", six, [])), "6곳(답한 곳 모두)");
  assert.equal(weekText(k("2026-12-27", [], six)), "없음");
  assert.equal(weekText(k("2026-12-27", [], [])), "답 없음");
});

test("지난번에 남은 AI 가 이번에 답이 없으면 같은 곳이라 하지 않는다", () => {
  const before = k("2026-12-27", ["제미나이"], ["클로드"]);
  assert.equal(beforeLine(before, k("2027-01-03", [], ["클로드"]), "한 주 전엔"), "한 주 전엔 제미나이가 남았어요.");
  assert.equal(beforeLine(k("2026-12-27", ["클로드", "GPT", "제미나이"], []), k("2027-01-03", ["클로드", "GPT"], []), "한 주 전엔"), "한 주 전엔 3곳이 남았어요.");
});
