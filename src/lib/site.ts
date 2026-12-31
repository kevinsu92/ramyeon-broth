import { headers } from "next/headers";

const env = process.env;
const host = env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL;
/** 배포 환경값으로 아는 주소. 모르면 빈 글 */
export const SITE = env.SITE_URL?.replace(/\/+$/, "") || (host ? `https://${host}` : "");

/** 화면과 공유 그림, llms.txt 에 적는 주소. 환경값이 없으면 들어온 요청의 주소를 쓴다(그때는 요청마다 그린다) */
export async function siteUrl(): Promise<string> {
  if (SITE) return SITE;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host") ?? "localhost"}`;
}
