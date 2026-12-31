// 마른 그릇의 소금 알이 구르는 셈. 화면 없이 시험한다. 알의 수는 소금 mg 에서만 나오고 구르는 동안 늘거나 줄지 않는다.
import { grainsOf, type Grain } from "./draw.ts";

/** 구르는 알. stuck 은 말라붙은 세기로, 기울이거나 치면 줄고 0 이면 떨어진다. px, py 는 0.2초 전의 자리.
 *  asleep 은 자리를 잡은 알이다. sx, sy 는 마지막으로 달라진 기울기 */
export interface Rolling extends Grain { vx: number; vy: number; stuck: number; px: number; py: number; age: number; asleep: boolean; lean: boolean; tries: number; sx: number; sy: number }
/** 이번 한 걸음에 난 소리의 재료. hits 는 그릇 벽에 부딪힌 알, slide 는 미끄러진 빠르기의 합(px/s) */
export interface Heard { hits: number; slide: number; awake: boolean }

const PX_PER_M = 150; // 기울기 1m/s² 를 화면 px/s² 로
export const wallOf = (R: number) => R * 0.93;

export const rolling = (saltGrams: number, R: number): Rolling[] =>
  grainsOf(saltGrams, R).map((g, i) => ({ ...g, vx: 0, vy: 0, px: g.x, py: g.y, age: 0, asleep: false, lean: false, tries: 0, sx: 0, sy: 0, stuck: 0.2 + ((i * 37) % 100) / 55 }));

/** 그릇을 톡 친다. 친 자리에서 가까운 알일수록 멀리 튄다 */
export function knock(grains: Rolling[], x: number, y: number, power = 460, reach = 70) {
  for (const g of grains) {
    const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy) || 1;
    const push = power * Math.exp(-d / reach);
    g.stuck -= push / 90;
    if (g.stuck <= 0 && push > 15) { g.asleep = false; g.tries = 0; g.age = 0; g.px = g.x; g.py = g.y; g.vx += (dx / d) * push; g.vy += (dy / d) * push; }
  }
}

/** 기울기 (ax, ay)(m/s², 화면 오른쪽과 아래가 양수)에서 dt 초를 굴린다 */
export function roll(grains: Rolling[], R: number, ax: number, ay: number, dt: number): Heard {
  const pull = Math.hypot(ax, ay), wall = wallOf(R);
  const heard: Heard = { hits: 0, slide: 0, awake: false };
  const cell = 7, cells = new Map<number, Rolling[]>();
  const key = (x: number, y: number) => Math.floor(x / cell) * 1000 + Math.floor(y / cell);
  const put = (g: Rolling) => { const k = key(g.x, g.y), near = cells.get(k); if (near) near.push(g); else cells.set(k, [g]); };
  for (const g of grains) {
    if (g.stuck > 0) {
      if (pull > 1) { g.stuck -= (pull - 1) * dt * 0.4; heard.awake = true; }
      continue;
    }
    // 기울기가 달라지면 멈춘 알도 구르던 알도 처음부터 다시 잰다
    if (Math.hypot(ax - g.sx, ay - g.sy) >= 0.8) { g.asleep = g.lean = false; g.tries = 0; g.age = 0; g.px = g.x; g.py = g.y; g.sx = ax; g.sy = ay; }
    if (g.asleep) { put(g); continue; }
    g.vx += ax * PX_PER_M * dt;
    g.vy += ay * PX_PER_M * dt;
    // 바닥과의 마찰. 거의 평평하면 멈춘다
    const v = Math.hypot(g.vx, g.vy), slow = 130 * dt;
    const keep = v <= slow ? 0 : ((v - slow) / v) * (1 - 1.2 * dt);
    g.vx *= keep; g.vy *= keep;
    g.x += g.vx * dt; g.y += g.vy * dt;
    put(g);
  }
  // 겹친 알을 서로 밀어 쌓이게 한다. 자리 잡은 알에 기댄 알은 느려진다
  const leaning = new Set<Rolling>();
  for (const g of grains) {
    if (g.stuck > 0 || g.asleep) continue;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of cells.get(key(g.x + i * cell, g.y + j * cell)) ?? []) {
        if (o === g) continue;
        const dx = g.x - o.x, dy = g.y - o.y, d = Math.hypot(dx, dy), gap = (g.side + o.side) / 2;
        if (d >= gap || d === 0) continue;
        const m = ((gap - d) / d) * 0.25;
        g.x += dx * m; g.y += dy * m;
        if (o.asleep) { leaning.add(g); g.lean = true; continue; }
        o.x -= dx * m; o.y -= dy * m;
        const sx = (o.vx - g.vx) * 0.08, sy = (o.vy - g.vy) * 0.08;
        g.vx += sx; g.vy += sy; o.vx -= sx; o.vy -= sy;
      }
    }
  }
  for (const g of grains) {
    if (g.stuck > 0 || g.asleep) continue;
    if (leaning.has(g)) { g.vx *= 0.8; g.vy *= 0.8; }
    const d = Math.hypot(g.x, g.y);
    if (d > wall) {
      const nx = g.x / d, ny = g.y / d, out = g.vx * nx + g.vy * ny;
      g.x = nx * wall; g.y = ny * wall;
      if (out > 0) { g.vx -= 1.35 * out * nx; g.vy -= 1.35 * out * ny; }
      if (out > 70) heard.hits++;
    }
    const v = Math.hypot(g.vx, g.vy);
    heard.awake = true;
    heard.slide += v;
    g.turn += v * dt * 0.05;
    // 받쳐 주는 것(평평한 바닥, 아래쪽 벽, 자리 잡은 알)이 있을 때만 멈춘다. 아니면 위쪽에 매달린다
    const held = pull < 1 || g.lean || (d >= wall - 0.5 && Math.abs(ax * g.y - ay * g.x) / wall < pull * 0.45 && ax * g.x + ay * g.y > 0);
    // 쌓인 알은 제자리에서 떨린다. 0.2초 동안 옮겨 간 거리가 짧으면 자리를 잡은 것이다
    if ((g.age += dt) >= 0.2) {
      // 같은 기울기에서 2초 넘게 떨기만 하는 알은 그 자리에 둔다
      const gone = Math.hypot(g.x - g.px, g.y - g.py);
      g.tries++;
      if (g.tries > 18 || (held ? gone < 3 : g.tries > 10 && gone < 12)) { g.asleep = true; g.vx = g.vy = 0; }
      g.age = 0; g.px = g.x; g.py = g.y; g.lean = false;
    }
  }
  return heard;
}
