// 그릇의 물 셈과, 두고 간 뒤의 셈(소금, 아침, 달력, 가족 주소). 화면 없이 시험한다.
import { isKept, type Kept } from "./weekly.ts";

/** 네모난 그릇(너비 w, 깊이 depth)을 deg 도 기울였을 때 남을 수 있는 양(0~1) */
export function capacity(deg: number, w: number, depth: number): number {
  const d = Math.abs(deg);
  if (d >= 85 || depth <= 0) return 0;
  const t = Math.tan((d * Math.PI) / 180);
  return w * t <= depth ? 1 - (w * t) / (2 * depth) : depth / (2 * t * w);
}

/** 남은 양 remain, 기울기 deg 일 때 왼쪽과 오른쪽 수면 높이(바닥 기준). 넓이로 푼다 */
export function surface(deg: number, remain: number, w: number, depth: number): [number, number] {
  const t = Math.tan((Math.max(-89, Math.min(89, deg)) * Math.PI) / 180);
  const area = remain * w * depth;
  const at = Math.abs(t);
  const full = (at * w) / 2 <= area / w;
  const hi = full ? area / w + (at * w) / 2 : Math.sqrt(2 * area * at);
  const lo = full ? area / w - (at * w) / 2 : hi - at * w;
  return t >= 0 ? [lo, hi] : [hi, lo];
}

/** 중력 값에서 좌우 기울기(도). 오른쪽으로 기울이면 양수. 아이폰은 부호가 반대다 */
export function tiltOf(g: { x: number; y: number; z: number }, ios: boolean): number {
  const deg = (Math.atan2(g.x, Math.hypot(g.y, g.z)) * 180) / Math.PI;
  return ios ? deg : -deg;
}

/** 아이패드는 맥이라고 알리므로 손가락 수로 가린다 */
export const isIos = (ua: string, touches: number) => /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && touches > 1);

export interface G { x: number; y: number; z: number }
export const UPRIGHT: G = { x: 0, y: 9.8, z: 0 };
/** 중력 값을 고른다. 손이 흔들려 크기가 중력과 크게 다른 값은 버리고, 나머지는 조금씩 따라간다 */
export function steady(prev: G, g: G): G {
  const size = Math.hypot(g.x, g.y, g.z);
  if (size < 7 || size > 12.5) return prev;
  const mix = (a: number, b: number) => a + (b - a) * 0.25;
  return { x: mix(prev.x, g.x), y: mix(prev.y, g.y), z: mix(prev.z, g.z) };
}

const round10 = (n: number) => Math.round(n / 10) * 10;
/** 두고 간 나트륨(mg). remain 은 남긴 것이 아니라 그릇에 남은 국물 */
export const leftMg = (sodiumMg: number, share: number, remain: number) => round10(sodiumMg * share * (1 - remain));
/** 드실 나트륨(mg) */
export const eatMg = (sodiumMg: number, share: number, remain: number) => round10(sodiumMg * (1 - share * (1 - remain)));
/** 라면 끓이는 물과 숟갈 한 번의 어림(mL) */
export const BROTH_ML = 500, SPOON_ML = 10;
/** 국물 ml 를 마셨을 때의 나트륨(mg). 국물 몫을 물 전체에 고르게 녹은 것으로 어림한다 */
export const sipMg = (sodiumMg: number, share: number, ml: number, broth = BROTH_ML) => Math.round((sodiumMg * share * Math.min(ml, broth)) / broth);

/** 면이나 밥을 다 먹는 데 드는 젓가락, 숟갈 수의 어림 */
export const NOODLE_BITES = 8, RICE_BITES = 10;
/** 건더기를 bites 번 먹었을 때의 나트륨(mg). 국물 몫이 아닌 나머지를 나눠 먹는 것으로 어림한다 */
export const biteMg = (sodiumMg: number, share: number, bites: number, all: number) => Math.round((sodiumMg * (1 - share) * Math.min(bites, all)) / all);

/** 두고 간 나트륨을 소금으로 치면(g, 소수 한 자리) */
export const saltG = (mg: number) => Math.round((mg * 2.54) / 100) / 10;

/** 두고 간 국물 비율을 몇 할로 */
export const halOf = (remain: number) => Math.round((1 - remain) * 10);
/** 두고 간 몫을 말로. 10할은 "전부" */
export const halText = (remain: number) => (halOf(remain) > 9 ? "전부" : `${halOf(remain)}할`);
export function stopLine(remain: number): [string, string] {
  const k = halOf(remain);
  if (k < 1) return ["다 드시고", "가시네요."];
  return [k > 9 ? "거의 다" : `${k}할은`, "두고 가시네요."];
}

/** 두고 간 뒤 처음 오는 아침 6시(기기 시각) */
export function morningAfter(at: number): number {
  const d = new Date(at);
  const six = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 6);
  if (six.getTime() <= at) six.setDate(six.getDate() + 1);
  return six.getTime();
}

export const ymd = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

/** YYYYMMDD 아침 8시의 달력 일정. 시각에 시간대를 붙이지 않아 받는 기기의 8시가 된다. 날짜가 아니면 null */
export function morningIcs(day: string, url: string): string | null {
  const m = /^(20\d\d)(\d\d)(\d\d)$/.exec(day);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//broth-leave-it//KO", "BEGIN:VEVENT", `UID:${day}-broth@broth-leave-it`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T080000`, `DTEND:${day}T081000`, "SUMMARY:어젯밤 국물 보러 가기", `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:어젯밤 국물 보러 가기", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

export const WHO = { mom: "엄마", dad: "아빠", friend: "친구", home: "식구" } as const;
export type Who = keyof typeof WHO;
/** 가족에게 보내는 주소의 # 뒤. 서버로 가지 않는다. 담는 것은 라면, 두고 간 비율, 부르는 말, 보낸 것을 알아보는 임의의 글자.
 *  라면과 비율이 같은 그릇을 주고받아도 n 이 달라 남의 그릇을 내 것으로 여기지 않는다 */
export interface Sent { id: string; poured: number; who: Who; n?: string }

export const writeSent = (s: Sent) => new URLSearchParams({ r: s.id, l: String(Math.round(s.poured * 100)), w: s.who, ...(s.n && { n: s.n }) }).toString();

/** 내가 보낸 주소인가. 임의의 글자까지 같을 때만 그렇다고 하고, 모르면 받은 그릇으로 보인다 */
export const isMine = (got: Sent, sent: string[]) => !!got.n && sent.includes(writeSent(got));

export function readSent(hash: string, known: (id: string) => boolean): Sent | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const id = q.get("r") ?? "", l = Number(q.get("l")), who = q.get("w") ?? "";
  if (!Object.hasOwn(WHO, who) || !Number.isInteger(l) || l < 5 || l > 100) return null;
  const n = q.get("n") ?? "";
  return known(id) ? { id, poured: l / 100, who: who as Who, ...(/^[a-z0-9]{1,8}$/.test(n) && { n }) } : null;
}

/** 답장 주소. 받은 그릇(r, l, w)에 답한 사람의 그릇(a, m)을 덧붙인다. 보낸 사람이 다른 폰에서 열어도 두 그릇이 다 있다 */
export interface Pour { id: string; poured: number }
export const writeReply = (got: Sent, mine: Pour) => `${writeSent(got)}&${new URLSearchParams({ a: mine.id, m: String(Math.round(mine.poured * 100)) })}`;
export function readReply(hash: string, known: (id: string) => boolean): { got: Sent; theirs: Pour } | null {
  const got = readSent(hash, known), q = new URLSearchParams(hash.replace(/^#/, ""));
  const id = q.get("a") ?? "", m = Number(q.get("m"));
  return got && known(id) && Number.isInteger(m) && m >= 5 && m <= 100 ? { got, theirs: { id, poured: m / 100 } } : null;
}
export const replyText = (remain: number, food = "라면") => `짠. 나도 ${food} 국물 ${halText(remain)} 두고 왔어.`;

/** 보내는 글의 때. 한 시간 안이면 "방금", 지난밤(저녁 5시부터 새벽 5시 전)이면 "어젯밤", 그 밖에는 적지 않는다 */
export function whenWord(at: number, now: number): "방금 " | "어젯밤 " | "" {
  if (now - at < 3_600_000) return "방금 ";
  const n = new Date(now), from = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1, 17).getTime(), to = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 5).getTime();
  return at >= from && at < to ? "어젯밤 " : "";
}

export const sendText = (who: Who, remain: number, salt: number, when = "", food = "라면") => `나 ${when}${food} 국물 ${halText(remain)} 두고 왔어. 소금으로 약 ${salt}g이래. ${WHO[who]}도 ${food} 먹으면 여기 두고 가.`;

// ---------- 두고 온 그릇의 기록. 이 브라우저에만 남는다 ----------
/** kept 는 절반 넘게 따른 날 그릇에 남아 있던 AI. 다음에 열 때 지금과 견준다 */
export interface Saved { at: number; id: string; remain: number; salt: number; seen?: boolean; kept?: Kept }

/** 저장된 글이 깨졌거나 모양이 다르면 버린다 */
export function parseBowls(text: string | null): Saved[] {
  try {
    const v: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(v) ? v.filter((b): b is Saved => !!b && Number.isFinite(b.at) && typeof b.id === "string" && Number.isFinite(b.remain) && b.remain >= 0 && b.remain <= 1 && Number.isFinite(b.salt) && b.salt >= 0 && b.salt <= 10).map(({ kept, ...b }) => (isKept(kept) ? { ...b, kept } : b)) : [];
  } catch {
    return [];
  }
}

/** 아침이 되었는데 아직 안 본 마지막 그릇 */
export function dueBowl(bowls: Saved[], now: number): Saved | null {
  const last = bowls.at(-1);
  return last && !last.seen && now >= morningAfter(last.at) ? last : null;
}

/** 이번 달 그릇. 하루에 여러 번이면 마지막 하나만 센다(라면을 더 먹게 만들지 않는다) */
export function month(bowls: Saved[], now: Date) {
  const days = new Map<string, Saved>();
  for (const b of bowls) {
    const d = new Date(b.at);
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) days.set(ymd(d), b);
  }
  return { days: days.size, salt: Math.round([...days.values()].reduce((s, b) => s + b.salt, 0) * 10) / 10 };
}
