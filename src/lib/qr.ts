// 같은 상 앞에서 주소를 건네는 QR. 바이트 모드, 오류 정정 L, 1~6판(134바이트까지), 마스크 0 만 쓴다.
const DATA = [19, 34, 55, 80, 108, 136], EC = [7, 10, 15, 20, 26, 18], BLOCKS = [1, 1, 1, 1, 1, 2];

const mul = (a: number, b: number) => { let r = 0; for (let i = 7; i >= 0; i--) r = ((r << 1) ^ ((r >>> 7) * 0x11d)) ^ (((b >>> i) & 1) * a); return r; };
function correction(data: number[], size: number) {
  const gen = new Array<number>(size).fill(0);
  gen[size - 1] = 1;
  for (let i = 0, root = 1; i < size; i++, root = mul(root, 2))
    for (let j = 0; j < size; j++) gen[j] = mul(gen[j], root) ^ (gen[j + 1] ?? 0);
  const rest = new Array<number>(size).fill(0);
  for (const b of data) {
    const f = b ^ rest.shift()!;
    rest.push(0);
    gen.forEach((g, i) => { rest[i] ^= mul(g, f); });
  }
  return rest;
}

/** 검은 칸이 true 인 정사각형. 너무 길면 null */
export function qr(text: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)];
  const v = DATA.findIndex((n) => bytes.length <= n - 2);
  if (v < 0) return null;
  const bits: number[] = [];
  const push = (value: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  push(4, 4); push(bytes.length, 8); bytes.forEach((b) => push(b, 8)); push(0, 4);
  const words = Array.from({ length: Math.ceil(bits.length / 8) }, (_, i) => Number.parseInt(bits.slice(i * 8, i * 8 + 8).join("").padEnd(8, "0"), 2));
  for (let pad = 0xec; words.length < DATA[v]; pad ^= 0xec ^ 0x11) words.push(pad);
  const each = DATA[v] / BLOCKS[v];
  const data = Array.from({ length: BLOCKS[v] }, (_, i) => words.slice(i * each, (i + 1) * each));
  const ec = data.map((d) => correction(d, EC[v]));
  const out = [data, ec].flatMap((set) => Array.from({ length: set[0].length }, (_, i) => set.map((b) => b[i])).flat());

  const size = 21 + 4 * v;
  const m = Array.from({ length: size }, () => new Array<boolean | null>(size).fill(null));
  const set = (x: number, y: number, on: boolean) => { if (x >= 0 && y >= 0 && x < size && y < size) m[y][x] = on; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 0) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(size - 7 + x, size - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  // 형식 정보(L, 마스크 0) 두 벌과 늘 검은 칸
  const format = (i: number) => ((0x77c4 >>> i) & 1) === 1;
  for (let i = 0; i < 15; i++) {
    set(i < 8 ? 8 : i === 8 ? 7 : 14 - i, i < 6 ? i : i < 8 ? i + 1 : 8, format(i));
    set(i < 8 ? size - 1 - i : 8, i < 8 ? 8 : size - 15 + i, format(i));
  }
  set(8, size - 8, true);
  let n = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) {
      const y = (right + 1) & 2 ? i : size - 1 - i;
      if (m[y][x] !== null) continue;
      const bit = n < out.length * 8 && ((out[n >>> 3] >>> (7 - (n & 7))) & 1) === 1;
      m[y][x] = bit !== ((x + y) % 2 === 0);
      n++;
    }
  }
  return m as boolean[][];
}
