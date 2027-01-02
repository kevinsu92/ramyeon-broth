// 떠먹고 건져 먹는 장면. 젓가락과 숟가락이 국물에 들어갔다가 올라와 입 쪽으로 다가온다.
// 그림은 진행도 t(0~1)만으로 정해져, 같은 t 면 늘 같은 장면이다.
export type Bite = "noodle" | "rice" | "broth";
export const BITE_MS: Record<Bite, number> = { noodle: 1650, rice: 1400, broth: 1150 };
/** 입에 닿는 때. 소리와 진동을 여기에 맞춘다 */
export const MOUTH: Record<Bite, number> = { noodle: 0.66, rice: 0.72, broth: 0.68 };

export const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** t 가 from~to 사이를 지난 만큼 */
const part = (t: number, from: number, to: number) => ease((t - from) / (to - from));

export interface Tool { x: number; y: number; scale: number; alpha: number }

/** 수저 끝의 자리. surf 는 국물 면의 y */
export function toolAt(t: number, kind: Bite, w: number, h: number, surf: number): Tool {
  const cx = w * 0.48, start = { x: w * 0.86, y: surf - 100 }, dip = surf + (kind === "noodle" ? 16 : 26), top = surf - (kind === "noodle" ? 104 : 72), mouth = h * 0.8;
  const inn = part(t, 0, 0.2), lift = part(t, 0.3, 0.6), come = part(t, MOUTH[kind] - 0.08, 0.95);
  let x = mix(start.x, cx, inn), y = mix(start.y, dip, inn);
  x = mix(x, cx + 12, lift); y = mix(y, top, lift);
  x = mix(x, w * 0.5, come); y = mix(y, mouth, come);
  return { x, y, scale: mix(1, 1.75, come), alpha: Math.min(clamp(t / 0.06), 1 - part(t, 0.9, 1)) };
}

type Ctx = CanvasRenderingContext2D;
const line = (c: Ctx, pts: [number, number][], color: string, width: number) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
};
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, turn: number, color: string) => {
  c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, Math.PI * 2); c.fillStyle = color; c.fill();
};
/** 손잡이처럼 끝으로 갈수록 가늘어지는 막대 */
const rod = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, color: string, shine: string) => {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, ux = Math.cos(a) / 2, uy = Math.sin(a) / 2;
  c.beginPath(); c.moveTo(x0 + ux * w0, y0 + uy * w0); c.lineTo(x1 + ux * w1, y1 + uy * w1); c.lineTo(x1 - ux * w1, y1 - uy * w1); c.lineTo(x0 - ux * w0, y0 - uy * w0); c.closePath();
  c.fillStyle = color; c.fill();
  line(c, [[x0 - ux * w0 * 0.3, y0 - uy * w0 * 0.3], [x1 - ux * w1 * 0.3, y1 - uy * w1 * 0.3]], shine, Math.max(1, w0 * 0.18));
};

/** 건진 자리에서 퍼지는 물결 */
function rings(c: Ctx, x: number, surf: number, t: number, from: number) {
  for (let k = 0; k < 3; k++) {
    const age = (t - from - k * 0.07) / 0.28;
    if (age <= 0 || age >= 1) continue;
    c.globalAlpha = (1 - age) * 0.8;
    c.beginPath(); c.ellipse(x, surf + 6, 16 + age * 70, 4 + age * 13, 0, 0, Math.PI * 2);
    c.strokeStyle = "#ffb672"; c.lineWidth = 3; c.stroke();
  }
  c.globalAlpha = 1;
}

/** 떨어지는 국물 방울. 중력을 받아 점점 빨라지고 국물 면에 닿으면 사라진다 */
function drips(c: Ctx, x: number, y: number, surf: number, t: number, from: number, spread: number) {
  for (let k = 0; k < 7; k++) {
    const age = t - from - k * 0.045;
    if (age <= 0) continue;
    const dy = y + age * age * 2600, dx = x + Math.sin(k * 4.7) * spread;
    if (dy < surf) { oval(c, dx, dy, 3.2, 4.6 + age * 14, 0, "#d9581f"); oval(c, dx - 1, dy - 1, 1, 1.6, 0, "#ffc188"); }
  }
}

const STRANDS = 9, NODES = 12, CATCH = 0.26;
/** 건져 올린 면 가닥. 점을 이은 줄이 젓가락을 따라 끌려가며 흔들린다(Verlet 적분).
 *  처음부터 t 까지 일정한 간격으로 셈해, 같은 t 면 늘 같은 모양이다. */
export function noodleStrands(t: number, w: number, h: number, surf: number): [number, number][][] {
  if (t <= CATCH) return [];
  const dt = 1 / 60, long = BITE_MS.noodle / 1000;
  const start = toolAt(CATCH, "noodle", w, h, surf);
  const strands = Array.from({ length: STRANDS }, (_, i) => Array.from({ length: NODES }, (_, k) => {
    // 집기 직전에는 국물 속에 옆으로 풀어져 있다
    const x = start.x + (i - (STRANDS - 1) / 2) * 5 + Math.sin(i * 2.3 + k * 1.1) * k * 5, y = surf + 14;
    return { x, y, px: x, py: y };
  }));
  for (let time = CATCH * long; time <= t * long; time += dt) {
    const now = time / long, tip = toolAt(now, "noodle", w, h, surf), s = tip.scale, slurp = part(now, MOUTH.noodle, 0.93);
    strands.forEach((pts, i) => {
      const seg = ((150 + ((i * 37) % 60)) * s * (1 - slurp * 0.92)) / (NODES - 1);
      for (let k = 1; k < NODES; k++) {
        const p = pts[k], vx = (p.x - p.px) * 0.8, vy = (p.y - p.py) * 0.86;
        p.px = p.x; p.py = p.y;
        // 가닥마다 조금씩 다른 결을 주어 나란히 뭉치지 않게 한다
        p.x += vx + Math.sin(k * 0.9 + i * 1.7 + time * 9) * 0.18 + (pts[0].x + (i - (STRANDS - 1) / 2) * k * 0.5 - p.x) * 0.09;
        p.y += vy + 7000 * dt * dt;
      }
      pts[0].x = tip.x + (i - (STRANDS - 1) / 2) * 3.4 * s; pts[0].y = tip.y;
      for (let pass = 0; pass < 6; pass++) for (let k = 1; k < NODES; k++) {
        const a = pts[k - 1], p = pts[k], dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
        p.x = a.x + (dx / d) * seg; p.y = a.y + (dy / d) * seg;
      }
      // 다 빠져나오기 전의 끝은 국물 속에 남아 있다
      if (now < 0.62) for (const p of pts) if (p.y > surf + 14) p.y = surf + 14;
    });
  }
  return strands.map((pts) => pts.map((p) => [p.x, p.y]));
}

/** 점 사이를 둥글게 잇는다 */
const curve = (c: Ctx, pts: [number, number][], color: string, width: number) => {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
};

function noodle(c: Ctx, t: number, w: number, h: number, surf: number) {
  const tip = toolAt(t, "noodle", w, h, surf), s = tip.scale;
  rings(c, w * 0.48, surf, t, 0.18);
  rings(c, w * 0.48, surf, t, 0.52);
  c.globalAlpha = tip.alpha;
  c.lineCap = "round"; c.lineJoin = "round";
  if (t > CATCH) {
    noodleStrands(t, w, h, surf).forEach((pts, i) => {
      curve(c, pts, "#b8661c", 6.6 * s);
      curve(c, pts, i % 3 ? "#f4c262" : "#ffd47a", 4.8 * s);
      curve(c, pts.map(([x, y]) => [x - 1.2 * s, y]), "#fff0bd", 1.3 * s);
    });
    drips(c, tip.x, Math.min(surf, tip.y + 60), surf, t, 0.4, 30);
  }
  // 젓가락 두 짝. 집기 전에는 벌어져 있다
  const gap = mix(24, 7, part(t, 0.2, 0.28)) * s, reach = 250 * s, a = -0.62;
  for (const side of [-1, 1]) {
    const x0 = tip.x - 12 * s, y0 = tip.y + side * gap * 0.5;
    rod(c, x0 + Math.cos(a) * reach, y0 + Math.sin(a) * reach + side * 10 * s, x0, y0, 11 * s, 5 * s, "#7b4a26", "#c08a55");
  }
  c.globalAlpha = 1;
}

function spoon(c: Ctx, t: number, w: number, h: number, surf: number, kind: "rice" | "broth") {
  const p = toolAt(t, kind, w, h, surf), s = p.scale, tipped = part(t, MOUTH[kind], 0.9), full = t > 0.24;
  rings(c, w * 0.48, surf, t, 0.18);
  rings(c, w * 0.48, surf, t, 0.44);
  c.save();
  c.globalAlpha = p.alpha;
  c.translate(p.x, p.y); c.scale(s, s); c.rotate(-tipped * 0.45);
  rod(c, 118, -96, 30, -12, 15, 8, "#cfd4cb", "#ffffff");
  oval(c, 0, 4, 44, 29, -0.14, "#9ea59a");
  oval(c, 0, 0, 44, 28, -0.14, "#e9ece5");
  oval(c, 0, 2, 35, 20, -0.14, "#c9cfc4");
  if (full) {
    const left = 1 - tipped;
    if (kind === "broth") {
      oval(c, 0, 2, 34 * left, 19 * left, -0.14, "#d4561f");
      oval(c, -8 * left, -3 * left, 13 * left, 4.5 * left, -0.3, "#f08a3c");
      oval(c, 12 * left, 6 * left, 5 * left, 3.4 * left, 0, "#f3a54a");
    } else {
      oval(c, 0, 0, 33 * left, 18 * left, -0.14, "#d9661f");
      for (let i = 0; i < 44; i++) {
        if (i / 44 > left) break;
        const a = i * 2.4, r = Math.sqrt((i + 0.5) / 44);
        oval(c, Math.cos(a) * r * 27, Math.sin(a) * r * 11 - 9 * (1 - r), 6.2, 3.6, a * 1.3, i % 4 ? "#fff3d6" : "#fbe3b4");
      }
      if (left > 0.4) { oval(c, -9, -13, 11, 6, 0.3, "#8a4a2c"); oval(c, 12, -8, 8, 5, -0.4, "#9c5835"); oval(c, 2, -18, 5, 2.6, 0.8, "#5f8f3a"); oval(c, -16, -3, 4.5, 2.4, -0.6, "#7cae4c"); }
    }
    // 숟가락 아래로 식는 김
    c.lineCap = "round";
    for (let k = 0; k < 3 && t < MOUTH[kind]; k++) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 10; i++) pts.push([(k - 1) * 17 + Math.sin(i / 1.7 + k * 2 + t * 22) * 4, -22 - i * 4.6]);
      line(c, pts, "rgba(255,255,255,.34)", 4);
    }
  }
  c.restore();
  // 국물에 잠긴 만큼은 국물 빛에 가려진다
  if (p.y + 10 > surf && t < 0.4) { c.globalAlpha = 0.72 * p.alpha; oval(c, p.x, surf + 16, 52, 14, 0, "#c8421a"); c.globalAlpha = 1; }
  if (full && t < 0.8) { c.globalAlpha = p.alpha; drips(c, p.x - 6, p.y + 24 * s, surf, t, 0.34, 20); c.globalAlpha = 1; }
}

/** w×h 의 빈 바탕에 t 장면을 그린다 */
export function drawBite(c: Ctx, kind: Bite, t: number, w: number, h: number, surf: number) {
  c.clearRect(0, 0, w, h);
  if (t <= 0 || t >= 1) return;
  if (kind === "noodle") noodle(c, t, w, h, surf);
  else spoon(c, t, w, h, surf, kind);
}
