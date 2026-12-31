import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return { ...META, metadataBase: new URL(await siteUrl()) };
}
const META: Metadata = {
  openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website" },
  title: { default: "라면 국물 두고 가: 남긴 나트륨 세기", template: "%s | 라면 국물 두고 가" },
  description: "라면을 다 먹었으면 폰을 기울이세요. 따라 버린 국물만큼 남긴 나트륨을 어림해 드려요. 라면은 GenRank.com에 기록된 AI 답에 나온 것들이에요.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#dbe2da" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
