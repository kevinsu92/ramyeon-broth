import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { ogSize } from "@/lib/og";

export const dynamic = "force-static";

export const alt = "타일 벽 아래로 기울어진 라면 국물. 국물, 두고 갈래요? 폰을 기울이면 안 드신 소금이 남아요. 출처: GenRank.com";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  const base = fs.readFileSync(path.join(process.cwd(), "src", "assets", "og-home.png")).toString("base64");
  const font = fs.readFileSync(path.join(process.cwd(), "src", "fonts", "Pretendard-Bold.otf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Pretendard" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${base}`} width={ogSize.width} height={ogSize.height} alt="" />
        <div style={{ display: "flex", position: "absolute", right: 58, bottom: 82, padding: "4px 14px", background: "#b93816", fontSize: 30, color: "#fff3dd" }}>출처: GenRank.com</div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Pretendard", data: font, weight: 700 }] },
  );
}
