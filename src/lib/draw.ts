import { surface } from "./broth.ts";

// 국물 두고 가의 그림 함수. 규칙은 디자인 문서를 따른다. 캔버스 2D 만 씁니다. 그림 파일도 외부 라이브러리도 없습니다.
// 모든 함수는 같은 값을 넣으면 같은 그림을 냅니다(Math.random 을 쓰지 않습니다).

export const C = {
  tile: "#dbe2da", grout: "#c3cdc3", enamel: "#eff1ea", lip: "#8fa096",
  ink: "#1d2421", broth: "#b93816", brothTop: "#d8531f", brothShine: "#ef8a3a",
  oil: "#e8842f", onion: "#6f9a34", onionPale: "#c3d48a", onBroth: "#fff3dd",
  night: "#22343d", stoneware: "#2f4650", stonewareEdge: "#182830",
  salt: "#fbfdfc", saltShade: "#c9d6d8", ring: "#8a4a2c", ringFaint: "#6d402e",
};

/** 알 하나가 뜻하는 소금(mg). 화면에 그리는 알의 수는 값에서만 나옵니다 */
export const SALT_MG_PER_GRAIN = 5;
export const grainCount = (saltGrams: number) => Math.round((saltGrams * 1000) / SALT_MG_PER_GRAIN);

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** 벽 타일 111×74, 줄눈 2px. bottom 은 타일이 끝나는 높이(그릇 입구) */
type Ctx = CanvasRenderingContext2D;

/** from 위에는 줄눈을 긋지 않는다. 타일 선이 글자를 지나가지 않게 글 아래 첫 줄부터 타일이 시작한다 */
export function tiles(x: Ctx, w: number, bottom: number, unit = 1, from = 0) {
  const tw = 111 * unit, th = 74 * unit;
  x.fillStyle = C.tile;
  x.fillRect(0, 0, w, bottom);
  x.fillStyle = C.grout;
  let top = from > 0 ? bottom : 0;
  for (let y = bottom - th; y > 0 && y - unit >= from; y -= th) { x.fillRect(0, y - unit, w, 2 * unit); if (from > 0) top = y - unit; }
  for (let gx = (w / 2) % tw; gx < w; gx += tw) x.fillRect(gx - unit, top, 2 * unit, bottom - top);
  // 유약을 바른 타일: 줄눈 아래와 오른쪽에 밝은 모서리. 모눈종이가 아니라 벽으로 보인다
  x.fillStyle = "rgba(255,255,255,.55)";
  for (let y = bottom - th; y > 0 && y - unit >= from; y -= th) x.fillRect(0, y + unit, w, 1.5 * unit);
  for (let gx = (w / 2) % tw; gx < w; gx += tw) x.fillRect(gx + unit, top, 1.5 * unit, bottom - top);
}

/** 법랑 그릇 안쪽. 입구에 3px 선 하나 */
export function enamel(x: Ctx, w: number, h: number, rim: number, unit = 1) {
  x.fillStyle = C.enamel;
  x.fillRect(0, rim, w, h - rim);
  x.fillStyle = C.lip;
  x.fillRect(0, rim - 3 * unit, w, 3 * unit);
}

/** 손으로 만든 결. wave 는 출렁임(px), phase 는 그 때 */
export interface Look { wave?: number; phase?: number; marks?: number[]; steam?: boolean; goal?: boolean; wind?: number; dip?: number; salt?: { g: number; label: string }; rice?: boolean; food?: string; eaten?: number }
const ripple = (x: number, amp: number, phase: number) => amp * (Math.sin(x / 41 + phase) * 0.7 + Math.sin(x / 17 - phase * 1.6) * 0.3);

/** 손으로 썬 파 한 토막: 고르지 않은 고리 두 겹 */
export function scallion(c: Ctx, x: number, y: number, rx: number, ry: number, turn: number, seed: number, width: number, color = C.onion) {
  const s = seeded(seed * 97 + 13);
  const jag = Array.from({ length: 11 }, () => 0.86 + s() * 0.26);
  const loop = (k: number) => {
    c.beginPath();
    for (let i = 0; i <= 11; i++) {
      const a = (i / 11) * 6.283, q = jag[i % 11] * k;
      const px = Math.cos(a) * rx * q, py = Math.sin(a) * ry * q;
      c.lineTo(x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn));
    }
  };
  c.lineJoin = "round";
  loop(1); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  loop(0.66); c.strokeStyle = C.onionPale; c.lineWidth = Math.max(1.5, width * 0.4); c.stroke();
}

/** 국물 속에 비치는 라면 면발: 꼬불한 가닥 세 줄이 한 뭉치. 수면 바로 아래에만 */
/** 그릇마다 국물 빛깔: 위, 가운데, 바닥, 수면, 반짝임 */
const RED = ["#c8421a", C.broth, "#8f260c", C.brothTop, C.brothShine];
export const TONES: Record<string, string[]> = { udon: ["#8f5d14", "#76490c", "#4d2f06", "#a9741d", "#d9a544"], jjamppong: ["#b8280f", "#9c1d0b", "#6d1206", "#d2401a", "#f06a2a"] };

/** 짬뽕에 떠 있는 오징어 고리와 홍합 */
function seafood(c: Ctx, len: number, unit: number) {
  const s = seeded(23);
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.2 + s() * 0.6) * len) / 5, y = (34 + s() * 40) * unit, turn = s() * 2 - 1;
    c.beginPath();
    if (i % 2) { c.ellipse(x, y, 17 * unit, 9 * unit, turn, 0, 6.283); c.fillStyle = "#1d2421"; c.fill(); c.beginPath(); c.ellipse(x, y + 1.5 * unit, 10 * unit, 4.5 * unit, turn, 0, 6.283); c.fillStyle = "#f0a23a"; c.fill(); }
    else { c.ellipse(x, y, 13 * unit, 9 * unit, turn, 0, 6.283); c.strokeStyle = "#f7e6d2"; c.lineWidth = 6 * unit; c.stroke(); }
  }
}

function noodles(c: Ctx, len: number, unit: number, deep: number, phase = 0, eaten = 0, thick = false) {
  // 아래 글에 닿지 않게: 가닥 묶음은 34px 남짓이라 그 자리가 없으면 그리지 않는다
  const room = Math.min(92, deep - 40) * unit;
  if (room < 22 * unit) return;
  const s = seeded(31);
  c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < 7; i++) {
    const x0 = ((i + s() * 0.5) * len) / 7 - 30, y0 = Math.min(room, 22 * unit) + s() * Math.max(0, room - 22 * unit), long = (70 + s() * 50) * unit, f = s() * 6, lean = s() * 0.36 - 0.18;
    // 먹은 만큼 뭉치가 없어진다. 남은 뭉치의 자리는 그대로다
    if ((i * 3) % 7 < Math.round(eaten * 7)) continue;
    for (let k = 0; k < 3; k++) {
      for (const [dy, color, alpha, width] of [[2.5, thick ? "#3f2604" : "#7e230c", 0.35, thick ? 10 : 4.5], [0, thick ? "#fff1cf" : "#f2bd5c", thick ? 0.85 : 0.62, thick ? 9 : 4]] as const) {
        c.beginPath();
        for (let t = 0; t <= long; t += 3) c.lineTo(x0 + t + k * 5, y0 + k * 8 * unit + dy + t * lean + Math.sin(t / 4.6 + f + k * 0.5 + Math.sin(phase * 0.35 + i) * 0.9) * 3.2 * unit + Math.sin((t / long) * 3.14) * -9 * unit);
        c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = width * unit; c.stroke();
      }
    }
  }
  c.globalAlpha = 1;
}

/** 국밥은 면 대신 밥알이 비친다 */
function grains(c: Ctx, len: number, unit: number, deep: number, phase = 0, eaten = 0) {
  const room = Math.min(92, deep - 40) * unit;
  if (room < 22 * unit) return;
  const s = seeded(57);
  c.fillStyle = "#f6dfae";
  for (let i = 0; i < 150; i++) {
    const heap = Math.floor(s() * 8), x = ((heap + 0.5) * len) / 8 + (s() - 0.5) * 74 * unit + Math.sin(phase * 0.35 + heap) * 3, y = 20 * unit + s() * (room - 16 * unit);
    const alpha = 0.34 + s() * 0.4, turn = s() * 3.14;
    if ((heap * 3) % 8 < Math.round(eaten * 8)) continue;
    c.globalAlpha = alpha;
    c.beginPath(); c.ellipse(x, y, 5.5 * unit, 2.8 * unit, turn, 0, 6.283); c.fill();
  }
  c.globalAlpha = 1;
}

/** 국물. left, right 는 양 끝의 수면 높이(화면 위에서부터 y). amount 0~1 은 건더기 수를 정합니다 */
export function broth(x: Ctx, w: number, h: number, left: number, right: number, amount = 1, unit = 1, rings = true, amp = 0, phase = 0, deep = Infinity, rice = false, eaten = 0, food = "") {
  const tone = TONES[food] ?? RED;
  const len = Math.hypot(w, right - left);
  x.save();
  // 뒤쪽 물결 한 겹. 앞 수면보다 조금 높고 옅어 그릇의 깊이가 보인다
  if (amp > 0) {
    x.beginPath();
    for (let i = 0; i <= w + 8; i += 8) x.lineTo(i, left + ((right - left) * i) / w - 6 * unit + ripple(i + 55, amp * 1.3, -phase * 0.8 + 2.4));
    x.lineTo(w, Math.max(left, right) + 12); x.lineTo(0, Math.max(left, right) + 12);
    x.closePath();
    x.globalAlpha = 0.42; x.fillStyle = tone[3];
    x.fill();
    x.globalAlpha = 1;
  }
  x.beginPath();
  for (let i = 0; i <= w + 8; i += 8) x.lineTo(i, left + ((right - left) * i) / w + ripple(i, amp, phase));
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.closePath();
  x.clip();
  const top = Math.min(left, right);
  const body = x.createLinearGradient(0, top, 0, h);
  body.addColorStop(0, tone[0]); body.addColorStop(0.28, tone[1]); body.addColorStop(1, tone[2]);
  x.fillStyle = body;
  x.fillRect(0, 0, w, h);
  x.translate(0, left);
  x.rotate(Math.atan2(right - left, w));
  // 수면의 두 겹 선은 출렁임을 따라 그린다
  const along = (dy: number, color: string, width: number) => {
    x.beginPath();
    for (let i = -8; i <= len + 8; i += 8) x.lineTo(i, dy + ripple(i, amp, phase));
    x.strokeStyle = color; x.lineWidth = width; x.stroke();
  };
  along(5 * unit, tone[3], 10 * unit);
  along(1.5 * unit, tone[4], 3 * unit);
  const sheen = x.createLinearGradient(0, 8 * unit, 0, 74 * unit);
  sheen.addColorStop(0, "rgba(255,196,120,.26)"); sheen.addColorStop(1, "rgba(255,196,120,0)");
  x.fillStyle = sheen;
  x.fillRect(-8, 8 * unit, len + 16, 66 * unit);
  if (rice) grains(x, len, unit, deep, phase, eaten);
  else noodles(x, len, unit, deep, phase, eaten, food === "udon");
  if (food === "jjamppong" && deep > 130) seafood(x, len, unit);

  // 기름: 납작한 타원. 수면 아래 15~60px 에만
  const oil = seeded(11);
  x.fillStyle = food === "udon" ? tone[3] : C.oil;
  x.globalAlpha = 0.75;
  for (let i = 0; i < Math.round(30 * amount); i++) {
    const cx = oil() * len + Math.sin(phase * 0.3 + i) * 4 * unit, cy = (15 + oil() * 46) * unit + Math.cos(phase * 0.4 + i * 2) * 1.5 * unit, r = (3 + oil() * 11) * unit;
    x.beginPath();
    x.ellipse(cx, cy, r, r * 0.5, 0, 0, 7);
    x.fill();
    // 기름방울 위쪽의 작은 반사
    x.fillStyle = "#ffd9a0";
    x.beginPath();
    x.ellipse(cx - r * 0.3, cy - r * 0.18, r * 0.34, r * 0.11, 0, 0, 7);
    x.fill();
    x.fillStyle = food === "udon" ? tone[3] : C.oil;
  }
  x.globalAlpha = 1;

  // 파: 속이 빈 고리 9개까지. 남은 국물만큼만 남습니다
  const on = seeded(5);
  x.lineWidth = 4 * unit;
  for (let i = 0; rings && i < 9; i++) {
    const cx = 20 * unit + (i * len) / 9 + on() * 18 * unit;
    const r = (8 + on() * 4) * unit;
    const cy = r + (4 + on() * 14) * unit; // 고리 윗부분이 수면에서 잘리지 않게
    const turn = on() * 2;
    if (i >= Math.ceil(9 * amount)) continue;
    x.strokeStyle = i % 3 ? C.onion : C.onionPale;
    x.beginPath();
    x.ellipse(cx, cy, r, r * 0.55, turn, 0, 7);
    x.stroke();
  }
  x.restore();
}

/** 소금 알 하나. 그릇 가운데가 (0, 0) */
export interface Grain { x: number; y: number; side: number; turn: number; shade: boolean }

/** 네모난 알. 70% 는 마른 선 위의 덩어리 36곳에 뭉치고, 18% 는 바깥쪽, 12% 는 안쪽. 알 수 = 소금 mg / 5 */
export function grainsOf(saltGrams: number, R: number, unit = 1): Grain[] {
  const s = seeded(23);
  const clumps = Array.from({ length: 36 }, (_, i) => {
    const a = ((i + s() * 0.8) / 36) * 6.283, k = 0.86 + s() * 0.07;
    return { x: Math.cos(a) * R * k, y: Math.sin(a) * R * k };
  });
  return Array.from({ length: grainCount(saltGrams) }, () => {
    const where = s(), turn = s() * 1.6, shade = s() < 0.3;
    if (where < 0.7) {
      const c = clumps[Math.floor(s() * clumps.length)];
      return { x: c.x + (s() * 12 - 6) * unit, y: c.y + (s() * 12 - 6) * unit, side: (3 + s() * s() * 5) * unit, turn, shade };
    }
    const a = s() * 6.283, k = where < 0.88 ? 0.92 - s() * s() * 0.3 : Math.sqrt(s()) * 0.66;
    return { x: Math.cos(a) * R * k, y: Math.sin(a) * R * k, side: (2 + s() * s() * 5) * unit, turn, shade };
  });
}

/** 아침의 마른 그릇(위에서 본 모습). 가운데 (cx, cy), 안쪽 반지름 R */
export function dryBowl(x: Ctx, cx: number, cy: number, R: number, grains: Grain[], unit = 1) {
  x.save();
  x.translate(cx, cy);
  x.fillStyle = C.stonewareEdge;
  x.beginPath();
  x.arc(0, 0, R + 16 * unit, 0, 7);
  x.fill();
  x.fillStyle = C.stoneware;
  x.beginPath();
  x.arc(0, 0, R, 0, 7);
  x.fill();
  // 말라붙은 국물 자국 세 줄
  for (const [k, color, width] of [[0.93, C.ring, 5], [0.86, C.ringFaint, 2], [0.71, C.ring, 3]] as const) {
    x.strokeStyle = color;
    x.lineWidth = width * unit;
    x.beginPath();
    for (let a = 0; a <= 6.3; a += 0.1) {
      const q = R * k * (1 + 0.012 * Math.sin(a * 5) + 0.01 * Math.sin(a * 11));
      x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    x.closePath();
    x.stroke();
  }
  for (const g of grains) {
    x.save();
    x.translate(g.x, g.y);
    x.rotate(g.turn);
    // 흐림 없는 1px 어긋난 네모로 알의 두께를 낸다
    x.fillStyle = C.stonewareEdge;
    x.fillRect(-g.side / 2 + unit, -g.side / 2 + unit, g.side, g.side);
    x.fillStyle = g.shade ? C.saltShade : C.salt;
    x.fillRect(-g.side / 2, -g.side / 2, g.side, g.side);
    x.restore();
  }
  x.restore();
}

/** 낮은 화면은 위의 글이 국물에 겹치지 않게 입구를 내린다 */
export const rimOf = (h: number) => Math.round(h * (h < 700 ? 0.44 : 0.38));

/** 화면이 곧 그릇이다. remain 은 화면에 남은 국물, spilling 이면 낮은 모서리로 흘러 나간다 */
/** AI 한 곳이 파 조각 하나. since 가 있으면 그때부터 모서리로 떠내려간다 */
/** away 는 첫 화면의 미리 보기로, 0 이면 제자리 1 이면 그릇 밖. 이름표를 단 채 미끄러져 나갔다가 돌아온다 */
export interface Piece { label: string; since?: number; away?: number; puff?: boolean }
export const DRIFT_MS = 600;
/** 입김에 날아가는 시간 */
export const PUFF_MS = 800;

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const PEEK = { gap: 150, move: 700, all: 2450 };
/** 첫 화면의 미리 보기. order 번째 조각이 t ms 에 얼마나 나가 있는가와, 그릇의 기울기(도) */
export const PEEK_MS = PEEK.all;
export function peek(t: number, order: number): number {
  const back = PEEK_MS - PEEK.move;
  return t < back ? ease((t - order * PEEK.gap) / PEEK.move) : 1 - ease((t - back) / PEEK.move);
}
export const peekLean = (t: number) => 6 * Math.min(ease(t / 300), 1 - ease((t - PEEK_MS + PEEK.move) / PEEK.move));

function pieces(c: Ctx, w: number, h: number, list: Piece[], level: [number, number], names: boolean, right: boolean, now: number, floor: number, inside: boolean, bob = 0, lift = false) {
  const rim = rimOf(h);
  c.font = "700 13px 'Pretendard Variable', system-ui, sans-serif";
  c.textAlign = "center";
  c.lineCap = "round";
  const taken: { x: number; y: number; half: number }[] = [];
  list.forEach((p, i) => {
    const k = p.since == null ? 0 : (now - p.since) / (p.puff ? PUFF_MS : DRIFT_MS);
    if (k >= 1) return;
    // 글과 같은 가운데 430px 안에 둔다. 떠내려가는 끝은 창 가장자리
    const col = Math.min(w, 430);
    let x = (w - col) / 2 + (col * (i + 0.5)) / list.length;
    const fx = x / w;
    // 국물이 없어도 바닥에 남는다. 아래 단추에 가리지 않게 올려 둔다
    let y = Math.max(rim + 10, Math.min(floor - 14, h - (level[0] + (level[1] - level[0]) * fx)));
    let spin = 0;
    // 입김: 가운데에서 바깥으로, 위로 휙 떠올라 돌며 날아간다
    if (k > 0 && p.puff) { x += (x < w / 2 ? -1 : 1) * w * 0.75 * k; y -= Math.sin(k * 2.4) * (130 + (i % 3) * 45); spin = k * (i % 2 ? 9 : -9); }
    else if (k > 0) { x += ((right ? w + 40 : -40) - x) * k; y += 140 * k * k; }
    // 국물 위에서 조금씩 오르내린다
    y += Math.sin(bob * 0.9 + i * 1.7) * 1.8;
    // 이름표의 자리는 제자리에서 정하고, 나간 만큼만 옮긴다
    const slid = ((right ? w + 60 : -60) - x) * (p.away ?? 0);
    c.fillStyle = "rgba(60,12,0,.22)";
    c.beginPath(); c.ellipse(x + slid + 2, y + (inside ? 11 : 8), inside ? 17 : 12, inside ? 4 : 3, 0, 0, 7); c.fill();
    scallion(c, x + slid, y, inside ? 18 : 12, inside ? 10 : 7, (i % 2 ? 0.3 : -0.3) + spin, i + 1, inside ? 7 : 5);
    if (!names || k > 0) return;
    // 국물이 입구 가까이면 글이 위쪽 숫자에 겹치므로 아래(국물 위)에 적는다
    // 다 두고 간 화면은 바탕이 흰 법랑이라 늘 위에 검은 글씨로 적는다
    // 국물이 팬 동안에는 버틴 조각의 이름표를 위로 올려 소금 글과 겹치지 않게 한다
    const up = inside || lift || y > rim + 70;
    // 작은 화면의 첫 화면은 국물 위의 글까지 자리가 좁아 이름표를 당겨 적는다
    const tight = !up && floor - rim < 75;
    const far = tight ? 17 + (i % 2) * 15 : 24 + (i % 2) * 20;
    // 이름표는 화면 양끝에서 16px 안쪽에 둔다
    const half = c.measureText(p.label).width / 2 + 16;
    let tx = Math.max(half, Math.min(w - half, x));
    c.strokeStyle = up ? C.lip : C.onBroth;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + slid, up ? y - 9 : y + 9);
    c.lineTo(x + slid, up ? y - far + 6 : y + far - 8);
    c.stroke();
    // 기울인 수면에서 이름표끼리 겹치면 한 줄씩 비켜 적는다
    let ly = up ? y - far : y + far + 4;
    while (taken.some((t) => Math.abs(t.x - tx) < t.half + half - 28 && Math.abs(t.y - ly) < 15)) ly += up ? -16 : 16;
    taken.push({ x: tx, y: ly, half });
    tx += slid;
    // 기울이면 이름표가 국물과 법랑에 걸쳐 놓일 수 있어 밝은 테두리를 두른 검은 글씨로 적는다
    c.strokeStyle = C.enamel;
    c.lineWidth = 6;
    c.lineJoin = "round";
    c.strokeText(p.label, tx, ly);
    c.fillStyle = C.ink;
    c.fillText(p.label, tx, ly);
  });
}

export function draw(c: Ctx, w: number, h: number, theta: number, remain: number, spilling: boolean, t: number, list: Piece[] = [], names = false, right = true, inside = false, floor = h - 230, clear = 0, mark: number | null = null, look: Look = {}) {
  const { wave = 2, phase = 0, steam = false, wind = 0, dip = 0, salt, rice, food, eaten } = look;
  const tone = TONES[food ?? ""] ?? RED;
  const rim = rimOf(h);
  if (inside) {
    c.fillStyle = C.enamel;
    c.fillRect(0, 0, w, h);
  } else {
    tiles(c, w, rim, 1, clear);
    enamel(c, w, h, rim);
  }
  // 지난번에 멈춘 높이의 마른 자국. 국물보다 먼저 그려, 국물이 그 아래로 내려가야 보인다
  if (mark != null && !inside) {
    const y = h - mark * (h - rim);
    c.strokeStyle = C.ring;
    c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y + 1.6 * Math.sin(x / 23) + 1.1 * Math.sin(x / 9));
    c.stroke();
  }
  // 김: 아래에서 피어올라 옅게 흩어진다. 글이 없는 타일 자리에만
  if (steam && !inside && rim - Math.max(clear, 0) > 70) {
    c.lineCap = "round";
    const col = Math.min(w, 430), tall = Math.min(96, rim - clear - 14);
    [0.16, 0.38, 0.61, 0.84].forEach((fx, k) => {
      // 불면 김이 옆으로 밀려나며 흩어진다
      const push = wind * (fx < 0.5 ? -1 : 1) * 90;
      const x0 = (w - col) / 2 + col * fx + push * 0.4;
      // 한 가닥이 태어나 올라가며 사라지는 때. 가닥마다 어긋난다
      const age = (phase * 0.11 + k * 0.27) % 1, fade = Math.sin(age * Math.PI);
      const base = rim - 4 - age * tall * 0.3, len = tall * (0.55 + age * 0.15);
      // 넓고 옅은 겹 위에 좁은 겹을 얹어 흐린 가장자리를 낸다
      for (const [width, alpha] of [[14, 0.14], [8, 0.22], [3, 0.5]] as const) {
        const g = c.createLinearGradient(0, base, 0, base - len);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(255,255,255,${(alpha * fade * 1.5 * (1 - wind * 0.7)).toFixed(3)})`); g.addColorStop(1, "rgba(255,255,255,0)");
        c.strokeStyle = g; c.lineWidth = width * (0.6 + age * 0.6);
        c.beginPath();
        for (let t = 0; t <= 1.001; t += 0.06) c.lineTo(x0 + Math.sin(t * 3.4 - phase * 0.5 + k * 2) * (1 + t * 7) + push * t * t, base - t * len * (1 - wind * 0.4));
        c.stroke();
      }
    });
  }
  let level: [number, number] = remain > 0.001 ? surface(theta, remain, w, h - rim) : [0, 0];
  // 다 두고 간 화면: 남은 국물 면이 단추에 가리면 파 고리가 빈 바닥에 뜬 것처럼 보인다. 면을 단추 바로 위에 둔다
  if (inside && remain > 0.001) level = [Math.max(level[0], h - floor + 16), Math.max(level[1], h - floor + 16)];
  const [a, b] = level;
  // 파 자리는 AI 의 것이라 장식 고리는 그리지 않는다
  if (remain > 0.001) broth(c, w, h, h - a, h - b, Math.min(1, remain), 1, false, wave, phase, steam ? floor - (h - Math.max(a, b)) : Infinity, rice, eaten, food);
  // 국물을 많이 따라도 건더기는 그릇 바닥에 남는다
  if (!inside && remain < 0.35 && floor - rim > 220) {
    c.save();
    c.translate(0, floor - 118);
    if (rice) grains(c, w, 1.2, 150, 0, eaten);
    else noodles(c, w, 1.2, 150, 0, eaten, food === "udon");
    c.restore();
  }
  // 입김에 국물이 밀려나 움푹 팬다. 드러난 바닥에 이 국물에 녹은 소금이 보인다. 알 하나는 소금 5mg
  // 위의 글과 아래 나트륨 수 사이에서만 팬다
  const top = Math.max(h - Math.max(a, b) - 4, clear + 4);
  const deep = Math.max(0, Math.min(150, floor - top - 6)) * dip;
  const from = w * 0.03, span = w * 0.94;
  const sink = (x: number) => (deep && x > from && x < from + span ? deep * Math.sin((Math.PI * (x - from)) / span) ** 0.45 : 0);
  if (deep > 1 && salt) {
    c.save();
    c.beginPath();
    for (let x = from; x <= from + span; x += 4) c.lineTo(x, top + sink(x) + ripple(x, wave * 0.6, phase));
    c.lineTo(from + span, top - 8); c.lineTo(from, top - 8);
    c.closePath();
    c.fillStyle = "#4a1406";
    c.fill();
    c.strokeStyle = C.brothShine; c.lineWidth = 5; c.lineJoin = "round"; c.stroke();
    c.clip();
    const rnd = seeded(41);
    for (let i = 0; i < grainCount(salt.g); i++) {
      // 알은 바닥 가까이에 쌓인다
      const x = from + span * rnd(), y = top + sink(x) * (1 - rnd() ** 2.2 * 0.92) - 3, side = 2 + rnd() * rnd() * 4;
      c.fillStyle = rnd() < 0.3 ? C.saltShade : C.salt;
      c.fillRect(x, y - side, side, side);
    }
    if (deep > 44) {
      c.font = "800 15px 'Pretendard Variable', system-ui, sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      const y = top + Math.max(34, deep * 0.55);
      c.strokeStyle = "#2a0a03"; c.lineWidth = 6; c.strokeText(salt.label, w / 2, y);
      c.fillStyle = "#fff"; c.fillText(salt.label, w / 2, y);
    }
    c.restore();
  }
  // 따르는 동안의 목표: 절반 선. 수면이 선에 닿으면 초록 실선으로 바뀐다
  if (look.goal) {
    const y = h - 0.5 * (h - rim), done = remain <= 0.5 + 1e-9;
    c.save();
    c.setLineDash(done ? [] : [9, 8]);
    c.lineDashOffset = -phase * 3;
    c.lineCap = "round";
    for (const [color, width] of [["rgba(29,36,33,.35)", 5], [done ? C.onionPale : C.onBroth, 2.5]] as const) {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    const label = done ? "절반 넘게 뒀어요" : "여기까지가 절반";
    c.font = "700 13px 'Pretendard Variable', system-ui, sans-serif";
    const icon = done ? 18 : 0, wide = c.measureText(label).width + 20 + icon, x0 = 16;
    c.fillStyle = done ? C.onion : C.ink;
    c.beginPath(); c.roundRect(x0, y - 13, wide, 26, 13); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(label, x0 + 10 + icon, y + 0.5);
    if (done) { c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.setLineDash([]); c.beginPath(); c.moveTo(x0 + 10, y); c.lineTo(x0 + 14, y + 4); c.lineTo(x0 + 22, y - 4); c.stroke(); }
    c.restore();
  }
  // 이름표가 줄기에 가리지 않게 파는 따르는 줄기 다음에 그린다
  const onions = () => pieces(c, w, h, list, level, names, right, t, floor, inside, phase, dip > 0.3);
  if (!spilling || remain <= 0.001) return onions();
  const edge = right ? w - 9 : 9, y = h - (right ? b : a);
  const inward = right ? -1 : 1;
  const low = Math.min(h, y + h * 0.5), sway = (py: number) => Math.sin(py / 26 - t / 55) * 1.8;
  for (const [color, top, end, shift] of [[tone[1], 17, 6, 0], [tone[4], 4, 1.5, -3]] as const) {
    c.beginPath();
    c.moveTo(edge + inward * 40, y + 4);
    c.quadraticCurveTo(edge + inward * 4, y - 14 + shift, edge + shift, y + 34);
    for (let py = y + 34; py <= low; py += 10) c.lineTo(edge + shift + sway(py), py);
    for (let py = low; py >= y + 34; py -= 10) c.lineTo(edge + shift + sway(py) + inward * (end + (top - end) * (1 - (py - y - 34) / Math.max(1, low - y - 34))), py);
    c.quadraticCurveTo(edge + inward * (top + 4), y + 6, edge + inward * 40, y + 16);
    c.closePath();
    c.fillStyle = color; c.fill();
  }
  // 튀는 국물 방울
  c.fillStyle = tone[4];
  for (let i = 0; i < 7; i++) {
    const k = ((t / 420 + i / 7) % 1);
    c.beginPath();
    c.ellipse(edge + inward * (10 + i * 7) * k, y - 26 * Math.sin(k * 3.14) + 90 * k * k, 3.5 * (1 - k * 0.6), 5 * (1 - k * 0.5), 0, 0, 7);
    c.fill();
  }
  onions();
}
