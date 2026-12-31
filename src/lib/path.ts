// GitHub Pages 는 /ramyeon-broth 아래에서 열리고 쪽 주소가 / 로 끝난다. 다른 곳에서는 둘 다 빈 글이다.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** 사이트 안의 쪽 주소. llms.txt, sitemap, 구조화 데이터처럼 글자로 적는 곳에 쓴다 */
export const pageUrl = (site: string, path: string) => `${site}${path}${path === "/" ? "" : process.env.NEXT_PUBLIC_TRAILING ?? ""}`;
