// 라면 질문 두 개의 새 주 답을 받아 data/raw 에 둔다(git 에 올리지 않는다). 호출은 질문마다 한 번이고 다시 시도하지 않는다.
// 키는 환경 변수나 --env 로 준 파일에서 메모리로만 읽고 출력하지 않는다.
// 사용: node scripts/fetch.mjs 2026-12-27 [--env ../app/.env]
import fs from "node:fs";
import { QUESTIONS } from "../src/lib/picks.ts";

const week = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(week ?? "")) throw new Error("받을 주의 날짜를 적으세요(예: 2026-12-27)");
const file = `data/raw/week-${week}.json`;
if (fs.existsSync(file)) { console.log(`${file} 가 이미 있어 부르지 않습니다.`); process.exit(0); }
const env = process.argv.indexOf("--env");
const key = process.env.GENRANK_API_KEY || (env > 0 && fs.readFileSync(process.argv[env + 1], "utf8").match(/^GENRANK_API_KEY=["']?([^"'\r\n]+)/m)?.[1]);
if (!key) throw new Error("GENRANK_API_KEY 가 없습니다");

const out = [];
for (const slug of QUESTIONS) {
  const r = await fetch(`https://www.genrank.com/api/v2/questions/${slug}/results?language=ko&week=${week}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) { console.error(`GenRank ${r.status} ${slug}. 멈춥니다.`); process.exit(1); }
  const data = await r.json();
  if (data.week_start !== week || !data.responses?.length) { console.error(`${slug} 에 ${week} 주 답이 없습니다(받은 주 ${data.week_start ?? "없음"}).`); process.exit(1); }
  out.push({ slug, data });
  console.log(slug, data.week_start, "답", data.responses.length, "남은 호출", r.headers.get("x-quota-day-remaining") ?? r.headers.get("x-quota-remaining") ?? "모름");
  await new Promise((x) => setTimeout(x, 3500));
}
fs.mkdirSync("data/raw", { recursive: true });
fs.writeFileSync(file, JSON.stringify(out));
console.log("저장", file);
