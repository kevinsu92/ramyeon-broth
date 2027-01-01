// GitHub Pages 판 빌드. GENRANK_API_KEY 가 있으면 두 질문을 한 번씩 불러 뽑은 값만 next build 에 넘긴다.
// 키는 next build 에 넘기지 않고, 로그에 적지 않고, out/ 에 남으면 빌드를 실패시킨다. 답 원문은 어디에도 저장하지 않는다.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { QUESTIONS, toAsked } from "../src/lib/picks.ts";
import { findKey } from "./leak.mjs";

const root = new URL("..", import.meta.url).pathname;
const key = process.env.GENRANK_API_KEY?.trim();
const override = process.env.GENRANK_API_BASE;
const api = override && /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(override) ? override : "https://www.genrank.com/api/v2";

/** 실패하면 다시 시도하지 않고 저장해 둔 값으로 만든다 */
async function read() {
  if (!key) return console.log("GENRANK_API_KEY 가 없어 저장해 둔 값으로 만듭니다."), null;
  const weeks = [];
  for (const slug of QUESTIONS) {
    try {
      const res = await fetch(`${api}/questions/${slug}/results?language=ko`, { headers: { authorization: `Bearer ${key}`, accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) return console.log(`::warning::GenRank ${res.status} (${slug}). 저장해 둔 값으로 만듭니다.`), null;
      weeks.push(toAsked(await res.json()));
    } catch (e) {
      return console.log(`::warning::GenRank 를 읽지 못했습니다 (${e?.name ?? "오류"}). 저장해 둔 값으로 만듭니다.`), null;
    }
  }
  console.log(`GenRank API 에서 ${weeks.map((w) => `${w.week} 답 ${w.answers.length}개`).join(", ")} 를 받았습니다.`);
  return JSON.stringify({ at: new Date().toISOString(), weeks });
}

const live = await read();
const env = { ...process.env, PAGES: "1" };
delete env.GENRANK_API_KEY;
delete env.LIVE_WEEKS;
if (live) env.LIVE_WEEKS = live;
rmSync(`${root}out`, { recursive: true, force: true });
// 앞선 빌드에서 만든 화면이 섞이지 않게 처음부터 만든다
rmSync(`${root}.next`, { recursive: true, force: true });
for (const args of [["node_modules/next/dist/bin/next", "build"], ["scripts/pages-fix.mjs"]]) {
  const { status } = spawnSync(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}
const leaked = findKey(`${root}out`, key);
if (leaked.length) {
  rmSync(`${root}out`, { recursive: true, force: true });
  console.error(`::error::out/ 의 파일 ${leaked.length}개에 키 모양 글자가 있어 지웠습니다.`);
  process.exit(1);
}
console.log("out/ 에 키가 남지 않은 것을 확인했습니다.");
