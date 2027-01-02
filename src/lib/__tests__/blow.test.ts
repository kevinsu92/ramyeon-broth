import assert from "node:assert/strict";
import { test } from "node:test";
import { blowStrength } from "../blow.ts";

const wave = (amp: number) => Float32Array.from({ length: 2048 }, (_, i) => amp * (i % 2 ? 1 : -1));
const spectrum = (low: number, high: number) => Float32Array.from({ length: 1024 }, (_, i) => (i * (24000 / 1024) < 500 ? low : high));

test("입김: 크고 낮은 소리만 바람이다", () => {
  assert.equal(blowStrength(wave(0.01), spectrum(-20, -80), 48000), 0, "조용하면 아니다");
  assert.equal(blowStrength(wave(0.3), spectrum(-40, -40), 48000), 0, "고른 잡음이나 말소리는 아니다");
  assert.ok(blowStrength(wave(0.3), spectrum(-20, -70), 48000) > 0.8);
  assert.equal(blowStrength(wave(1), spectrum(-20, -70), 48000), 1);
});
