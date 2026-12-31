// 절반을 따른 그릇에 남는 AI 는 주마다 다르다. 지난번에 본 것과 지금을 견준다. 화면 없이 시험한다.

/** 한 질문의 한 주. stay 는 국물을 남기라고 한 AI, go 는 답했지만 그 말이 없던 AI(짧은 이름) */
export interface Kept { ask: string; week: string; stay: string[]; go: string[]; auto?: boolean }

const names = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 12 && v.every((x) => typeof x === "string" && x.length <= 40);
export const isKept = (v: unknown): v is Kept => {
  const k = v as Kept | null;
  return !!k && typeof k === "object" && typeof k.ask === "string" && /^\d{4}-\d\d-\d\d$/.test(k.week) && names(k.stay) && names(k.go);
};

/** 두 주에 모두 답한 AI 만 견준다. 한쪽에 답이 없던 AI 를 두고 바뀌었다고 하지 않는다 */
export function change(before: Kept, now: Kept) {
  return { came: now.stay.filter((x) => before.go.includes(x)), left: now.go.filter((x) => before.stay.includes(x)) };
}
export const changed = (before: Kept, now: Kept) => { const { came, left } = change(before, now); return came.length + left.length > 0; };

/** 받침이 있으면 이, 없으면 가. GPT 처럼 한글이 아니면 가 */
const ga = (word: string) => { const c = word.charCodeAt(word.length - 1) - 0xac00; return word + (c >= 0 && c < 11172 && c % 28 ? "이" : "가"); };

/** 그때 누가 남았는지 한 문장. when 은 "지난번엔", "한 주 전엔" */
export function beforeLine(before: Kept, now: Kept, when: string): string {
  if (!before.stay.length) return `${when} 남은 곳이 없었어요.`;
  const { came, left } = change(before, now);
  if (!came.length && !left.length) {
    // 그때 남은 AI 가 이번에 답이 없거나 새 AI 가 남으면 "같은 곳"이 아니다
    const same = before.stay.length === now.stay.length && before.stay.every((x) => now.stay.includes(x));
    if (same) return `${when.replace(/엔$/, "에도")} 같은 곳이 남았어요.`;
    return before.stay.length <= 2 ? `${when} ${ga(before.stay.join(", "))} 남았어요.` : `${when} ${before.stay.length}곳이 남았어요.`;
  }
  if (before.stay.length <= 2) return `${when} ${ga(before.stay.join(", "))} 남았어요.`;
  if (!left.length) return `${when} ${ga(came.join(", "))} 없었어요.`;
  return came.length ? `${when} ${came.join(", ")} 대신 ${ga(left.join(", "))} 있었어요.` : `${when} ${left.join(", ")}까지 남았어요.`;
}

/** 화면에 적힌 주에서 거꾸로 센 말. 바로 앞 주가 아니면 날짜로 적는다 */
export function whenOf(before: string, now: string): string {
  if (Date.parse(now) - Date.parse(before) === 7 * 86_400_000) return "한 주 전엔";
  const [, m, d] = before.split("-").map(Number);
  return `${m}월 ${d}일 주엔`;
}

/** 펼침글의 한 주. 답이 없던 것과 남기란 말이 없던 것을 가르고, 읽지 않은 주에는 그렇게 붙인다 */
export function weekText({ stay, go, auto }: Kept): string {
  const body = !stay.length ? (go.length ? "없음" : "답 없음") : stay.length <= 2 ? stay.join(", ") : `${stay.length}곳(${go.length ? `${go.join(", ")} 빠짐` : "답한 곳 모두"})`;
  return `${body}${auto ? " (사람이 읽기 전)" : ""}`;
}

/** 결과 화면의 견줌 한 줄. seen 은 이 브라우저가 지난번에 본 주, before 는 바로 앞 주.
 *  지금 주를 사람이 읽지 않았으면 견주지 않는다. 읽기 전이라는 말은 그 아래 문장에 있다 */
export function resultLine(now: Kept, before: Kept | null, seen: Kept | null): string | null {
  if (now.auto) return null;
  if (seen && seen.week < now.week) return beforeLine(seen, now, "지난번엔");
  return before && beforeLine(before, now, whenOf(before.week, now.week));
}
