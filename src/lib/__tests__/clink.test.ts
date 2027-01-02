import assert from "node:assert/strict";
import { test } from "node:test";
import { knocker } from "../knock.ts";
import { qr } from "../qr.ts";

const feed = (xs: number[], ios = false) => { const k = knocker(ios); return xs.map((x, i) => k({ x, y: 9.8, z: 0 }, i * 16)).filter((s) => s !== null); };
const still = Array<number>(20).fill(0);

test("가만히 있다가 한 번 튀면 한 번 짠", () => {
  assert.deepEqual(feed([...still, -12, 6, -3, 1, ...still]), [1]);
  assert.deepEqual(feed([...still, 12, ...still]), [-1]);
  assert.deepEqual(feed([...still, 12, ...still], true), [1]);
});

test("흔들거나 가볍게 건드리면 짠이 아니다", () => {
  assert.deepEqual(feed(Array.from({ length: 120 }, (_, i) => 15 * Math.sin((2 * Math.PI * 4 * i) / 60))), []);
  assert.deepEqual(feed([...still, 3, ...still]), []);
});

test("QR 크기와 길이 한계", () => {
  assert.equal(qr("a")!.length, 21);
  assert.equal(qr("a".repeat(134))!.length, 41);
  assert.equal(qr("a".repeat(135)), null);
});
