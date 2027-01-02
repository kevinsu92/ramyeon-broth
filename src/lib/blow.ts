// "후" 불기. 마이크 소리의 세기와 낮은 소리 비율만 보고 바람을 가린다. 녹음하지 않고 어디로도 보내지 않는다.

/** 바람 세기 0~1. time 은 -1~1 파형, db 는 AnalyserNode 의 주파수 값(dB).
 *  마이크에 닿은 입김은 크고 낮은 소리에 몰린다. 말소리나 음악은 500Hz 위에도 힘이 있어 걸러진다 */
export function blowStrength(time: Float32Array, db: Float32Array, sampleRate: number): number {
  let sum = 0;
  for (const v of time) sum += v * v;
  const rms = Math.sqrt(sum / time.length);
  if (rms < 0.06) return 0;
  const step = sampleRate / 2 / db.length;
  let low = 0, all = 0;
  for (let i = Math.max(1, Math.round(20 / step)); i < db.length && i * step < 8000; i++) {
    const p = 10 ** (db[i] / 10);
    all += p;
    if (i * step < 500) low += p;
  }
  if (!all || low / all < 0.7) return 0;
  return Math.min(1, 0.3 + (rms - 0.06) * 3.5);
}

/** 마이크를 연다. 누른 그 자리에서 불러야 한다(아이폰). frame 은 매 화면마다 바람 세기와 지난 시간(ms)을 받는다.
 *  허락이 없거나 마이크가 없으면 null. stop 을 부르면 마이크가 꺼진다 */
export async function listenBlow(frame: (strength: number, ms: number) => void): Promise<(() => void) | null> {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) return null;
  const audio = new AudioContext();
  // 아이폰은 누른 그 순간에 깨워야 한다. 허락 창을 기다린 뒤에는 늦다
  const awake = audio.resume();
  let stream: MediaStream | undefined;
  try {
    // 잡음 제거가 켜져 있으면 입김을 지워 버린다
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await awake;
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    void audio.close();
    return null;
  }
  const node = audio.createAnalyser();
  node.fftSize = 2048;
  node.smoothingTimeConstant = 0.3;
  audio.createMediaStreamSource(stream!).connect(node);
  const time = new Float32Array(node.fftSize), db = new Float32Array(node.frequencyBinCount);
  let raf = 0, before = performance.now();
  const step = (now: number) => {
    node.getFloatTimeDomainData(time);
    node.getFloatFrequencyData(db);
    const ms = Math.max(0, Math.min(64, now - before));
    before = now;
    raf = requestAnimationFrame(step);
    frame(blowStrength(time, db, audio.sampleRate), ms);
  };
  raf = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => t.stop());
    void audio.close();
    // 아이폰은 마이크를 쓴 뒤 녹음 모드에 남아 소리가 작게 날 수 있다
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
  };
}
