// 라면을 물은 질문 세 개의 네 주 답을 받아 "나트륨이 몇 mg인지 적은 답"을 센다. 답 원문은 저장하지 않고 수만 data/survey.json 에 쓴다.
// 사용: GENRANK_API_KEY=... node scripts/survey.mjs 2026-12-06 2026-12-13 2026-12-20 2026-12-27
import fs from "node:fs";
import { saysBoil, saysMg } from "../src/lib/picks.ts";

const key = process.env.GENRANK_API_KEY;
const weeks = process.argv.slice(2).sort();
if (!key || !weeks.length) throw new Error("GENRANK_API_KEY 와 측정 주를 주세요");
const questions = [];
for (const slug of ["food-instant-best-spicy-ramen", "food-instant-best-diet-meal", "instant-noodles-ready-meals-ko"]) {
  let text = "", answers = 0, withMg = 0, boil = 0;
  for (const week of weeks) {
    const res = await fetch(`https://www.genrank.com/api/v2/questions/${slug}/results?language=ko&week=${week}`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`GenRank ${res.status} (${slug} ${week})`);
    const data = await res.json();
    const ok = data.responses.filter((r) => r.status === "ok");
    text = data.question.text;
    answers += ok.length;
    withMg += ok.filter((r) => saysMg(r.response_text ?? "")).length;
    boil += ok.filter((r) => saysBoil(r.response_text ?? "")).length;
    await new Promise((done) => setTimeout(done, 3500));
  }
  questions.push({ slug, text, answers, withMg, boil });
}
fs.writeFileSync("data/survey.json", JSON.stringify({ from: weeks[0], to: weeks.at(-1), questions }, null, 1) + "\n");
console.log(questions);
