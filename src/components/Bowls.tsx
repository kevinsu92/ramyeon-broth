"use client";

// 마른 소금 그릇과, 두 그릇이 부딪치는 짠. 그림이며 실제로 이렇게 마른다는 뜻이 아니다.
import { useCallback, useEffect, useRef } from "react";
import { isIos } from "@/lib/broth";
import { dryBowl } from "@/lib/draw";
import { knock, roll, rolling, type Rolling } from "@/lib/salt";
import { saltSound, type SaltSound } from "@/lib/saltsound";

const SIZE = 300, R = SIZE / 2 - 18;
// 짠 화면: 그릇이 떨어져 있는 거리(바깥 반지름의 배수)와 화면 좌우에 남기는 여백(px)
const APART = 0.2, EDGE = 16;
type Motion = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };

/** 알 하나가 소금 5mg. drying 이면 2초 동안 말라 간다. 톡 치거나 밀거나 폰을 흔들면 알이 구르며 소리를 낸다 */
export function SaltBowl({ salt, label, drying = false }: { salt: number; label: string; drying?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const s = useRef({ grains: [] as Rolling[], shown: 0, ax: 0, ay: 0, raf: 0, last: 0, sensor: false, sound: null as SaltSound | null, from: null as { x: number; y: number } | null, moved: false });

  const paint = useCallback(() => {
    const el = canvas.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const r = window.devicePixelRatio || 1;
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, SIZE, SIZE);
    dryBowl(c, SIZE / 2, SIZE / 2, R, s.current.grains.slice(0, s.current.shown));
  }, []);

  /** 움직이는 알이 있는 동안만 그린다 */
  const wake = useCallback(() => {
    const b = s.current;
    if (b.raf || b.shown < b.grains.length) return;
    b.last = performance.now();
    b.raf = requestAnimationFrame(function step(t) {
      const dt = Math.min(0.033, Math.max(0.001, (t - b.last) / 1000));
      b.last = t;
      const heard = roll(b.grains, R, b.ax, b.ay, dt);
      b.sound?.play(heard.hits, heard.slide);
      paint();
      b.raf = heard.awake ? requestAnimationFrame(step) : 0;
      if (!b.raf) b.sound?.play(0, 0);
    });
  }, [paint]);

  useEffect(() => {
    const el = canvas.current, b = s.current;
    if (!el) return;
    el.width = el.height = SIZE * (window.devicePixelRatio || 1);
    b.grains = rolling(salt, R);
    b.shown = b.grains.length;
    if (!drying || matchMedia("(prefers-reduced-motion: reduce)").matches) paint();
    else {
      let start = 0;
      b.raf = requestAnimationFrame(function step(t) {
        start ||= t;
        const k = Math.min(1, (t - start) / 2000);
        b.shown = Math.round(b.grains.length * k);
        paint();
        b.raf = k < 1 ? requestAnimationFrame(step) : 0;
      });
    }
    const ios = isIos(navigator.userAgent, navigator.maxTouchPoints);
    const on = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (!b.sensor || b.from || g?.x == null || g.y == null) return;
      const ax = ios ? g.x : -g.x, ay = ios ? -g.y : g.y;
      const still = Math.hypot(ax - b.ax, ay - b.ay) < 0.4;
      if (still && !b.raf) return;
      b.ax = ax; b.ay = ay;
      wake();
    };
    window.addEventListener("devicemotion", on);
    return () => { cancelAnimationFrame(b.raf); b.raf = 0; b.sound?.close(); b.sound = null; window.removeEventListener("devicemotion", on); };
  }, [salt, drying, paint, wake]);

  const at = (e: { clientX: number; clientY: number }) => {
    const box = canvas.current!.getBoundingClientRect(), size = Math.min(box.width, box.height);
    return { x: ((e.clientX - box.left - box.width / 2) / size) * SIZE, y: ((e.clientY - box.top - box.height / 2) / size) * SIZE };
  };

  // 누른 뒤라야 소리와 기울기를 쓸 수 있다
  const tap = (e: React.MouseEvent) => {
    const b = s.current;
    if (b.shown < b.grains.length) return;
    b.sound ??= saltSound();
    if (!b.sensor) {
      const M = window.DeviceMotionEvent as Motion | undefined;
      if (M?.requestPermission) M.requestPermission().then((ok) => { b.sensor = ok === "granted"; }, () => {});
      else b.sensor = !!M;
    }
    if (b.moved) return;
    b.sound?.knock();
    // 자판으로 누르면 자리가 없으니 가운데를 친다
    const p = e.detail === 0 ? { x: 0, y: 0 } : at(e);
    knock(b.grains, p.x, p.y);
    wake();
  };

  return (
    <button type="button" className="shake" aria-label={`${label}. 누르면 소금이 튀어요`} onClick={tap}
      onPointerDown={(e) => { s.current.from = at(e); s.current.moved = false; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const b = s.current;
        if (!b.from) return;
        const p = at(e), dx = p.x - b.from.x, dy = p.y - b.from.y, d = Math.hypot(dx, dy);
        if (d < 8 && !b.moved) return;
        b.moved = true;
        const pull = Math.min(9.8, d * 0.12) / (d || 1);
        b.ax = dx * pull; b.ay = dy * pull;
        wake();
      }}
      onPointerUp={() => { s.current.from = null; s.current.ax = s.current.ay = 0; }}
      onPointerCancel={() => { s.current.from = null; s.current.ax = s.current.ay = 0; }}>
      <canvas ref={canvas} className="saltbowl" aria-hidden="true" />
    </button>
  );
}

/** 소금 그릇 둘이 부딪친다. go 가 0 이면 떨어져 있고, 늘 때마다 한 번 짠. 알은 부딪친 자리에서 튀고 서로 옮겨 가지 않는다 */
export function Clink({ salts, go, onHit, label }: { salts: [number, number]; go: number; onHit: () => void; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const s = useRef({ bowls: [[], []] as Rolling[][], gap: APART, raf: 0, sound: null as SaltSound | null });
  const hit = useRef(onHit);
  hit.current = onHit;
  const [a, b] = salts;

  const paint = useCallback(() => {
    const el = canvas.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const r = window.devicePixelRatio || 1, w = el.clientWidth, h = el.clientHeight;
    if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
    // 가장 멀리 떨어졌을 때도 두 그릇(바깥 반지름 R + 16)이 여백 안에 든다
    const k = (w / 2 - EDGE) / (2 + APART) / (R + 16);
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, w, h);
    s.current.bowls.forEach((g, i) => {
      c.setTransform(r * k, 0, 0, r * k, 0, 0);
      const side = i ? 1 : -1;
      dryBowl(c, w / 2 / k + side * (R + 16) * (1 + s.current.gap), h / 2 / k, R, g);
    });
  }, []);

  useEffect(() => {
    const m = s.current;
    m.bowls = [rolling(a, R), rolling(b, R)];
    paint();
    window.addEventListener("resize", paint);
    return () => { window.removeEventListener("resize", paint); };
  }, [a, b, paint]);
  useEffect(() => () => { s.current.sound?.close(); s.current.sound = null; }, []);

  useEffect(() => {
    if (!go) return;
    const m = s.current, from = APART, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 단추를 누른 다음이라 소리를 낼 수 있다
    m.sound ??= saltSound();
    let start = 0, last = 0, met = false;
    cancelAnimationFrame(m.raf);
    m.raf = requestAnimationFrame(function step(t) {
      start ||= t; last ||= t;
      const dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000)), k = still ? 1 : (t - start) / 380;
      last = t;
      if (k < 1) m.gap = from * (1 - k * k * k);
      else {
        if (!met) {
          met = true;
          // 부딪친 자리는 왼쪽 그릇의 오른쪽 끝, 오른쪽 그릇의 왼쪽 끝
          // 움직임 줄이기에서는 알도 튀지 않는다
          if (!still) { knock(m.bowls[0], R + 16, 0, 900, 110); knock(m.bowls[1], -R - 16, 0, 900, 110); }
          m.sound?.clink();
          navigator.vibrate?.(40);
          hit.current();
        }
        const u = (t - start) / 380 - 1;
        m.gap = still ? 0 : 0.07 * Math.abs(Math.sin(u * 5)) * Math.exp(-u * 2.6);
        if (m.gap < 0.001 || u > 2.5) m.gap = 0;
      }
      let hits = 0, slide = 0, awake = false;
      if (met) for (const g of m.bowls) { const h = roll(g, R, 0, 0, dt); hits += h.hits; slide += h.slide; awake ||= h.awake; }
      m.sound?.play(hits, slide);
      paint();
      m.raf = !met || awake || k < 3.5 ? requestAnimationFrame(step) : 0;
    });
    return () => { cancelAnimationFrame(m.raf); m.sound?.play(0, 0); };
  }, [go, paint]);

  return <canvas ref={canvas} className="clink" role="img" aria-label={label} />;
}

/** 폰을 맞대는 화면. theirs 가 null 이면 보내는 쪽: 맞은 쪽으로 내 그릇이 건너간다.
 *  받는 쪽: 맞은 쪽에서 보낸 사람의 그릇이 들어와 짠. 서버가 없어 두 폰은 각자 자기 충격만 안다 */
export function Meet({ mine, theirs, hit, sound, label }: { mine: number; theirs: number | null; hit: { n: number; side: 1 | -1 }; sound: React.RefObject<SaltSound | null>; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bowls = useRef({ mine: [] as Rolling[], theirs: [] as Rolling[] });
  const guest = theirs != null;

  /** x 는 그릇 가운데의 자리(화면 가운데가 0, 바깥 반지름이 1). null 은 화면 밖 */
  const paint = useCallback((me: number, you: number | null) => {
    const el = canvas.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const r = window.devicePixelRatio || 1, w = el.clientWidth, h = el.clientHeight;
    if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
    const k = (w / 2 - EDGE) / (2 + APART) / (R + 16);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, el.width, el.height);
    c.setTransform(r * k, 0, 0, r * k, (r * w) / 2, (r * h) / 2);
    dryBowl(c, me * (R + 16), 0, R, bowls.current.mine);
    if (you != null) dryBowl(c, you * (R + 16), 0, R, bowls.current.theirs);
  }, []);

  useEffect(() => { bowls.current = { mine: rolling(mine, R), theirs: rolling(theirs ?? 0, R) }; }, [mine, theirs]);

  useEffect(() => {
    const m = bowls.current, d = hit.side, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 그릇이 화면 밖으로 다 나가는 거리(바깥 반지름의 배수)
    const away = 5;
    const rest = () => paint(hit.n && guest ? -d : 0, hit.n && guest ? d : null);
    if (!hit.n || still) {
      if (hit.n) { sound.current?.clink(); navigator.vibrate?.(40); }
      rest();
      window.addEventListener("resize", rest);
      return () => window.removeEventListener("resize", rest);
    }
    // 부딪친 순간 알이 튄다
    knock(m.mine, d * R, 0, 900, 110);
    if (!guest) { sound.current?.clink(); navigator.vibrate?.(40); }
    let start = 0, last = 0, met = false, raf = 0;
    raf = requestAnimationFrame(function step(t) {
      start ||= t; last ||= t;
      const ms = t - start, dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000));
      last = t;
      let me = 0, you: number | null = null;
      if (guest) {
        const k = Math.min(1, ms / 380), u = ms / 380 - 1;
        if (k === 1 && !met) {
          met = true;
          knock(m.mine, d * (R + 16), 0, 900, 110); knock(m.theirs, -d * (R + 16), 0, 900, 110);
          sound.current?.clink(); navigator.vibrate?.(40);
        }
        const gap = u <= 0 || u > 2.5 ? 0 : 0.07 * Math.abs(Math.sin(u * 5)) * Math.exp(-u * 2.6);
        me = -d * Math.min(1, ms / 200) * (1 + gap);
        you = d * (1 + gap + (1 - k * k * k) * away);
      } else {
        // 건너갔다가 2초 뒤 돌아온다
        const out = ms < 100 ? 0 : ms < 500 ? ((ms - 100) / 400) ** 3 : ms < 2000 ? 1 : Math.max(0, 1 - (ms - 2000) / 500) ** 3;
        me = d * out * away;
      }
      let hits = 0, slide = 0, awake = false;
      for (const g of [m.mine, m.theirs]) { const h = roll(g, R, 0, 0, dt); hits += h.hits; slide += h.slide; awake ||= h.awake; }
      sound.current?.play(hits, slide);
      paint(me, you);
      raf = ms < 2600 || awake ? requestAnimationFrame(step) : 0;
    });
    return () => { cancelAnimationFrame(raf); sound.current?.play(0, 0); };
  }, [hit, guest, paint, sound]);

  return <canvas ref={canvas} className="clink" role="img" aria-label={label} />;
}
