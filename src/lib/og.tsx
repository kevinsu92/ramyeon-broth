// 라면, 질문, 새 이름 화면의 공유 그림. 위는 타일, 아래는 기운 국물. 사람마다 다른 값은 넣지 않는다.
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { C } from "./draw.ts";

export const ogSize = { width: 1200, height: 630 };
let font: Buffer | null = null;
const loadFont = () => (font ??= fs.readFileSync(path.join(process.cwd(), "src", "fonts", "Pretendard-Bold.otf")));

/** dry 면 국물을 그리지 않는다(볶음면). mg 를 주면 국물 높이가 나트륨을 따른다 */
export interface OgOpts { big?: string; mg?: number; dry?: boolean; bowls?: boolean[]; names?: string[]; sub?: string }
export function ogImage(title: string, note: string, { big, mg, dry = false, bowls, names, sub }: OgOpts = {}): ImageResponse {
  // 수면 가운데 높이. 880mg 이면 537, 1860mg 이면 478
  const mid = 630 - (40 + (mg ?? 1200) * 0.06);
  const yL = mid + 35, yR = mid - 35;
  const at = (x: number) => yL - (70 * x) / 1200;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.tile, fontFamily: "Pretendard", color: C.ink }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => <div key={`v${i}`} style={{ position: "absolute", left: 99 + i * 111, top: 0, width: 2, height: 630, background: C.grout }} />)}
        {[74, 148, 222, 296, 370, 444].map((y) => <div key={y} style={{ position: "absolute", top: y, left: 0, width: 1200, height: 2, background: C.grout }} />)}
        {dry ? (
          <svg width="1200" height="630" style={{ position: "absolute", left: 0, top: 0 }}>
            <path d="M0 530 L1200 530 L1200 630 L0 630 Z" fill={C.enamel} />
            {[500, 522].map((y) => <path key={y} d={`M0 ${y} ${Array.from({ length: 15 }, (_, i) => `q 20 ${i % 2 ? 22 : -22} 40 0 t 40 0`).join(" ")}`} fill="none" stroke={C.broth} strokeWidth="12" />)}
          </svg>
        ) : (
          <svg width="1200" height="630" style={{ position: "absolute", left: 0, top: 0 }}>
            <path d={`M0 ${yL} L1200 ${yR} L1200 630 L0 630 Z`} fill={C.broth} />
            <path d={`M0 ${yL} L1200 ${yR}`} stroke={C.brothShine} strokeWidth="12" />
            {[520, 700, 880].map((x, i) => <ellipse key={x} cx={x} cy={at(x) + 30} rx="22" ry="13" fill="none" stroke={i % 3 ? C.onion : C.onionPale} strokeWidth="8" />)}
          </svg>
        )}
        <div style={{ display: "flex", position: "absolute", left: 76, top: 52, width: title.length > 18 ? 900 : 1060, fontSize: title.length > 18 ? 76 : title.length > 11 ? 84 : 96, lineHeight: 1.2, letterSpacing: -3, wordBreak: "keep-all" }}>{title}</div>
        {big && !bowls && <div style={{ display: "flex", position: "absolute", left: 70, top: 162, fontSize: 190, lineHeight: 1.1, letterSpacing: -8 }}>{big}</div>}
        {bowls && bowls.map((on, i) => {
          const d = bowls.length > 6 ? 108 : 144;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "absolute", left: 76 + i * (d + 18), top: sub ? 248 : 264, width: d, height: d, borderRadius: d / 2, background: C.enamel, border: `8px solid ${C.lip}` }}>
              {on && <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: d - 36, height: d - 36, borderRadius: (d - 36) / 2, background: C.broth }}>
                <div style={{ display: "flex", width: 46, height: 46, borderRadius: 23, border: `10px solid ${C.onionPale}` }} />
              </div>}
            </div>
          );
        })}
        {names && <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 76, top: 184, fontSize: 60, lineHeight: 1.3, letterSpacing: -2 }}>{names.map((n) => <div key={n} style={{ display: "flex" }}>{n}</div>)}</div>}
        <div style={{ display: "flex", position: "absolute", left: 76, top: bowls ? (sub ? 408 : 432) : big ? 384 : names ? 436 : 300, fontSize: bowls ? 46 : 48 }}>{note}</div>
        {sub && <div style={{ display: "flex", position: "absolute", left: 76, top: 466, fontSize: 30 }}>{sub}</div>}
        <div style={{ display: "flex", position: "absolute", left: 76, bottom: 16, fontSize: 40, color: dry ? C.ink : C.onBroth }}>출처: GenRank.com</div>
        <div style={{ display: "flex", position: "absolute", right: 70, bottom: 16, fontSize: 40, color: dry ? C.ink : C.onBroth }}>국물 두고 가</div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Pretendard", data: loadFont(), weight: 700 }] },
  );
}
