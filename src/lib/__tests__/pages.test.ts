import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import saved from "../../../data/asked.json" with { type: "json" };
import { findKey } from "../../../scripts/leak.mjs";
import { fetchedText } from "../genrank.ts";
import { latestWeeks, loadWeeks } from "../ramen.ts";

const AT = "2027-01-05T03:00:00.000Z";
const last = saved.map((w) => w.week).sort().at(-1)!;
const lastWeeks = saved.filter((w) => w.week === last);
const load = (weeks: unknown) => loadWeeks({ env: { LIVE_WEEKS: JSON.stringify({ at: AT, weeks }) }, fetch: () => { throw new Error("빌드 값이 있으면 부르지 않는다"); } });

test("빌드 때 받은 값이 저장한 주와 같으면 사람이 읽은 저장본에 받은 때만 붙인다", async () => {
  const d = await load(lastWeeks);
  assert.deepEqual([d.latest, d.fetched, d.note, d.weeks.length], [last, AT, null, saved.length]);
  assert.ok(latestWeeks(d).every((w) => !("auto" in w)));
});
test("새 주나 바뀐 답은 규칙으로만 고른 값이라고 표시한다", async () => {
  const next = await load(lastWeeks.map((w) => ({ ...w, week: "2027-01-03" })));
  assert.deepEqual([next.latest, next.weeks.length, latestWeeks(next).every((w) => w.auto)], ["2027-01-03", saved.length + 2, true]);
  const changed = await load(lastWeeks.map((w) => ({ ...w, answers: w.answers.slice(1) })));
  assert.deepEqual([changed.weeks.length, latestWeeks(changed).every((w) => w.auto)], [saved.length, true]);
});
test("이전 주나 깨진 값은 저장본으로 만들고 받은 때를 적지 않는다", async () => {
  for (const weeks of [lastWeeks.map((w) => ({ ...w, week: "2020-01-05" })), [lastWeeks[0]], null]) {
    const d = await load(weeks);
    assert.equal(d.fetched, undefined);
    assert.match(d.note!, /저장해 둔 값/);
  }
});
test("받은 때는 한국 시각으로 적는다", () => assert.equal(fetchedText(AT), "2027년 1월 5일 12시"));
test("내보낸 파일에 키나 키 모양이 있으면 잡아낸다", () => {
  const dir = mkdtempSync(join(tmpdir(), "broth-leak-"));
  writeFileSync(join(dir, "a.js"), "const x = 1");
  assert.deepEqual(findKey(dir, "secret-value"), []);
  writeFileSync(join(dir, "b.js"), "x secret-value y");
  writeFileSync(join(dir, "c.txt"), ["grk", "abcdefgh1234"].join("_"));
  assert.equal(findKey(dir, "secret-value").length, 2);
  rmSync(dir, { recursive: true });
});
