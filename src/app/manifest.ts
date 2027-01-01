import type { MetadataRoute } from "next";
import { BASE_PATH } from "@/lib/path";

export const dynamic = "force-static";

// 홈 화면에 두면 다음 날 아침 마른 그릇을 한 번에 열 수 있습니다
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "국물 두고 가",
    short_name: "국물",
    start_url: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#eff1ea",
    theme_color: "#b93816",
    lang: "ko",
    icons: [
      { src: `${BASE_PATH}/apple-icon.png`, sizes: "180x180", type: "image/png" },
      { src: `${BASE_PATH}/icon.svg`, sizes: "any", type: "image/svg+xml" },
    ],
  };
}
