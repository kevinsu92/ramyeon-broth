// 폰끼리(또는 컵에) 톡 부딪친 순간을 가속도에서 고른다. 화면 없이 시험한다. 문턱값은 실제 폰에서 맞춰 보지 않았다.
import type { G } from "./broth.ts";

/** 한 표본 사이에 이만큼(m/s²) 튀면 부딪친 것 */
export const SHOCK = 7;
/** 이보다 크게 움직이던 중이면 흔드는 것이지 부딪친 것이 아니다 */
const ROUGH = 3, CALM_MS = 150, AGAIN_MS = 900;
/** 맞은 쪽. 1 은 화면 오른쪽, -1 은 왼쪽 */
export type Side = 1 | -1;

export function knocker(ios: boolean) {
  let prev: G | null = null, at = 0, rough = -Infinity, last = -Infinity;
  return (g: G, t: number): Side | null => {
    const p = t - at < 200 ? prev : null;
    prev = g; at = t;
    if (!p) return null;
    const dx = g.x - p.x, d = Math.hypot(dx, g.y - p.y, g.z - p.z);
    const hit = d >= SHOCK && t - rough > CALM_MS && t - last > AGAIN_MS;
    if (d > ROUGH) rough = t;
    if (!hit) return null;
    last = t;
    // 좌우 성분이 뚜렷할 때만 왼쪽을 가린다. 오른쪽을 맞으면 폰은 왼쪽으로 밀리고, 아이폰은 부호가 반대다
    return Math.abs(dx) > d * 0.4 && (ios ? dx : -dx) < 0 ? -1 : 1;
  };
}
