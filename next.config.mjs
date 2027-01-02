// 기울기 센서와 마이크(후 불기, 소리는 이 폰에서만 본다)만 이 사이트에 열고 나머지 기능은 닫는다.
const headers = [
  { key: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "accelerometer=(self), gyroscope=(self), camera=(), microphone=(self), geolocation=(), payment=()" },
];

// PAGES=1 이면 GitHub Pages 용 정적 파일(out/)을 만든다. 그 밖에는 Vercel 과 next start 용 그대로다.
const pages = process.env.PAGES === "1";
const basePath = pages ? "/ramyeon-broth" : "";
if (pages) process.env.SITE_URL ||= "https://kevinsu92.github.io/ramyeon-broth";

export default {
  poweredByHeader: false, agentRules: false, experimental: { agentUpgrade: false },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_TRAILING: pages ? "/" : "" },
  // 정적 파일에는 응답 헤더를 붙일 수 없다
  ...(pages ? { output: "export", basePath, trailingSlash: true } : { async headers() { return [{ source: "/:path*", headers }]; } }),
};
