// 저장해 둔 GenRank 응답에서 data/asked.json 을 만든다. 호출하지 않고 키도 읽지 않는다. 답 원문은 쓰지 않고 센 수만 남긴다.
// 사용: node scripts/picks.mjs ../app/data/raw/footnotes/week-2026-12-06.json ../app/data/raw/footnotes/week-2026-12-13.json ../app/data/raw/footnotes/questions.json data/raw/week-2026-12-27.json
import fs from "node:fs";
import { QUESTIONS, toAsked } from "../src/lib/picks.ts";

const asked = process.argv.slice(2).flatMap((file) => {
  const all = JSON.parse(fs.readFileSync(file, "utf8"));
  return QUESTIONS.map((slug) => toAsked(all.find((q) => q.slug === slug).data));
});
fs.writeFileSync("data/asked.json", JSON.stringify(asked) + "\n");
console.log(asked.map((q) => `${q.week} ${q.slug} 답 ${q.answers.length} 나트륨 ${q.sodium.mentioned}/${q.sodium.withMg}`).join("\n"));
