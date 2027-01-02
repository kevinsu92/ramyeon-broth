"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Clink, Meet, SaltBowl } from "./Bowls";
import Source from "./Source";
import Bars from "./Bars";
import { bowlCard } from "@/lib/card";
import { genrankQuestionUrl } from "@/lib/genrank";
import { knocker, type Side } from "@/lib/knock";
import { qr } from "@/lib/qr";
import { saltSound, type SaltSound } from "@/lib/saltsound";
import { QUESTIONS } from "@/lib/picks";
import { BASE_PATH } from "@/lib/path";
import { buzz, muted, pourSound, setMuted, type PourSound } from "@/lib/pour";
import { listenBlow } from "@/lib/blow";
import { BITE_MS, MOUTH, drawBite, type Bite } from "@/lib/eat";
import { eatSound, type EatSound } from "@/lib/eatsound";
import { DRIFT_MS, PUFF_MS, SALT_MG_PER_GRAIN, draw, grainCount, rimOf } from "@/lib/draw";
import { countWord, shortName } from "@/lib/words";
import { beforeLine, changed, resultLine, type Kept } from "@/lib/weekly";
import { WHO, capacity, dueBowl, eatMg, halOf, isIos, isMine, leftMg, month, morningAfter, parseBowls, readReply, readSent, replyText, saltG, sendText, steady, stopLine, UPRIGHT, tiltOf, whenWord, writeReply, writeSent, ymd, type Pour, type Saved, type Sent, type Who, BROTH_ML, SPOON_ML, sipMg, biteMg, NOODLE_BITES, RICE_BITES } from "@/lib/broth";

/** got 은 정적 판에서 API 로 받은 날. 출처 줄에만 붙인다 */
export interface Proof { plain?: boolean; listWeek?: string; line: string; url: string; week: string; got: string; leave: { diet: number; spicy: number }; same: { hit: number; total: number; span: string; kcal: number; lowKcal: number; mg: number } | null }

export interface Bowlful {
  slug: string;
  ask: string;
  auto: boolean;
  spicy: boolean;
  overlap: boolean;
  pieces: { ai: string; leave: boolean; worry: boolean }[];
  other: { id: string; name: string; ask: string; count: number } | null;
}

export interface Choice { dish?: { broth: number; rice: boolean }; id: string; name: string; sodiumMg: number; share: number; guess: boolean; soup: boolean; ask: string | null; mg: string | null; swap: { less: number; first: string; after: string } | null; calls: number; url: string | null }

type Phase = "first" | "tilt" | "stop" | "meet" | "morning" | "received" | "table";
const ASKS = ["매운 라면", "저칼로리 라면"];
const BOWLS = "broth-bowls", SENT = "broth-sent";
const MOST = 0.95;
const n = (v: number) => v.toLocaleString("ko-KR");
// 내가 보낸 주소. 답장 뒤가 잘려 돌아오면 내 그릇을 남의 것으로 보이지 않게 한다
const MINE = "broth-mine";
const sentByMe = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(MINE) ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };

const keepMine = (hash: string) => { try { localStorage.setItem(MINE, JSON.stringify([...sentByMe(), hash].slice(-20))); } catch {} };
const load = (): Saved[] => { try { return parseBowls(localStorage.getItem(BOWLS)); } catch { return []; } };
const store = (bowls: Saved[]) => { try { localStorage.setItem(BOWLS, JSON.stringify(bowls.slice(-60))); return true; } catch { return false; } };

type Motion = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };

/** 이 라면을 부른 AI 수. 파 고리 하나가 AI 한 곳이고, 누르면 GenRank.com 질문 원문이 열린다 */
function Rings({ line, url }: { line: string; url: string }) {
  const m = line.match(/AI (\d+)곳 중 (\d+)곳/);
  if (!m) return <a href={url} rel="noreferrer">{line}</a>;
  return (
    <a className="rings" href={url} rel="noreferrer">
      <span aria-hidden="true">
        {Array.from({ length: Number(m[1]) }, (_, i) => <i key={i} className={i < Number(m[2]) ? "on" : undefined} style={{ animationDelay: `${0.5 + i * 0.09}s` }} />)}
        AI {m[1]}곳 중 {m[2]}곳 추천
      </span>
      <span className="sr">{line}</span>
    </a>
  );
}

/** 하루 기준에서 차지하는 만큼 */
const Daily = ({ mg, daily, fill }: { mg: number; daily: number; fill?: React.Ref<HTMLElement> }) => (
  <div className="daily">
    <i aria-hidden="true"><b ref={fill} style={{ width: `${Math.min(100, (mg / daily) * 100)}%` }} /></i>
    <span>하루 {n(daily)}mg</span>
  </div>
);

/** 덜 먹는 양: 반쯤 남은 그릇 그림과 수 */
const Less = ({ mg, guess, before, testid }: { mg: number; guess: boolean; before: string; testid?: string }) => (
  <span className="less">
    <svg viewBox="0 0 28 22" width="28" height="22" aria-hidden="true">
      <path d="M2 5h24c0 9-5 15-12 15S2 14 2 5Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M4.5 11h19c-1.5 5-5 7.5-9.500 7.500S6 16 4.500 11Z" fill="currentColor" />
    </svg>
    <span className="sr">{before} </span>
    <b>{guess ? "어림 " : ""}−<span data-testid={testid}>{n(mg)}</span>mg</b>
    <span className="sr"> 덜 먹어요. </span>
  </span>
);

/** 옆 사람이 카메라로 찍는 주소. 둘레 4칸은 비워 둔다 */
function Code({ url }: { url: string }) {
  const m = qr(url);
  if (!m) return null;
  const d = m.map((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")).join("");
  return <svg className="qr" viewBox={`0 0 ${m.length + 8} ${m.length + 8}`} role="img" aria-label="내 그릇 주소 QR" data-url={url} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${m.length + 8}v${m.length + 8}H0z`} /><path d={d} /></svg>;
}

/** 바뀐 자리의 숫자만 아래에서 굴러 올라온다. 읽는 글자는 그대로다 */
const Roll = ({ text }: { text: string }) => <>{[...text].map((ch, i) => <span className="digit" key={`${text.length - i}${ch}`}>{ch}</span>)}</>;

/** 라면이 아닌 국물 음식은 주소가 다르다 */
const hrefOf = (i: { id: string; dish?: unknown }) => `/${i.dish ? "dish" : "ramen"}/${i.id}`;

export default function Stage({ items, id, daily, proof, bowlful, weekly }: { items: Choice[]; id: string; daily: number; proof: Proof; bowlful: Bowlful | null; weekly: { now: Kept; before: Kept | null }[] }) {
  const item = items.find((i) => i.id === id)!;
  const full = item.soup ? 1 : 0;
  const brothMl = item.dish?.broth ?? BROTH_ML;
  /** 글에 부르는 말. 라면은 "라면", 다른 음식은 그 이름 */
  const foodOf = (x: string) => { const i = items.find((v) => v.id === x); return i?.dish ? i.name : "라면"; };
  // 국물에 녹은 나트륨을 소금으로 치면. 불었을 때 바닥에 보인다
  const brothSalt = saltG(leftMg(item.sodiumMg, item.share, 0));
  const [phase, setPhase] = useState<Phase>("first");
  const [remain, setRemain] = useState(1);
  const [note, setNote] = useState<string | null>(null);
  const [bowl, setBowl] = useState<Saved | null>(null);
  const [preview, setPreview] = useState(false);
  const [friend, setFriend] = useState<Sent | null>(null);
  // 답장으로 돌아온 상대의 그릇. 이때 bowl 은 내가 보냈던 그릇이다
  const [back, setBack] = useState<(Pour & { who: Who }) | null>(null);
  // 짠을 누른 횟수와, 부딪쳤는가
  const [clinks, setClinks] = useState(0);
  const [met, setMet] = useState(false);
  const [sending, setSending] = useState(false);
  const [tossed, setTossed] = useState(false);
  const [sipped, setSipped] = useState({ ml: 0, n: 0, gulp: false });
  // 건져 먹은 젓가락(국밥은 밥술) 수
  const [bites, setBites] = useState(0);
  const eatenRef = useRef(0);
  const rice = !!item.dish?.rice, allBites = rice ? RICE_BITES : NOODLE_BITES;
  const ate = !!item.soup && (bites > 0 || sipped.n > 0);
  const eatenMg = ate ? biteMg(item.sodiumMg, item.share, bites, allBites) + sipMg(item.sodiumMg, item.share, sipped.ml, brothMl) : 0;
  // 떠먹는 장면을 그리는 겹과 소리
  const eatCanvas = useRef<HTMLCanvasElement>(null);
  const eating = useRef({ frame: 0, buzz: 0 });
  const eatAudio = useRef<EatSound | null>(null);
  const play = useCallback((kind: Bite) => {
    const el = eatCanvas.current, c = el?.getContext("2d");
    if (!el || !c) return;
    eatAudio.current ??= eatSound();
    if (!muted()) eatAudio.current?.bite(kind, (BITE_MS[kind] * MOUTH[kind]) / 1000);
    clearTimeout(eating.current.buzz);
    eating.current.buzz = window.setTimeout(() => buzz(kind === "noodle" ? 60 : 30), BITE_MS[kind] * MOUTH[kind]);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(eating.current.frame);
    const w = el.clientWidth, h = el.clientHeight, r = window.devicePixelRatio || 1;
    el.width = Math.round(w * r); el.height = Math.round(h * r);
    c.setTransform(r, 0, 0, r, 0, 0);
    let from = 0;
    const step = (now: number) => {
      from ||= now;
      const t = (now - from) / BITE_MS[kind];
      // 국물 면은 먹는 동안에도 내려가므로 매번 다시 잰다
      const level = water.current.remain * (1 - 0.45 * drunk.current);
      drawBite(c, kind, t, w, h, h - level * (h - rimOf(h)));
      if (t < 1 && phaseRef.current === "first") eating.current.frame = requestAnimationFrame(step);
      else c.clearRect(0, 0, w, h);
    };
    eating.current.frame = requestAnimationFrame(step);
  }, []);
  useEffect(() => {
    const e = eating.current;
    return () => { cancelAnimationFrame(e.frame); clearTimeout(e.buzz); eatAudio.current?.close(); eatAudio.current = null; };
  }, []);
  const holding = useRef<{ wait?: number; gulp?: number }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [monthly, setMonthly] = useState<string | null>(null);
  // 눌러서 따를 때 화면 낭독기에 알리는 한 줄. 센서는 값이 계속 바뀌어 읽지 않는다
  const [said, setSaid] = useState("");
  // 폰 맞대기. table 은 내 QR 주소(보내는 쪽), armed 는 받은 쪽에서 센서와 소리를 켰는가
  const [table, setTable] = useState("");
  const [armed, setArmed] = useState(false);
  const [hit, setHit] = useState<{ n: number; side: Side }>({ n: 0, side: 1 });
  const [deaf, setDeaf] = useState(false);
  const clinkSound = useRef<SaltSound | null>(null);
  const section = useRef<HTMLElement>(null);
  const touched = useRef(false);

  // 지난번에 두고 간 그릇의 남은 국물. 저장한 마지막 그릇에서 읽고, 기록이 없으면 첫 화면 그대로다
  const [last, setLast] = useState<number | null>(null);
  const lastRef = useRef<number | null>(null);
  // 지난번에 절반 넘게 두고 간 그릇. 그 뒤에 새 주가 나왔으면 남는 AI 가 바뀌었는지 견준다
  const [past, setPast] = useState<Saved | null>(null);
  // 오늘 두고 간 그릇. 새로고침해도 결과 화면으로 돌아갈 수 있다
  const [today, setToday] = useState<Saved | null>(null);
  // 터치가 없는 컴퓨터. 기울이거나 흔들라고 하지 않는다
  const [desk, setDesk] = useState(false);
  // 내가 보낸 주소(그릇)나 답장 주소를 내가 열었다
  const [own, setOwn] = useState<false | "bowl" | "reply">(false);
  // 캔버스가 그려지기 전에는 CSS 가 국물 자리를 칠한다
  const [drawn, setDrawn] = useState(false);
  const far = useRef(0);
  const remember = useCallback(() => {
    const all = load(), b = all.at(-1);
    setToday(b && ymd(new Date(b.at)) === ymd(new Date()) && items.some((i) => i.id === b.id && i.soup) ? b : null);
    setPast(all.findLast((x) => x.kept) ?? null);
    lastRef.current = b && halOf(b.remain) >= 1 ? b.remain : null;
    setLast(lastRef.current);
  }, [items]);

  const canvas = useRef<HTMLCanvasElement>(null);
  const water = useRef({ theta: 0, remain: 1, spillUntil: 0, sensor: false, events: 0, upright: 0, buzzed: false, g: UPRIGHT, right: true, gone: new Map<number, number>(), away: new Map<number, number>(), driftUntil: 0, wave: 2, at: 0, step: 10, show: null as number | null, ph: 0, puffed: new Set<number>(), blew: false, wind: 0, dip: 0, gustUntil: 0, blown: 0 });
  // 첫 화면 시연이 바꾸는 글. 매 프레임 다시 그리지 않고 글자 마디만 고친다
  const bigNum = useRef<HTMLSpanElement>(null), bigWhat = useRef<HTMLSpanElement>(null), bar = useRef<HTMLElement>(null);
  const sound = useRef<PourSound | null>(null);
  const [quiet, setQuiet] = useState(false);
  /** 누른 그 자리에서만 부른다. 누르기 전에는 소리가 나지 않는다 */
  const listen = useCallback(() => { sound.current ??= pourSound(); }, []);
  useEffect(() => { setQuiet(muted()); return () => { sound.current?.close(); sound.current = null; }; }, []);
  /** 10% 를 넘어설 때마다 짧은 진동 */
  const crossed = useCallback((remain: number) => {
    const s = water.current, step = Math.ceil(remain * 10 - 1e-6);
    if (step >= s.step) return;
    s.step = step;
    buzz(12);
  }, []);
  // 후 불기. off 는 누르기 전, on 은 마이크가 듣는 중, button 은 마이크 없이 단추로
  const [blowing, setBlowing] = useState<"off" | "asking" | "on" | "button">("off");
  const [puffed, setPuffed] = useState(false);
  const mic = useRef<{ stop: () => void } | null>(null);
  const phaseRef = useRef<Phase>("first");
  phaseRef.current = phase;
  const frame = useRef(0);
  const drag = useRef<number | null>(null);
  /** 떠먹거나 들이켠 국물(0~1). 첫 화면의 국물 면이 그만큼 내려간다 */
  const drunk = useRef(0);
  // 한 입이라도 먹으면 큰 수는 먹은 양을 보여 주고, 첫 화면 시연이 덮어쓰지 않는다
  const ateRef = useRef(false);

  const paint = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(function step() {
      const el = canvas.current, c = el?.getContext("2d");
      if (!el || !c) return;
      const w = el.clientWidth, h = el.clientHeight, r = window.devicePixelRatio || 1;
      if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
      c.setTransform(r, 0, 0, r, 0, 0);
      const s = water.current, spilling = performance.now() < s.spillUntil;
      const now = performance.now();
      const list = (bowlful?.pieces ?? []).map((p, i) => ({ label: shortName(p.ai), since: s.gone.get(i), away: s.away.get(i), puff: s.puffed.has(i) }));
      const stopped = phaseRef.current === "stop";
      // 다 두고 간 뒤의 화면은 그릇 안을 들여다본다. 타일과 입구 선이 글을 가로지르지 않는다
      const inside = stopped && !!bowlful && s.remain <= 0.5 + 1e-9;
      const foot = el.parentElement?.querySelector<HTMLElement>(".foot, .num");
      // 다 두고 간 화면은 단추 바로 위까지가 그릇이다. 이름은 글에 크게 있으니 이름표는 붙이지 않는다
      const floor = foot ? (inside || h < 700 ? foot.offsetTop : Math.min(h - 200, foot.offsetTop)) : h - 230;
      // 타일 선은 위의 글이 끝난 아래부터 긋는다
      const clear = Math.max(0, ...[...(el.parentElement?.querySelectorAll<HTMLElement>(".proof, .why, .live, .waiting") ?? [])].map((e) => e.offsetTop + e.offsetHeight));
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      // 출렁임은 1초 남짓이면 가라앉는다
      s.wave = still ? 2 : 2 + (s.wave - 2) * Math.exp(-Math.min(64, now - (s.at || now)) / 320);
      // 조용할 때는 천천히, 따를 때는 빠르게 일렁인다
      s.ph += Math.min(64, now - (s.at || now)) / (s.wave > 3 ? 170 : 520);
      // 입김이 닿는 동안 국물이 패고, 멈추면 천천히 다시 덮는다
      const dt = Math.min(64, now - (s.at || now)), gusting = now < s.gustUntil && phaseRef.current === "first";
      if (!gusting) s.wind *= Math.exp(-dt / 220);
      const aim = gusting ? 1 : 0;
      s.dip = phaseRef.current !== "first" ? 0 : still ? aim : s.dip + (aim - s.dip) * (1 - Math.exp(-dt / (aim ? 140 : 380)));
      if (!aim && s.dip < 0.01) s.dip = 0;
      if (gusting) s.wave = still ? 2 : Math.max(s.wave, 3 + s.wind * 6);
      s.at = now;
      // 시연 중에는 국물이 아래 글 뒤까지 내려가지 않는다
      const least = s.show != null && foot ? Math.min(1, (h - floor + (h < 700 ? 16 : 40)) / (h - rimOf(h))) : 0;
      const level = s.show != null ? Math.max(s.show, least) : s.remain * (phaseRef.current === "first" ? 1 - 0.45 * drunk.current : 1);
      draw(c, w, h, s.theta, level * full, spilling, now, list, !inside && !((s.show != null || ateRef.current) && h < 700), s.right, inside, floor, clear, full ? lastRef.current : null, { wave: s.wave, phase: still ? 0 : s.ph, steam: !!full && phaseRef.current === "first", goal: !!full && phaseRef.current === "tilt", wind: still ? 0 : s.wind, dip: s.dip, rice: item.dish?.rice, eaten: eatenRef.current, salt: s.blew ? { g: brothSalt, label: `국물에 녹은 소금 ${item.guess ? "어림 " : "약 "}${brothSalt}g` } : undefined });
      setDrawn(true);
      const alive = !still && !!full && (phaseRef.current === "first" || phaseRef.current === "tilt");
      if (spilling || now < s.driftUntil || s.wave > 2.3 || (!still && (s.dip > 0 || s.wind > 0.02))) frame.current = requestAnimationFrame(step);
      // 잔잔할 때는 두 프레임에 한 번만 그려 배터리를 아낀다
      else if (alive) frame.current = requestAnimationFrame(() => { frame.current = requestAnimationFrame(step); });
    });
  }, [full, bowlful, item, brothSalt]);

  /** 바람이 ms 동안 불었다. 쌓인 만큼, 국물을 남기란 말이 없던 AI 의 조각부터 하나씩 날아간다 */
  const gust = useCallback((strength: number, ms: number) => {
    const s = water.current;
    if (strength <= 0 || phaseRef.current !== "first") return;
    const now = performance.now(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.blew = true;
    s.wind = Math.max(s.wind * 0.7, strength);
    s.gustUntil = now + (still ? 4000 : 1600);
    s.blown += strength * ms;
    const silent = (bowlful?.pieces ?? []).flatMap((p, i) => (p.leave ? [] : [i]));
    // 바깥쪽 조각부터
    const mid = ((bowlful?.pieces.length ?? 1) - 1) / 2;
    silent.sort((x, y) => Math.abs(y - mid) - Math.abs(x - mid));
    const out = still ? silent.length : Math.min(silent.length, Math.floor(s.blown / 110));
    for (const i of silent.slice(0, out)) {
      if (s.gone.has(i)) continue;
      s.puffed.add(i);
      s.away.delete(i);
      s.gone.set(i, still ? now - PUFF_MS : now);
      s.driftUntil = now + PUFF_MS + 50;
    }
    if (out >= silent.length) setPuffed(true);
    paint();
    // 움직임을 줄인 화면은 그림이 멈춰 있어, 바람이 끝난 뒤 한 번 더 그린다
    if (still) setTimeout(paint, 4050);
  }, [bowlful, paint]);

  const hush = useCallback(() => { mic.current?.stop(); mic.current = null; }, []);
  /** 단추로 부는 바람 */
  const breeze = useCallback(() => {
    let left = 900;
    const step = () => { gust(0.8, 60); if ((left -= 60) > 0) setTimeout(step, 60); };
    step();
  }, [gust]);

  async function blow() {
    water.current.blew = true;
    setNote(null);
    // 이미 듣는 중이거나 마이크를 못 쓰면 누르는 것이 곧 입김이다
    if (blowing === "on" || blowing === "button") return breeze();
    if (blowing === "asking") return;
    setBlowing("asking");
    const ticket = { stop: () => {} };
    mic.current = ticket;
    let quietFor = 0, heard = false, total = 0;
    const stop = await listenBlow((strength, ms) => {
      total += ms;
      if (strength > 0) { heard = true; quietFor = 0; gust(strength, ms); } else quietFor += ms;
      // 다 불고 조용해졌거나 20초가 지나면 마이크를 끈다
      if (mic.current && ((heard && quietFor > 5000) || total > 20000)) { hush(); setBlowing("off"); }
    });
    // 기다리는 사이에 화면이 바뀌었으면 바로 끈다
    if (mic.current !== ticket) return stop?.();
    if (!stop) { mic.current = null; setBlowing("button"); return breeze(); }
    ticket.stop = stop;
    setBlowing("on");
    paint();
  }

  // 첫 화면을 벗어나거나, 다른 앱으로 가거나, 화면이 사라지면 마이크를 끈다
  useEffect(() => {
    const off = () => { hush(); setBlowing((b) => (b === "button" ? b : "off")); };
    if (phase !== "first") off();
    const hidden = () => { if (document.hidden) off(); };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, [phase, hush]);
  useEffect(() => hush, [hush]);

  // 국물을 남기란 말이 없던 답의 조각부터 흐르는 쪽에서 나간다. 절반을 따르면 모두 나간다
  const drift = useCallback(() => {
    const s = water.current;
    s.away.clear();
    if (!bowlful) return;
    const silent = bowlful.pieces.flatMap((p, i) => (p.leave ? [] : [i]));
    if (s.right) silent.reverse();
    const out = Math.floor(Math.min(1, (1 - s.remain) / 0.5) * silent.length + 1e-9);
    const now = performance.now();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const i of silent.slice(0, out)) {
      if (s.gone.has(i)) continue;
      s.gone.set(i, still ? now - DRIFT_MS : now);
      sound.current?.drop();
      s.driftUntil = now + DRIFT_MS + 50;
    }
  }, [bowlful]);

  const finish = useCallback(() => {
    const s = water.current;
    // 5% 미만은 "0할"이 되므로 그릇으로 치지 않는다
    if (phaseRef.current !== "tilt" || s.remain > MOST) return;
    s.theta = 0;
    s.spillUntil = 0;
    s.sensor = false;
    s.wave = 12;
    buzz(35);
    const made: Saved = { at: Date.now(), id, remain: s.remain, salt: saltG(leftMg(item.sodiumMg, item.share, s.remain)) };
    const kept = weekly.find((w) => w.now.ask === bowlful?.ask)?.now;
    if (kept && s.remain <= 0.5 + 1e-9) made.kept = kept;
    setBowl(made);
    // 기울이라는 안내가 결과 화면에 남지 않게 한다
    setNote(null);
    if (!store([...load(), made])) setNote("이 창을 닫으면 그릇도 치워져요.");
    phaseRef.current = "stop";
    setPhase("stop");
    paint();
  }, [id, item, bowlful, weekly, paint]);

  const tilt = useCallback((deg: number) => {
    const s = water.current, p = phaseRef.current;
    if (p !== "first" && p !== "tilt") return;
    s.theta = deg;
    if (Math.abs(deg) > 6) s.right = deg > 0;
    const el = canvas.current;
    if (el && Math.abs(deg) > 6) {
      const w = el.clientWidth, h = el.clientHeight;
      const holds = Math.min(1, capacity(deg, w, h - rimOf(h)) / full);
      if (holds < s.remain) {
        s.remain = holds;
        s.spillUntil = performance.now() + 250;
        setRemain(holds);
        s.wave = Math.min(12, s.wave + 3);
        sound.current?.pour(250);
        crossed(holds);
        drift();
        if (p === "first") { phaseRef.current = "tilt"; setPhase("tilt"); setNote(null); window.scrollTo(0, 0); }
        if (!s.buzzed && leftMg(item.sodiumMg, item.share, holds) >= daily / 2) { s.buzzed = true; navigator.vibrate?.(60); }
      }
    }
    paint();
  }, [daily, drift, full, item, paint, crossed]);

  const restore = useCallback((b: Saved) => {
    water.current = { ...water.current, theta: 0, remain: b.remain, spillUntil: 0, sensor: false, events: 1 };
    setRemain(b.remain);
    setBowl(b);
    phaseRef.current = "stop";
    setPhase("stop");
    paint();
  }, [paint]);

  // 받은 주소, 아침 그릇, 화면 크기
  useEffect(() => {
    const open = () => {
      const known = (x: string) => items.some((i) => i.id === x && i.soup);
      const reply = readReply(location.hash, known);
      // 내가 보낸 답장을 내가 열면 두 사람이 바뀌어 보인다. 받은 화면으로 보이지 않는다
      if (reply && reply.got.n && sentByMe().includes(writeReply(reply.got, reply.theirs))) {
        history.replaceState(null, "", location.pathname);
        setOwn("reply");
        return false;
      }
      if (reply) {
        const { got, theirs } = reply, sent = items.find((i) => i.id === got.id)!, remain = 1 - got.poured;
        setBack({ ...theirs, who: got.who });
        // 답장으로 되살린 그릇은 두고 간 때를 모른다
        setBowl({ at: 0, id: got.id, remain, salt: saltG(leftMg(sent.sodiumMg, sent.share, remain)) });
        setFriend(null);
        setSending(false);
        setMessage(null);
        setClinks(0);
        setMet(false);
        setPhase("meet");
        return true;
      }
      const got = readSent(location.hash, known);
      if (got && isMine(got, sentByMe())) {
        history.replaceState(null, "", location.pathname);
        setOwn("bowl");
        return false;
      }
      if (got) {
        try { sessionStorage.setItem(SENT, location.hash); } catch {}
        setFriend(got);
        setArmed(false);
        setHit({ n: 0, side: 1 });
        setPhase("received");
        return true;
      }
      return false;
    };
    remember();
    if (navigator.maxTouchPoints === 0) setDesk(true);
    if (!open()) {
      try { setFriend(readSent(sessionStorage.getItem(SENT) ?? "", (x) => items.some((i) => i.id === x && i.soup))); } catch {}
      const bowls = load(), due = dueBowl(bowls, Date.now()), newest = bowls.at(-1);
      if (location.hash === "#bowl" && newest?.id === id) {
        history.replaceState(null, "", location.pathname);
        restore(newest);
      } else if (due && items.some((i) => i.id === due.id)) {
        setBowl(due);
        setPhase("morning");
        store(bowls.map((b) => (b.at === due.at ? { ...b, seen: true } : b)));
      }
    }
    paint();
    window.addEventListener("resize", paint);
    window.addEventListener("hashchange", open);
    return () => { cancelAnimationFrame(frame.current); window.removeEventListener("resize", paint); window.removeEventListener("hashchange", open); };
  }, [items, id, paint, remember, restore]);

  // 단추 묶음의 높이가 바뀌면 파 조각 자리도 다시 잡는다
  useEffect(() => { paint(); }, [phase, sending, message, note, last, paint]);

  // 화면이 바뀌어 누른 단추가 사라지면 초점을 새 화면으로 옮긴다. 열자마자 뜨는 화면에서는 옮기지 않는다
  useEffect(() => {
    if (!touched.current || (document.activeElement && document.activeElement !== document.body)) return;
    const next = sending ? ".who button" : phase === "tilt" ? ".foot button.text" : phase === "first" ? ".acts button:last-child" : "h1";
    const el = section.current?.querySelector<HTMLElement>(next);
    if (el?.tagName === "H1") el.tabIndex = -1;
    el?.focus({ preventScroll: true });
  }, [phase, sending]);

  // 설명 대신 보여 준다. 그릇이 스스로 기울어 절반까지 흘러 나가고 나트륨 수가 함께 줄었다가 다시 찬다.
  // 말이 없던 AI 의 조각은 떠내려갔다가 돌아온다. 손을 대면 바로 멈추고 처음 값에서 시작한다
  useEffect(() => {
    let live = true;
    if (bowlful) document.fonts.load("700 13px 'Pretendard Variable'", bowlful.pieces.map((p) => shortName(p.ai)).join("")).then(() => live && paint(), () => {});
    if (!item.soup || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => { live = false; };
    const silent = (bowlful?.pieces ?? []).flatMap((p, i) => (p.leave ? [] : [i])).reverse();
    const write = (el: HTMLSpanElement | null, text: string) => { if (el?.firstChild && el.firstChild.nodeValue !== text) el.firstChild.nodeValue = text; };
    const words = [bigNum, bigWhat].map((r) => r.current?.firstChild?.nodeValue ?? "");
    const gauge = (mg: number) => { if (bar.current) bar.current.style.width = `${Math.min(100, (mg / daily) * 100)}%`; };
    const rest = () => { if (!ateRef.current) { [bigNum, bigWhat].forEach((r, i) => write(r.current, words[i])); gauge(item.sodiumMg); } water.current.show = null; silent.forEach((p) => water.current.away.delete(p)); };
    const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
    let raf = 0, start = 0;
    const wait = setTimeout(() => {
      raf = requestAnimationFrame(function run(t) {
        start ||= t;
        const s = water.current;
        if (phaseRef.current !== "first" || s.events > 0 || s.blew || touched.current || drag.current != null) {
          rest();
          if (phaseRef.current === "first" && drag.current == null) s.theta = 0;
          return paint();
        }
        const ms = (t - start) % 6000;
        const k = ms < 900 ? ease(ms / 900) : ms < 2200 ? 1 : 1 - ease((ms - 2200) / 800);
        // 되돌아올 때는 살짝 넘쳤다가 가라앉는다
        if (ms >= 2200 && ms < 2300) s.wave = 9;
        s.theta = ms < 900 ? Math.sin((Math.PI * ms) / 900) * (innerHeight < 700 ? 8 : 16) : 0;
        if (ms < 900) s.spillUntil = performance.now() + 60;
        s.show = k > 0 ? 1 - k / 2 : null;
        silent.forEach((p, order) => s.away.set(p, ease(k * 2 - order * 0.15)));
        if (k > 0.02) {
          write(bigNum.current, n(eatMg(item.sodiumMg, item.share, 1 - k / 2)));
          write(bigWhat.current, k === 1 ? "국물 절반을 두고 가면" : "따라 보는 중");
          gauge(eatMg(item.sodiumMg, item.share, 1 - k / 2));
          paint();
        } else { rest(); if (ms < 3100) paint(); }
        // 두 번 보여 주고 쉰다
        if (t - start < 12000) raf = requestAnimationFrame(run);
        else { rest(); paint(); }
      });
    }, 500);
    return () => { live = false; clearTimeout(wait); cancelAnimationFrame(raf); rest(); };
  }, [item, bowlful, daily, paint]);

  // 센서
  useEffect(() => {
    // 안드로이드 Chrome 에도 requestPermission 이 있어 그것으로는 아이폰을 가릴 수 없다
    const ios = isIos(navigator.userAgent, navigator.maxTouchPoints);
    const on = (e: DeviceMotionEvent) => {
      const s = water.current, g = e.accelerationIncludingGravity;
      if (!s.sensor || g?.x == null || g.y == null || g.z == null) return;
      s.events++;
      // 폰을 세워 든 손의 흔들림이 국물을 쏟지 않게 고른다
      s.g = steady(s.g, { x: g.x, y: g.y, z: g.z });
      const deg = tiltOf(s.g, ios);
      tilt(deg);
      if (Math.abs(deg) < 8 && s.remain <= MOST) {
        s.upright ||= performance.now();
        if (performance.now() - s.upright > 1000) finish();
      } else s.upright = 0;
    };
    window.addEventListener("devicemotion", on);
    return () => window.removeEventListener("devicemotion", on);
  }, [tilt, finish]);

  const strike = useCallback((side: Side) => setHit((h) => ({ n: h.n + 1, side })), []);
  // 맞대기 화면에서만 충격을 듣는다
  const listening = phase === "table" || (phase === "received" && armed);
  useEffect(() => {
    if (!listening) return;
    const feel = knocker(isIos(navigator.userAgent, navigator.maxTouchPoints)), from = performance.now();
    const on = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (g?.x == null || g.y == null || g.z == null) return;
      const side = feel({ x: g.x, y: g.y, z: g.z }, e.timeStamp);
      // 단추를 누른 손의 흔들림은 넘긴다
      if (side && performance.now() - from > 400) strike(side);
    };
    window.addEventListener("devicemotion", on);
    return () => window.removeEventListener("devicemotion", on);
  }, [listening, strike]);
  useEffect(() => () => { clinkSound.current?.close(); clinkSound.current = null; }, []);

  /** 누른 그 자리에서 소리를 열고 센서 허락을 받는다 */
  function arm() {
    clinkSound.current ??= saltSound();
    setHit({ n: 0, side: 1 });
    const M = window.DeviceMotionEvent as Motion | undefined;
    setDeaf(!M);
    M?.requestPermission?.().then((ok) => setDeaf(ok !== "granted"), () => setDeaf(true));
  }

  function openTable() {
    if (!bowl) return;
    const hash = writeSent({ id: bowl.id, poured: Math.max(0.01, 1 - bowl.remain), who: "home", n: Math.random().toString(36).slice(2, 6) });
    keepMine(hash);
    arm();
    setMessage(null);
    setSending(false);
    setTable(`${location.origin}${BASE_PATH}/#${hash}`);
    phaseRef.current = "table";
    setPhase("table");
    window.scrollTo(0, 0);
  }

  async function hold() {
    listen();
    // 터치가 없는 컴퓨터에는 기울기가 없다. 기다리게 하지 않고 바로 한 번 따라 보인다
    if (navigator.maxTouchPoints === 0) {
      setDesk(true);
      setNote(null);
      return sip();
    }
    const M = window.DeviceMotionEvent as Motion | undefined;
    const fail = () => setNote("기울기를 읽지 못했어요. 대신 손가락으로 화면을 옆으로 밀어 보세요.");
    if (!M) return fail();
    try {
      if (M.requestPermission && (await M.requestPermission()) !== "granted") return fail();
    } catch {
      return fail();
    }
    water.current.sensor = true;
    water.current.g = UPRIGHT;
    setNote("폰을 옆으로 천천히 기울여 보세요. 바로 세우면 끝나요.");
    setTimeout(() => { if (water.current.events === 0) fail(); }, 1500);
  }

  const onDown = (e: React.PointerEvent) => {
    if (!item.soup || (phase !== "first" && phase !== "tilt") || (e.target as Element).closest("a,button,details")) return;
    listen();
    drag.current = e.clientX;
    far.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag.current == null) return;
    far.current = Math.max(far.current, Math.abs(e.clientX - drag.current));
    tilt(Math.max(-88, Math.min(88, (e.clientX - drag.current) * 0.4)));
  };
  const onUp = () => {
    if (drag.current == null) return;
    drag.current = null;
    water.current.theta = 0;
    water.current.events++;
    paint();
    // 30px 쯤 살짝 밀었다 뗀 것은 기록하지 않는다. 단추로 두고 갈 수 있다
    if (far.current >= 60) finish();
  };

  function sip() {
    const s = water.current;
    s.remain = Math.max(0, s.remain - 0.1);
    s.events++;
    listen();
    s.wave = 11;
    s.spillUntil = performance.now() + 420;
    sound.current?.pour(420);
    crossed(s.remain);
    setRemain(s.remain);
    setSaid(`지금 멈추면 나트륨 약 ${n(eatMg(item.sodiumMg, item.share, s.remain))}mg`);
    drift();
    phaseRef.current = "tilt";
    setPhase("tilt");
    paint();
  }

  /** 따르기 단추를 누르고 있으면 계속 따른다. 짧게 누르면 한 번만 */
  const holdPour = () => {
    let every = 0;
    const wait = window.setTimeout(() => { every = window.setInterval(sip, 260); }, 420);
    const stop = () => { clearTimeout(wait); clearInterval(every); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  /** 한 번 누르면 한 숟갈, 꾹 누르고 있으면 그릇째 들이켠다 */
  const take = (ml: number, gulp: boolean) => {
    setSipped((s) => ({ ml: Math.min(brothMl, s.ml + ml), n: s.n + 1, gulp }));
    ateRef.current = true;
    if (!gulp) return play("broth");
    if (!muted()) eatAudio.current?.bite("broth", 0);
    buzz(30);
  };
  const letGo = () => {
    clearTimeout(holding.current.wait);
    clearInterval(holding.current.gulp);
    holding.current = {};
  };
  const press = () => {
    letGo();
    touched.current = true;
    take(SPOON_ML, false);
    holding.current.wait = window.setTimeout(() => { holding.current.gulp = window.setInterval(() => take(SPOON_ML * 4, true), 320); }, 450);
  };
  useEffect(() => letGo, []);
  useEffect(() => {
    drunk.current = sipped.ml / brothMl;
    if (!sipped.n) return;
    water.current.wave = 7;
    paint();
  }, [sipped, paint, brothMl]);

  const bite = () => {
    touched.current = true;
    if (bites >= allBites) return;
    ateRef.current = true;
    play(rice ? "rice" : "noodle");
    setBites(bites + 1);
  };
  useEffect(() => {
    eatenRef.current = bites / allBites;
    if (!bites) return;
    water.current.wave = 7;
    paint();
  }, [bites, allBites, paint]);

  /** 남은 국물을 버렸다고 누르면 그릇의 국물이 마저 빠진다 */
  const toss = () => {
    const s = water.current, from = s.remain, t0 = performance.now();
    navigator.vibrate?.(30);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now: number) => {
      const k = still ? 1 : Math.min(1, (now - t0) / 900);
      if (water.current !== s || phaseRef.current !== "stop") return;
      s.remain = from * (1 - k);
      paint();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTossed(true);
  };

  function again() {
    remember();
    water.current = { theta: 0, remain: 1, spillUntil: 0, sensor: false, events: 1, upright: 0, buzzed: false, g: UPRIGHT, right: true, gone: new Map(), away: new Map(), driftUntil: 0, wave: 2, at: 0, step: 10, show: null, ph: 0, puffed: new Set(), blew: false, wind: 0, dip: 0, gustUntil: 0, blown: 0 };
    setRemain(1);
    setBowl(null);
    setPreview(false);
    setBack(null);
    setClinks(0);
    setMet(false);
    setSending(false);
    setTossed(false);
    letGo();
    setSipped({ ml: 0, n: 0, gulp: false });
    setBites(0);
    ateRef.current = false;
    eatenRef.current = 0;
    setMessage(null);
    setMonthly(null);
    setOwn(false);
    setNote(null);
    setSaid("");
    setArmed(false);
    setHit({ n: 0, side: 1 });
    hush();
    setBlowing("off");
    setPuffed(false);
    phaseRef.current = "first";
    setPhase("first");
    paint();
  }

  async function send(who: Who) {
    if (!bowl) return;
    const url = `${location.origin}${BASE_PATH}/#${writeSent({ id: bowl.id, poured: Math.max(0.01, 1 - bowl.remain), who, n: Math.random().toString(36).slice(2, 6) })}`;
    keepMine(url.slice(url.indexOf("#") + 1));
    await share(sendText(who, bowl.remain, bowl.salt, whenWord(bowl.at, Date.now()), foodOf(bowl.id)), url, bowl);
  }

  /** 받은 사람이 돌려보낸다. 누가 누구에게인지는 받은 주소에 이미 있어 다시 묻지 않는다 */
  const reply = () => {
    if (!bowl || !friend) return;
    const hash = writeReply(friend, { id: bowl.id, poured: Math.max(0.01, 1 - bowl.remain) });
    keepMine(hash);
    return share(replyText(bowl.remain, foodOf(bowl.id)), `${location.origin}${BASE_PATH}/#${hash}`, bowl);
  };

  async function share(text: string, url: string, b: Saved) {
    if (navigator.share) {
      // 그림을 함께 보낼 수 있는 폰은 그릇 그림을 붙인다. 그림을 붙이면 주소를 따로 안 싣는 앱이 있어 글에 넣는다
      const card = bowlCard(of(b.id).name, halOf(b.remain), b.salt);
      const data = card && navigator.canShare?.({ files: [card] }) ? { files: [card], text: `${text}\n${url}` } : { text, url };
      try { await navigator.share(data); setMessage("보냈어요."); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMessage("복사했어요. 메신저에 붙여 넣으세요.");
    } catch {
      setMessage(`${text} ${url}`);
    }
  }

  function showMonth() {
    setMessage(null);
    // 저장이 막혔거나 꽉 찬 브라우저에서 "그릇 0개"라고 하지 않는다
    try { localStorage.setItem("broth-probe", "0".repeat(200)); localStorage.removeItem("broth-probe"); } catch { return setMonthly("이 브라우저는 기록을 남기지 못해요."); }
    const m = month(load(), new Date());
    setMonthly(`이번 달에는 그릇이 ${m.days}개, 두고 온 소금이 약 ${m.salt}g이에요.`);
  }

  const of = (x: string) => items.find((i) => i.id === x)!;
  const shown = bowl ? of(bowl.id) : item;
  const eat = eatMg(item.sodiumMg, item.share, remain);
  const friendItem = friend && of(friend.id);
  const saltOf = (p: Pour) => { const r = of(p.id); return saltG(leftMg(r.sodiumMg, r.share, 1 - p.poured)); };
  const other = back ?? friend;
  const friendSalt = friend && friendItem ? saltG(leftMg(friendItem.sodiumMg, friendItem.share, 1 - friend.poured)) : 0;

  const stayed = bowlful?.pieces.filter((p) => p.leave) ?? [];
  const half = remain <= 0.5 + 1e-9;
  const mine = weekly.find((w) => w.now.ask === bowlful?.ask);
  const latest = past?.kept && weekly.find((w) => w.now.ask === past.kept!.ask)?.now;
  // 지난번에 본 주보다 새 주가 있고, 그때 라면이 아직 목록에 있을 때만
  const since = past?.kept && latest && latest.week > past.kept.week && items.some((i) => i.id === past.id) ? { id: past.id, line: latest.auto ? "새 주는 규칙으로만 골랐고 사람이 읽기 전이에요." : beforeLine(past.kept, latest, latest.ask === bowlful?.ask ? "지난번엔" : `지난번 ${of(past.id).name} 그릇엔`), moved: !latest.auto && changed(past.kept, latest), here: latest.ask === bowlful?.ask } : null;
  const news = item.soup && since && (since.here || since.moved) ? since : null;
  const weekLine = mine ? resultLine(mine.now, mine.before, past?.kept?.ask === mine.now.ask ? past.kept : null) : null;

  const pick = (
    <div className="pick">
      <span>{phase === "first" ? item.dish ? "방금 먹은 " : "방금 먹은 라면 " : ""}<b>{shown.name}</b></span>
      {phase === "first" && (
        <details onKeyDown={(e) => { if (e.key !== "Escape") return; e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); }}>
          <summary><span className="closed">바꾸기</span><span className="opened">닫기</span></summary>
          <nav aria-label="음식 바꾸기">
            <p className="from">AI 수는 {proof.listWeek ?? proof.week}{proof.got}. GenRank.com 원문: <a href={genrankQuestionUrl(QUESTIONS[0])} rel="noreferrer">{ASKS[0]}</a> <a href={genrankQuestionUrl(QUESTIONS[1])} rel="noreferrer">{ASKS[1]}</a></p>
            {[...items].sort((a, b) => Number(!a.dish) - Number(!b.dish)).map((i) => (
              <Link key={i.id} href={hrefOf(i)} aria-current={i.id === id ? "page" : undefined}>
                <span>{i.name}</span>
                <small>{n(i.sodiumMg)}mg{i.calls ? `, AI ${i.calls}곳` : ""}</small>
              </Link>
            ))}
          </nav>
        </details>
      )}
      {phase === "first" && (sipped.n > 0 || bites > 0 || puffed) && (
        <span className="tools">
        <button type="button" className="text" aria-pressed={!quiet} onClick={() => { const off = !quiet; setMuted(off); setQuiet(off); if (off) { eatAudio.current?.close(); eatAudio.current = null; } }}>{quiet ? "소리 끔" : "소리 켬"}</button>
        <button type="button" className="text" onClick={again}>다시</button>
        </span>
      )}
      {(phase === "tilt" || phase === "stop") && (
        <span className="tools">
          <button type="button" className="text" aria-pressed={!quiet} onClick={() => { const off = !quiet; setMuted(off); setQuiet(off); if (off) { sound.current?.close(); sound.current = null; } else listen(); }}>{quiet ? "소리 끔" : "소리 켬"}</button>
          <button type="button" className="text" onClick={again}>다시</button>
        </span>
      )}
    </div>
  );

  const sendBlock = (kind: "main" | "text", label: string) => sending ? (
    <div key="who" className="who" role="group" aria-label="누구에게 보낼까요" onKeyDown={(e) => { if (e.key === "Escape") setSending(false); }}>
      {(Object.keys(WHO) as Who[]).map((w) => <button type="button" key={w} onClick={() => send(w)}>{WHO[w]}</button>)}
      <button type="button" className="text" onClick={() => setSending(false)}>닫기</button>
      {phase === "stop" && !message && <button type="button" className="beside" onClick={openTable}>지금 옆에 있어요</button>}
    </div>
  ) : (
    <button type="button" className={kind} onClick={() => setSending(true)}>{label}</button>
  );

  return (
    <section className={`stage ${phase}${item.soup ? "" : " dry"}${drawn ? " drawn" : ""}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} ref={section} onClickCapture={() => { touched.current = true; }}>
      <canvas ref={canvas} aria-hidden="true" />
      {phase === "first" && <canvas ref={eatCanvas} className="eat" aria-hidden="true" />}
      <div className="layer">
        <p className="sr" role="status">{phase === "tilt" ? said : phase === "meet" && met ? "짠. 두 그릇이 부딪쳤어요." : ""}</p>
        {/* 결과 화면은 원문 링크를 출처 줄에 둔다. 320px 에서 파 조각 이름표 자리가 난다 */}
        {!proof.plain && (phase === "first" || phase === "tilt" || (phase === "stop" && bowlful && half)) ? <Source url={proof.url} week={proof.week + proof.got} /> : <Source />}
        {phase !== "received" && phase !== "table" && pick}

        {phase === "first" && (
          <>
            <h1><span className="sr">{item.name} </span>{puffed && bowlful ? (stayed.length ? <>후—<br />{countWord(stayed.length)} 곳{stayed.length === 1 ? "만" : "이"} 남았어요.</> : <>후—<br />다 날아갔어요.</>) : !item.soup ? <>두고 갈<br />국물이 없어요.</> : news?.moved ? <>그새 남는<br />AI가 바뀌었어요.</> : last == null ? <>국물,<br />두고 갈래요?</> : halOf(last) > 9 ? <>지난번엔 거의 다<br />두고 갔어요.</> : <>지난번엔<br />{halOf(last)}할 두고 갔어요.</>}</h1>
            <p className="proof proof-source" style={blowing !== "off" && !puffed ? { visibility: "hidden" } : undefined}>{puffed && bowlful ? <><span className="pieces">{stayed.length < bowlful.pieces.length ? "날아간 건 국물 남기란 말이 없던 AI예요." : "모두 남기라고 해서 아무도 안 날아갔어요."}<br /></span><a href={genrankQuestionUrl(bowlful.slug)} rel="noreferrer">{bowlful.ask} 질문, GenRank.com 원문</a></> : own ? <>{proof.line}<br />{own === "reply" ? "내가 보낸 답장 주소예요." : "내가 보낸 주소예요. 답장은 끝까지 받아 주세요."}</> : news && !news.here ? <>{news.line}<br /><Link href={hrefOf(of(news.id))}>{of(news.id).name} 그릇 열기</Link></> : <>{(bowlful || item.soup) && <span className="pieces">{news ? news.line : bowlful ? "폰을 기울여 국물을 덜고, 내일 아침 남긴 소금을 봐요." : item.dish ? "폰을 기울여 국물을 덜고, 내일 아침 남긴 소금을 봐요." : "조각 없이 국물만 담았어요."}{!news && bowlful?.auto && " 이번 주 답은 규칙으로만 골랐어요."}<br /></span>}<Rings line={proof.line} url={proof.url} />{proof.same && !news ? <a className="unsaid same" href={genrankQuestionUrl("food-instant-best-diet-meal")} rel="noreferrer"><span>AI가 꼽은 저칼로리 건면, 나트륨은 그대로</span><span><small>저칼로리 라면 답 {proof.same.total}개 중 {proof.same.hit}개 </small><small>{proof.same.span}</small></span></a> : item.soup && proof.leave.diet > proof.leave.spicy && <a className="unsaid" href={genrankQuestionUrl("food-instant-best-diet-meal")} rel="noreferrer">국물 덜라는 AI, 저칼로리 라면엔 {proof.leave.diet}곳, 매운 라면엔 {proof.leave.spicy}곳</a>}</>}</p>
            {item.soup && friend && friendItem && <p className="fine waiting">{WHO[friend.who]}에게 온 그릇이 기다려요. 국물을 두고 가면 짠 해요.</p>}
            <div className="num">
              <div className="numhead"><p><span ref={bigWhat}>{ate ? "지금까지 먹은 나트륨 어림" : item.soup ? "다 마시면 나트륨" : "한 개 나트륨"}</span></p><Daily mg={ate ? eatenMg : item.sodiumMg} daily={daily} fill={bar} /></div>
              <strong><span ref={bigNum}>{n(ate ? eatenMg : item.sodiumMg)}</span><small>mg</small></strong>
              <p className={item.soup ? "fine caption" : "fine"} role="status">{note ?? (bites > 0 && blowing === "off" ? <><b>{rice ? `밥 ${bites}술` : `면 ${bites}젓가락`}{sipped.ml > 0 && `, 국물 ${sipped.ml}mL`}</b><br />{bites < allBites ? `남김없이 다 드시면 ${n(item.sodiumMg)}mg이에요.` : "다 건졌어요. 국물은 두고 갈래요?"}</> : sipped.ml > 0 && blowing === "off" ? <><b>국물 {sipped.ml}mL 떠먹었어요</b><br />{sipped.gulp ? "손을 떼면 멈춰요." : `길게 누르면 들이켜요. 다 드시면 ${n(item.sodiumMg)}mg.`}</> : blowing === "asking" || blowing === "on" ? <>{blowing === "on" ? "화면에 대고 후— 불어 보세요." : "마이크를 허락해 주세요."}<br />소리는 세기만 재요. 녹음하거나 보내지 않아요.</> : blowing === "button" ? "마이크 없이 단추로 불어요." : item.soup ? <><Less mg={leftMg(item.sodiumMg, item.share, 0.5)} guess={item.guess} before="국물을 절반 남기면" /><span className="sr">{item.swap?.first}</span></> : item.swap?.first)}</p>
              {item.soup ? (
                <>
                  <div className="acts">
                    <button type="button" className="main spoon" onPointerDown={press} onPointerUp={letGo} onPointerLeave={letGo} onPointerCancel={letGo} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) take(SPOON_ML, false); }} aria-describedby="spoon-note"><i className="ladle" aria-hidden="true" />한 숟갈</button>
                    <button type="button" className="main" onClick={bite} aria-describedby="bite-note"><i className={rice ? "ladle" : "sticks"} aria-hidden="true" />{rice ? "밥 먹기" : "면 먹기"}</button>
                    <button type="button" className="main" onClick={blow} aria-describedby="mic-note"><span className="breath" aria-hidden="true"><i /><i /><i /></span>{blowing === "on" || blowing === "button" ? "눌러서 후" : "후 불기"}</button>
                    <button type="button" className="main" onClick={hold}><span className="rock" aria-hidden="true" />그릇 들기</button>
                  </div>
                  
                  <span className="sr" id="bite-note">{rice ? "누르면 밥 한 술을 떠먹어요." : "누르면 면 한 젓가락을 건져 먹어요."}</span>
                  
                  <span className="sr" id="spoon-note">누르면 국물 한 숟갈, 길게 누르면 들이켜요.</span>
                  <span className="sr" id="mic-note">마이크는 불기를 알아채는 데만 써요. 녹음하거나 보내지 않아요.</span>
                  <p className="sr" role="status">{puffed ? `국물 밑에 녹은 소금 ${item.guess ? "어림" : "약"} ${brothSalt}g. ${stayed.map((p) => shortName(p.ai)).join(", ")} 조각이 남았어요.` : ""}</p>
                  <div className="row">
                    <button type="button" className="text" onPointerDown={holdPour} onContextMenu={(e) => e.preventDefault()} onClick={sip}>눌러서 따르기</button>
                    {today && (today.id === id ? <button type="button" className="text" onClick={() => restore(today)}>오늘 그릇 보기</button> : <Link className="text" href={`${hrefOf(of(today.id))}#bowl`}>오늘 그릇 보기</Link>)}
                  </div>
                </>
              ) : (
                <p className="fine">볶음면은 두고 갈 국물이 없어요. 대신 소스를 덜 넣으면 돼요.</p>
              )}
              {/* 자바스크립트가 꺼지면 CSS 가 칠한 국물은 남고 단추만 쓸 수 없다 */}
              <noscript>
                <style>{".stage .num button{display:none}"}</style>
                <p className="fine">자바스크립트가 꺼져 있어 그릇은 기울일 수 없어요. 아래 글은 그대로 읽을 수 있어요.</p>
              </noscript>
            </div>
          </>
        )}

        {phase === "tilt" && (
          <>
            <div className="live">
              <p>지금 멈추면 나트륨 약</p>
              <strong data-testid="eat"><Roll text={n(eat)} /><small>mg</small></strong>
              <Daily mg={eat} daily={daily} />
              <p className="fine"><Less mg={leftMg(item.sodiumMg, item.share, remain)} guess={item.guess} before="두고 간 나트륨" testid="left" /></p>
              <p className="sr">{remain > MOST ? "조금 더 따라야 두고 간 것으로 쳐요." : desk ? "컴퓨터에서는 단추를 누르거나 마우스로 옆으로 밀어요." : bowlful && "국물을 남기라는 말이 없던 AI부터 떠내려가요."}</p>
            </div>
            <div className="foot">
              <button type="button" className="main" onClick={finish}>여기까지 두고 가기</button>
              <button type="button" className="text" onPointerDown={holdPour} onContextMenu={(e) => e.preventDefault()} onClick={sip}>조금 더 따르기</button>
            </div>
          </>
        )}

        {phase === "stop" && bowl && (
          <>
            {bowlful && half ? (
              <div className="stayed">
                <h1>{stayed.length === 0 ? "남은 곳이 없어요." : <>{stayed.every((p) => p.worry) ? "맵다면 덜 먹으라던" : "덜 먹으라던"}<br />{countWord(stayed.length)} 곳{stayed.length === 1 ? "만" : "이"} 남았어요.</>}</h1>
                <strong className="total">약 {n(eatMg(shown.sodiumMg, shown.share, bowl.remain))}mg 드셨어요</strong>
                {stayed.length > 0 && <p className="names">{stayed.map((p, i) => <Fragment key={p.ai}>{i > 0 && ", "}<span className="nowrap">{shortName(p.ai)}</span></Fragment>)}</p>}
                {weekLine && <p className="fine week">{weekLine}</p>}
                {stayed.length === 0 && <p className="fine">이번에는 {bowlful.ask} 질문의 답에 국물을 남기라는 말이 없었어요.</p>}
                {/* 국물을 두고 간 양이 라면을 바꿔서 주는 양보다 클 때만 견준다 */}
                {shown.swap && leftMg(shown.sodiumMg, shown.share, bowl.remain) > shown.swap.less ? (
                  <div className="swap">
                    <p className="sr">{`나트륨 약 ${n(leftMg(shown.sodiumMg, shown.share, bowl.remain))}mg을 두고 갔어요. ${shown.swap.after}`}</p>
                    <Bars left={leftMg(shown.sodiumMg, shown.share, bowl.remain)} swap={shown.swap.less} />
                    {bowlful.auto && <p className="fine">이번 주 답은 규칙으로만 골랐어요.</p>}
                  </div>
                ) : (
                  <p className="fine swap">{`${halOf(bowl.remain)}할 두고 가니 나트륨은 약 ${n(eat)}mg 드시게 돼요.`}{bowlful.auto && " 이번 주 답은 규칙으로만 골랐어요."}</p>
                )}
                <p className="todo" role="status">{tossed ? "버렸어요. 내일 아침엔 소금만 남아요." : <button type="button" className="toss" onClick={toss}>남은 국물, 지금 버렸어요</button>}</p>
                <p className="fine context"><span className="sr">이 라면 하나를 물은 답이 아니라 </span>{bowlful.spicy ? "추천만 물은 " : ""}{bowlful.ask} 질문의 답이에요. <a href={genrankQuestionUrl(bowlful.slug)} rel="noreferrer">GenRank.com 원문</a></p>
                {bowlful.other && !friend && <Link className="more" href={`/ramen/${bowlful.other.id}`}>{bowlful.other.ask} 답에선 {countWord(bowlful.other.count)} 곳</Link>}
              </div>
            ) : (
              <>
                <h1>{stopLine(bowl.remain)[0]}<br />{stopLine(bowl.remain)[1]}</h1>
                <div className="why"><p>{item.dish ? "건더기까지" : "면까지"} 다 드시면 <b>약 {n(eat)}mg</b></p><Daily mg={eat} daily={daily} /><p className="sr">{bowlful ? "절반을 두고 가면 국물을 남기라고 한 AI만 남아요." : "두고 간 국물은 아침이면 말라 있을 거예요."}</p></div>
              </>
            )}
            <div className="foot">
              {friend ? <button type="button" className="main" onClick={() => { setMessage(null); setSending(false); setPhase("meet"); setClinks(1); }}>온 그릇과 짠 하기</button>
                : <a className="main" href={`${BASE_PATH}/ics/${ymd(new Date(morningAfter(bowl.at)))}.ics`}>아침 8시에 보러 오기</a>}
              {sending ? sendBlock("text", "") : (
                <div className="row">
                  <button type="button" className="text" onClick={() => { setPreview(true); setMessage(null); setPhase("morning"); }}>지금 말려 보기</button>
                  {sendBlock("text", "가족에게 보내기")}
                </div>
              )}
              <p className="fine" role="status">{message ?? note}</p>
            </div>
          </>
        )}

        {phase === "meet" && bowl && other && (
          <>
            <h1 className={met ? "clinked" : undefined}>{met ? "짠." : back ? <>{WHO[back.who]}도 {halOf(1 - back.poured)}할<br />두고 왔어.</> : <><span className="sr">두 그릇</span><br /></>}</h1>
            <Clink salts={[saltOf(other), bowl.salt]} go={clinks} onHit={() => setMet(true)} label={`${back ? WHO[back.who] : "보낸 사람"} 소금 약 ${saltOf(other)}g, 나 소금 약 ${bowl.salt}g인 마른 그릇 둘`} />
            <div className="two" aria-hidden="true"><p>{back ? WHO[back.who] : "보낸 사람"}<b>{halOf(1 - other.poured)}할</b></p><p>나<b>{halOf(bowl.remain)}할</b></p></div>
            <div className="foot">
              {back && !met ? <button type="button" className="main" onClick={() => setClinks(1)}>짠 하기</button>
                : back ? sendBlock("main", "다른 가족에게도 보내기")
                : <button type="button" className="main" onClick={reply}>나도 짠 보내기</button>}
              <p className="fine" role="status">{message}</p>
              <div className="row" style={met ? undefined : { visibility: "hidden" }}>
                <button type="button" className="text" onClick={() => setClinks((k) => k + 1)}>한 번 더 짠</button>
                {back ? <button type="button" className="text" onClick={() => { history.replaceState(null, "", location.pathname); again(); }}>처음으로</button>
                  : <a className="text" href={`${BASE_PATH}/ics/${ymd(new Date(morningAfter(bowl.at)))}.ics`}>아침 8시에 보러 오기</a>}
              </div>
            </div>
          </>
        )}

        {phase === "morning" && bowl && (
          <>
            <h1>안 드신<br />소금이에요.</h1>
            <p className="why">{preview ? "아침이면 이렇게 보여요(미리 보기)." : whenWord(bowl.at, Date.now()) === "어젯밤 " ? "어젯밤 두고 간 국물은" : "지난번에 두고 간 국물은"}<br />소금으로 치면 약 {bowl.salt}g이에요.</p>
            <SaltBowl salt={bowl.salt} drying={preview} label={`마른 그릇에 소금 약 ${bowl.salt}g, 알 ${grainCount(bowl.salt)}개`} />
            <p className="fine grain">{desk ? "눌러 보거나 마우스로 밀어 보세요." : "톡 친 뒤 흔들어 보세요."} 한 알은 소금 {SALT_MG_PER_GRAIN}mg.</p>
            <div className="foot">
              {sendBlock("main", "가족에게 보내기")}
              <p className="fine" role="status">{message ?? monthly}</p>
              <div className="row">
                <button type="button" className="text" onClick={showMonth}>이번 달 그릇 보기</button>
                <button type="button" className="text" onClick={again}>이 그릇에 새 국물</button>
              </div>
            </div>
          </>
        )}

        {phase === "received" && friend && friendItem && (
          <>
            <div className="pick"><span><b>{WHO[friend.who]}에게 온 그릇</b></span></div>
            {armed ? (
              <>
                <h1 className={hit.n ? "clinked" : undefined}>{hit.n ? "짠." : <>폰을 톡,<br />맞대 보세요.</>}</h1>
                <Meet mine={today?.salt ?? 0} theirs={friendSalt} hit={hit} sound={clinkSound} label={hit.n ? `보낸 사람의 소금 ${friendSalt}g 그릇과 내 그릇이 부딪쳤어요` : today ? `내 소금 그릇, 약 ${today.salt}g` : "아직 빈 내 그릇"} />
                <div className="two" aria-hidden="true">{hit.n ? <>{[<p key="me">나<b>{today ? `${halOf(today.remain)}할` : "빈 그릇"}</b></p>, <p key="you">{WHO[friend.who]}<b>{halOf(1 - friend.poured)}할</b></p>][hit.side === 1 ? "slice" : "reverse"]()}</> : null}</div>
              </>
            ) : (
              <>
                <h1>나는 {halOf(1 - friend.poured)}할<br />두고 왔어.</h1>
                <p className="why">{friendItem.name} 국물, 소금으로 치면 약 {friendSalt}g이래.<br />{WHO[friend.who]}도 {friendItem.dish ? friendItem.name : "라면"} 먹으면 여기 두고 가.</p>
                {friendItem.mg && friendItem.url && <p className="fine proof-source">{proof.week}에 {friendItem.ask}을 물었을 때는 {friendItem.mg} <a href={friendItem.url} rel="noreferrer">GenRank.com 질문 원문: {friendItem.ask}</a></p>}
                <SaltBowl salt={friendSalt} label={`보낸 사람의 소금 그릇, 약 ${friendSalt}g, 알 ${grainCount(friendSalt)}개`} />
                <p className="fine grain">{desk ? "눌러 보거나 마우스로 밀어 보세요." : "톡 친 뒤 흔들어 보세요."} 한 알은 소금 {SALT_MG_PER_GRAIN}mg.</p>
              </>
            )}
            <div className="foot">
              {!armed ? <button type="button" className="main" onClick={() => { arm(); setArmed(true); window.scrollTo(0, 0); }}>폰 맞대고 짠</button>
                : <button type="button" className="main" onClick={() => strike(1)}>{hit.n ? "한 번 더 짠" : "눌러서 짠"}</button>}
              {armed && deaf && <p className="fine" role="status">충격을 읽지 못해요. 눌러서 짠 해요.</p>}
              <button type="button" className="text" onClick={() => { history.replaceState(null, "", location.pathname); window.scrollTo(0, 0); again(); }}>내 국물도 두고 갈게요</button>
              <p className="sr" role="status">{armed && hit.n ? "짠." : ""}</p>
            </div>
          </>
        )}

        {phase === "table" && bowl && (
          <>
            <h1 className={hit.n ? "clinked" : undefined}>{hit.n ? "짠." : <>QR을 찍고<br />톡 맞대요.</>}</h1>
            <Code url={table} />
            <Meet mine={bowl.salt} theirs={null} hit={hit} sound={clinkSound} label={`내 소금 그릇, 약 ${bowl.salt}g`} />
            <div className="foot">
              <button type="button" className="main" onClick={() => strike(1)}>눌러서 짠</button>
              <p className="fine" role="status">{deaf ? "충격을 읽지 못해요. 눌러서 짠 해요." : message}</p>
              <div className="row">
                <button type="button" className="text" onClick={() => { keepMine(table.slice(table.indexOf("#") + 1)); share(sendText("home", bowl.remain, bowl.salt, whenWord(bowl.at, Date.now()), foodOf(bowl.id)), table, bowl); }}>주소로 보내기</button>
                <button type="button" className="text" onClick={() => { setMessage(null); phaseRef.current = "stop"; setPhase("stop"); }}>닫기</button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
