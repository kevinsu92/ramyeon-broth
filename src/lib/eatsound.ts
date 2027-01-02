// 후루룩, 꿀꺽, 씹는 소리. 소리 파일 없이 만든다. 누른 다음에만 켜지고 소리를 끄면 나지 않는다.
import { muted } from "./pour.ts";
import type { Bite } from "./eat.ts";

export interface EatSound { bite: (kind: Bite, after: number) => void; close: () => void }

export function eatSound(): EatSound | null {
  const Ctx = typeof window === "undefined" ? undefined : window.AudioContext;
  if (!Ctx || muted()) return null;
  const a = new Ctx(), rate = a.sampleRate;
  const noise = a.createBuffer(1, rate, rate), d = noise.getChannelData(0);
  for (let i = 0, last = 0; i < d.length; i++) { last = (last + 0.18 * (Math.random() * 2 - 1)) / 1.12; d[i] = last * 3; }

  /** 걸러 낸 잡음 한 토막. 거르는 높이가 from 에서 to 로 옮겨 간다 */
  const hiss = (at: number, long: number, from: number, to: number, loud: number, flutter = 0) => {
    const src = a.createBufferSource(), band = a.createBiquadFilter(), gain = a.createGain(), out = a.createGain();
    src.buffer = noise; src.loop = true;
    band.type = "bandpass"; band.Q.value = 2.2;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + long * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, at + long);
    src.connect(band).connect(gain).connect(out).connect(a.destination);
    // 후루룩은 입술이 떨리듯 소리가 잘게 끊긴다
    if (flutter) {
      const lfo = a.createOscillator(), depth = a.createGain();
      lfo.frequency.value = flutter; depth.gain.value = 0.55;
      lfo.connect(depth).connect(out.gain);
      lfo.start(at); lfo.stop(at + long);
    }
    src.start(at); src.stop(at + long + 0.02);
  };
  const gulp = (at: number) => {
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(230, at);
    o.frequency.exponentialRampToValueAtTime(85, at + 0.13);
    g.gain.setValueAtTime(0.001, at);
    g.gain.exponentialRampToValueAtTime(0.32, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
    o.connect(g).connect(a.destination);
    o.start(at); o.stop(at + 0.16);
  };
  return {
    bite(kind, after) {
      void a.resume();
      const at = a.currentTime + after;
      if (kind === "noodle") { hiss(at, 0.2, 600, 1900, 0.5, 31); hiss(at + 0.18, 0.34, 800, 3200, 0.75, 26); }
      else if (kind === "broth") { hiss(at, 0.24, 1100, 2600, 0.4, 17); gulp(at + 0.28); }
      else [0, 0.19, 0.37].forEach((k, i) => hiss(at + 0.08 + k, 0.09, 420 - i * 60, 240, 0.55));
    },
    close() { void a.close(); },
  };
}
