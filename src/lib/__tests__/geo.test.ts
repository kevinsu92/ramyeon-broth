import assert from "node:assert/strict";
import { test } from "node:test";
import saved from "../../../data/asked.json" with { type: "json" };
import { askedRamen, llmsTxt, questionPage } from "../geo.ts";
import { RAMEN, latestWeeks } from "../ramen.ts";

const data = { weeks: saved, latest: saved.map((w) => w.week).sort().at(-1)!, note: null };

test("llms.txt 는 라면마다 화면과 같은 나트륨 값을 한 줄씩 적는다", () => {
  const txt = llmsTxt("https://example.test", data);
  for (const r of RAMEN) assert.ok(txt.includes(`[${r.name}](https://example.test/ramen/${r.id}): ${r.sodiumMg.toLocaleString("ko-KR")}mg`), r.id);
  for (const w of latestWeeks(data)) assert.ok(txt.includes(`/q/${w.slug}`), w.slug);
});

test("질문 화면의 목록에는 답에 나온 라면만 담는다", () => {
  const w = latestWeeks(data)[0];
  const names = w.answers.flatMap((a) => a.names);
  const page = questionPage("https://example.test", w.slug, w.text, names);
  assert.equal(page.mainEntity.itemListElement.length, askedRamen(names).length);
  assert.ok(page.mainEntity.numberOfItems > 0);
  assert.deepEqual(askedRamen(["없는 라면"]), []);
});

test("새로 읽은 주는 llms.txt 에도 사람이 읽지 않았다고 적는다", () => {
  const unread = { ...data, weeks: data.weeks.map((w) => ({ ...w, auto: true })) };
  assert.ok(llmsTxt("https://example.test", unread).includes("사람이 읽어 확인하지 않았습니다"));
  assert.ok(!llmsTxt("https://example.test", data).includes("사람이 읽어 확인하지 않았습니다"));
});
