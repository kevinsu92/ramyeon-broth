export const GENRANK_ORIGIN = "https://www.genrank.com";
export const genrankQuestionUrl = (slug: string) => `${GENRANK_ORIGIN}/ko-kr/q/${encodeURIComponent(slug)}`;

export function formatWeek(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}년 ${Number(m)}월 ${Number(d)}일 주`;
}

/** "12월 20일 주". 저장본이 오래되면 "이번 주"라고 부를 수 없어 늘 날짜로 적는다 */
const kst = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000);
/** "1월 5일" (한국 시각) */
export const dayText = (iso: string) => `${kst(iso).getUTCMonth() + 1}월 ${kst(iso).getUTCDate()}일`;
/** "2027년 1월 5일 12시" (한국 시각) */
export const fetchedText = (iso: string) => `${kst(iso).getUTCFullYear()}년 ${dayText(iso)} ${kst(iso).getUTCHours()}시`;

export const shortWeek = (iso: string) => formatWeek(iso).replace(/^\d+년 /, "");
