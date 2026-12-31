// 기울기 센서(accelerometer, gyroscope)만 이 사이트에 열고 나머지 기능은 닫는다.
const headers = [
  { key: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "accelerometer=(self), gyroscope=(self), camera=(), microphone=(), geolocation=(), payment=()" },
];

export default { poweredByHeader: false, agentRules: false, experimental: { agentUpgrade: false }, async headers() { return [{ source: "/:path*", headers }]; } };
