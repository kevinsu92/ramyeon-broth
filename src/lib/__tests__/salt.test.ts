import assert from "node:assert/strict";
import test from "node:test";
import { grainCount } from "../draw.ts";
import { knock, roll, rolling, wallOf } from "../salt.ts";

const R = 132, STEP = 1 / 60;
const run = (salt: number, sec: number, ax: number, ay: number) => {
  const g = rolling(salt, R);
  let hits = 0, awake = true;
  for (let i = 0; i < sec * 60; i++) { const h = roll(g, R, ax, ay, STEP); hits += h.hits; awake = h.awake; }
  return { g, hits, awake };
};

test("알의 수는 소금에서만 나오고 굴러도 그릇 밖으로 나가지 않는다", () => {
  for (const salt of [0.2, 1.5, 3.7]) {
    const { g } = run(salt, 3, 6, -7);
    assert.equal(g.length, grainCount(salt));
    assert.ok(g.every((x) => Number.isFinite(x.x) && Math.hypot(x.x, x.y) <= wallOf(R) + 0.01));
  }
});

test("아래로 기울이면 아래에 모이고 평평하면 말라붙은 채로 있다", () => {
  const { g } = run(1.5, 3, 0, 8);
  assert.ok(g.filter((x) => x.y > 0).length > g.length * 0.95);
  const flat = run(1.5, 1, 0, 0);
  assert.deepEqual(flat.g.map((x) => [x.x, x.y]), rolling(1.5, R).map((x) => [x.x, x.y]));
  assert.equal(flat.awake, false);
});

test("많이 두고 갈수록 더 많이 부딪힌다", () => {
  const [a, b, c] = [0.4, 1.5, 3.7].map((s) => run(s, 3, 0, 8).hits);
  assert.ok(a > 0 && a < b && b < c, `${a} ${b} ${c}`);
});

test("톡 치면 가까운 알이 튀고 곧 멈춘다", () => {
  const g = rolling(1.5, R), before = g.map((x) => [x.x, x.y]);
  knock(g, 100, 0);
  let i = 0;
  while (roll(g, R, 0, 0, STEP).awake && i < 600) i++;
  const moved = g.filter((x, k) => Math.hypot(x.x - before[k][0], x.y - before[k][1]) > 3).length;
  assert.ok(moved > 10 && moved < g.length && i < 180, `${moved} ${i}`);
});

test("친 뒤에 기울여도 위에 매달린 알이 없고 5초 안에 조용해진다", () => {
  // flat 은 치고 나서 기울이기까지의 걸음. 알이 막 멈추려는 때에 기울여도 매달리면 안 된다
  for (const salt of [0.4, 1.9, 3.7]) for (const flat of [10, 40, 50, 58, 100]) {
    const g = rolling(salt, R);
    knock(g, 108, 0);
    for (let i = 0; i < flat; i++) roll(g, R, 0, 0, STEP);
    let i = 0;
    while (roll(g, R, -3, 6.5, STEP).awake && i < 600) i++;
    assert.ok(i < 300, `${salt}g ${flat} ${i}걸음`);
    const hung = g.filter((x) => (-3 * x.x + 6.5 * x.y) / 7.16 <= 0.3 * R).length;
    assert.equal(hung, 0, `${salt}g ${flat} ${hung}알`);
  }
});
