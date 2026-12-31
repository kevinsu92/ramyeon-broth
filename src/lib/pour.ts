// 국물 따르는 소리와 손끝 진동. 소리 파일 없이 만든다. 누른 다음에만 켜지고, 끄면 저장한다.
export const MUTE = "broth-mute";
export const muted = () => { try { return localStorage.getItem(MUTE) === "1"; } catch { return false; } };
export const setMuted = (on: boolean) => { try { localStorage.setItem(MUTE, on ? "1" : "0"); } catch {} };
export const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch {} };

export interface PourSound { pour: (ms: number) => void; drop: () => void; close: () => void }

export function pourSound(): PourSound | null {
  const Ctx = typeof window === "undefined" ? undefined : window.AudioContext;
  if (!Ctx || muted()) return null;
  const a = new Ctx(), rate = a.sampleRate;
  void a.resume();
  const noise = a.createBuffer(1, rate, rate), d = noise.getChannelData(0);
  for (let i = 0, last = 0; i < d.length; i++) { last = (last + 0.08 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 4; }
  const src = a.createBufferSource(), band = a.createBiquadFilter(), gain = a.createGain();
  src.buffer = noise; src.loop = true;
  band.type = "bandpass"; band.frequency.value = 900; band.Q.value = 0.9;
  gain.gain.value = 0;
  src.connect(band).connect(gain).connect(a.destination);
  src.start();
  // 물방울: 높이가 올라가는 짧은 음
  const blip = (at: number, hz: number, loud: number) => {
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(hz * 2.1, at + 0.07);
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
    o.connect(g).connect(a.destination);
    o.start(at); o.stop(at + 0.1);
  };
  let until = 0;
  return {
    pour(ms) {
      const now = a.currentTime, end = now + ms / 1000;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.5, now, 0.02);
      gain.gain.setTargetAtTime(0, end, 0.07);
      band.frequency.setTargetAtTime(700 + Math.random() * 600, now, 0.05);
      for (let t = Math.max(now, until); t < end; t += 0.05 + Math.random() * 0.06) { blip(t, 300 + Math.random() * 500, 0.04 + Math.random() * 0.05); until = t + 0.05; }
    },
    drop() { blip(a.currentTime, 520 + Math.random() * 180, 0.12); },
    close() { void a.close(); },
  };
}
