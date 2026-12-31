import test from "node:test";
import assert from "node:assert/strict";
import { capacity, dueBowl, eatMg, UPRIGHT, halOf, isIos, leftMg, month, morningAfter, morningIcs, parseBowls, readReply, readSent, saltG, steady, stopLine, surface, tiltOf, writeReply, writeSent, whenWord } from "../broth.ts";

test("시안의 표: 390×844 화면에서 각도마다 남는 국물", () => {
  const w = 390, depth = 844 - Math.round(844 * 0.38);
  assert.deepEqual([10, 30, 45, 60, 80, 85].map((d) => Math.round(capacity(d, w, depth) * 100)), [93, 78, 63, 39, 12, 0]);
});
test("수면은 넓이를 지키고 기울인 쪽이 달라진다", () => {
  const [l, r] = surface(30, 0.5, 390, 523);
  assert.ok(r > l);
  assert.ok(Math.abs((l + r) / 2 - 523 * 0.5) < 0.01);
  assert.ok(surface(-30, 0.5, 390, 523)[0] > surface(-30, 0.5, 390, 523)[1]);
});
test("기울기 부호는 아이폰과 안드로이드가 반대", () => {
  const g = { x: -5, y: 8, z: 0 };
  assert.ok(tiltOf(g, false) > 0);
  assert.equal(tiltOf(g, true), -tiltOf(g, false));
});
test("아이폰만 부호를 뒤집는다", () => {
  assert.ok(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)", 5));
  assert.ok(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5));
  assert.ok(!isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0));
  assert.ok(!isIos("Mozilla/5.0 (Linux; Android 16) Chrome/159", 5));
});
test("손이 흔들린 값은 버리고, 기울기는 조금씩 따라간다", () => {
  assert.equal(steady(UPRIGHT, { x: 30, y: 9, z: 0 }), UPRIGHT);
  let g = steady(UPRIGHT, { x: -9.8, y: 0, z: 0 });
  assert.ok(Math.abs(tiltOf(g, false)) < 20, "한 번 튄 값으로는 크게 기울지 않는다");
  for (let i = 0; i < 20; i++) g = steady(g, { x: -9.8, y: 0, z: 0 });
  assert.ok(tiltOf(g, false) > 85);
});
test("나트륨과 소금 셈", () => {
  assert.equal(leftMg(1790, 0.82, 1), 0);
  assert.equal(leftMg(1790, 0.82, 0), 1470);
  assert.equal(eatMg(1790, 0.82, 0.4), 910);
  assert.equal(saltG(880), 2.2);
});
test("멈춤 문장", () => {
  assert.deepEqual(stopLine(0.4), ["6할은", "두고 가시네요."]);
  assert.deepEqual(stopLine(0.02), ["거의 다", "두고 가시네요."]);
  assert.deepEqual(stopLine(0.98), ["다 드시고", "가시네요."]);
  assert.equal(halOf(0.4), 6);
});
test("아침: 밤에 두고 가면 다음 날 6시, 새벽이면 그날 6시", () => {
  assert.equal(morningAfter(new Date(2026, 11, 30, 23).getTime()), new Date(2026, 11, 31, 6).getTime());
  assert.equal(morningAfter(new Date(2026, 11, 31, 1).getTime()), new Date(2026, 11, 31, 6).getTime());
  const b = { at: new Date(2026, 11, 30, 23).getTime(), id: "shin", remain: 0.4, salt: 1.9 };
  assert.equal(dueBowl([b], new Date(2026, 11, 31, 5).getTime()), null);
  assert.equal(dueBowl([b], new Date(2026, 11, 31, 7).getTime()), b);
  assert.equal(dueBowl([{ ...b, seen: true }], new Date(2026, 11, 31, 7).getTime()), null);
});
test("달력: 날짜만 받고, 8시 일정 하나", () => {
  const ics = morningIcs("20261231", "https://example.com/")!;
  assert.match(ics, /DTSTART:20261231T080000\r\n/);
  assert.match(ics, /SUMMARY:어젯밤 국물 보러 가기/);
  for (const bad of ["20261340", "abc", "20261231\r\nX:1", ""]) assert.equal(morningIcs(bad, "u"), null);
});
test("가족 주소: 왕복되고 이상한 값은 받지 않는다", () => {
  const known = (id: string) => id === "shin";
  assert.deepEqual(readSent("#" + writeSent({ id: "shin", poured: 0.6, who: "mom" }), known), { id: "shin", poured: 0.6, who: "mom" });
  for (const bad of ["", "r=x&l=60&w=mom", "r=shin&l=999&w=mom", "r=shin&l=60&w=toString"]) assert.equal(readSent(bad, known), null, bad);
});
test("답장 주소: 두 그릇이 왕복되고, 보통 주소와 이상한 값은 답장이 아니다", () => {
  const known = (id: string) => id === "shin" || id === "buldak";
  const got = { id: "shin", poured: 0.6, who: "mom" } as const;
  assert.deepEqual(readReply("#" + writeReply(got, { id: "buldak", poured: 0.4 }), known), { got, theirs: { id: "buldak", poured: 0.4 } });
  for (const bad of [writeSent(got), "r=shin&l=60&w=mom&a=x&m=40", "r=shin&l=60&w=mom&a=shin&m=0", "r=shin&l=60&w=mom&a=shin&m=101", "a=shin&m=40"]) assert.equal(readReply(bad, known), null, bad);
});
test("이번 달 그릇은 하루에 하나만 센다", () => {
  const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
  const m = month([{ at: at(1, 1), id: "a", remain: 0, salt: 1 }, { at: at(1, 22), id: "a", remain: 0, salt: 2 }, { at: at(2, 22), id: "a", remain: 0, salt: 1.5 }, { at: new Date(2026, 10, 30).getTime(), id: "a", remain: 0, salt: 9 }], new Date(2026, 11, 30));
  assert.deepEqual(m, { days: 2, salt: 3.5 });
  assert.deepEqual(parseBowls("{"), []);
  assert.deepEqual(parseBowls('[{"at":"x"},null]'), []);
});

test("손댄 저장값은 버린다: 범위를 벗어난 남은 국물과 소금", () => {
  const b = { at: 1, id: "shin", remain: 0.5, salt: 1.5 };
  assert.deepEqual(parseBowls(JSON.stringify([b, { ...b, salt: 1e9 }, { ...b, salt: -5 }, { ...b, remain: 2 }, { ...b, remain: "0.5" }])), [b]);
});

test("보내는 글의 때는 두고 간 시각을 따른다", () => {
  const now = new Date(2026, 11, 30, 9).getTime();
  assert.equal(whenWord(now - 60_000, now), "방금 ");
  assert.equal(whenWord(new Date(2026, 11, 29, 23).getTime(), now), "어젯밤 ");
  assert.equal(whenWord(new Date(2026, 11, 29, 12).getTime(), now), "");
  assert.equal(whenWord(new Date(2026, 11, 28, 23).getTime(), now), "");
});
