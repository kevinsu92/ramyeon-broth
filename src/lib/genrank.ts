export const GENRANK_ORIGIN = "https://www.genrank.com";
export const genrankQuestionUrl = (slug: string) => `${GENRANK_ORIGIN}/ko-kr/q/${encodeURIComponent(slug)}`;

export function formatWeek(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}년 ${Number(m)}월 ${Number(d)}일 주`;
}

/** "12월 20일 주". 저장본이 오래되면 "이번 주"라고 부를 수 없어 늘 날짜로 적는다 */
export const shortWeek = (iso: string) => formatWeek(iso).replace(/^\d+년 /, "");
