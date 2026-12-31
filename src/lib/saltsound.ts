// 소금 알 소리. 소리 파일 없이 만든다. 알이 많이 부딪힐수록 촘촘하고 커진다.
import { muted } from "./pour.ts";

export interface SaltSound { play: (hits: number, slide: number) => void; knock: () => void; clink: () => void; close: () => void }

export function saltSound(): SaltSound | null {
  const Ctx = window.AudioContext;
  if (!Ctx || muted()) return null;
  const a = new Ctx(), rate = a.sampleRate;
  void a.resume();
  const out = a.createDynamicsCompressor();
  const master = a.createGain();
  master.gain.value = 0.5;
  master.connect(out).connect(a.destination);
  const make = (sec: number, f: (t: number) => number) => {
    const b = a.createBuffer(1, Math.ceil(rate * sec), rate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = f(i / rate);
    return b;
  };
  const wave = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t);
  // 사기그릇에 알 하나가 닿는 소리
  const tick = make(0.03, (t) => (wave(5200, t) + 0.6 * wave(7900, t) + 0.5 * (Math.random() * 2 - 1)) * Math.exp(-t * 260));
  // 그릇을 톡 치는 소리
  const bowl = make(0.35, (t) => (wave(1240, t) + 0.5 * wave(2910, t) * Math.exp(-t * 20)) * Math.exp(-t * 16));
  // 그릇 둘이 부딪는 소리. 두 그릇의 높이가 조금 다르다
  const ring = make(0.9, (t) => (wave(1480, t) + 0.8 * wave(1730, t) + 0.5 * wave(3950, t) * Math.exp(-t * 9) + 0.3 * wave(6100, t) * Math.exp(-t * 25)) * Math.exp(-t * 6.5));
  const hiss = a.createBufferSource(), band = a.createBiquadFilter(), slideGain = a.createGain();
  hiss.buffer = make(1, () => Math.random() * 2 - 1);
  hiss.loop = true;
  band.type = "bandpass"; band.frequency.value = 6200; band.Q.value = 0.8;
  slideGain.gain.value = 0;
  hiss.connect(band).connect(slideGain).connect(master);
  hiss.start();
  const once = (buffer: AudioBuffer, gain: number, at: number, speed = 1) => {
    const s = a.createBufferSource(), g = a.createGain();
    s.buffer = buffer; s.playbackRate.value = speed; g.gain.value = gain;
    s.connect(g).connect(master);
    s.start(at);
  };
  return {
    play(hits, slide) {
      if (a.state !== "running") return;
      const n = Math.min(8, Math.ceil(hits / 2));
      for (let i = 0; i < n; i++) once(tick, 0.1 + 0.2 * Math.random(), a.currentTime + Math.random() * 0.016, 0.8 + Math.random() * 0.5);
      slideGain.gain.setTargetAtTime(Math.min(0.35, slide / 220000), a.currentTime, 0.03);
    },
    knock() { once(bowl, 0.35, a.currentTime); },
    clink() { once(ring, 0.3, a.currentTime); },
    close() { void a.close(); },
  };
}
