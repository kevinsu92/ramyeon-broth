import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import saved from "../../../data/asked.json" with { type: "json" };
import type { QuestionResults } from "../genrank-api.ts";
import { QUESTIONS, leaveSentences, saysLeave, saysMg } from "../picks.ts";

// GenRank.com 저장본(2026-12-06, 13, 20, 27 주)에서 규칙에 걸린 문장을 하나씩 읽고 "국물이나 스프를 덜 먹으라는 말"이 맞는지 확인했다.
// 답 원문은 저장소에 두지 않고 어느 답의 어느 문장인지만 식별자와 해시로 남긴다
const checked: { week: string; question: string; ai: string; sha256: string }[] = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "leave-checked.json"), "utf8"));
const root = path.join(import.meta.dirname, "..", "..", "..");
const app = path.join(root, "..", "app", "data", "raw", "footnotes");
const FILES = [path.join(app, "week-2026-12-06.json"), path.join(app, "week-2026-12-13.json"), path.join(app, "questions.json"), path.join(root, "data", "raw", "week-2026-12-27.json")];

test("원문이 있는 컴퓨터에서는: 걸린 문장이 사람이 읽은 문장과 똑같다", { skip: !FILES.every((f) => fs.existsSync(f)) && "저장한 답 원문이 없어 건너뜀" }, () => {
  const found = FILES.flatMap((file) =>
    JSON.parse(fs.readFileSync(file, "utf8"))
      .filter((q: { slug: string }) => (QUESTIONS as readonly string[]).includes(q.slug))
      .flatMap(({ data }: { data: QuestionResults }) =>
        data.responses.flatMap((r) =>
          leaveSentences(r.response_text ?? "").map((x) => ({
            week: data.week_start,
            question: data.question.slug,
            ai: data.models.find((m) => m.model_id === r.model_id)!.name,
            sha256: createHash("sha256").update(x).digest("hex"),
          })),
        ),
      ),
  );
  assert.deepEqual(found, checked);
});
test("확인한 문장 26개가 가리키는 답은 저장한 판정과 같다", () => {
  assert.equal(checked.length, 26);
  const said = new Set(checked.map((c) => `${c.week} ${c.question} ${c.ai}`));
  const marked = saved.flatMap((w) => w.answers.filter((a) => a.leave).map((a) => `${w.week} ${w.slug} ${a.ai}`));
  assert.deepEqual([...said].sort(), marked.sort());
});
test("덜 먹으라는 말은 걸린다(직접 지은 문장)", () => {
  for (const s of ["국물은 남기는 편이 좋아요.", "국물을 적게 드세요.", "국물 섭취를 줄여 보세요.", "스프는 반만 넣으세요.", "**수프**를 조절해 넣어요.", "국물은 마시지 않는 것이 좋아요.", "국물을 다 마시지 마세요.", "국물까지 비우지 마세요.", "국물은 버리고 면만 드세요.", "국물은 반만 드세요.", "국물 섭취량 조절.", "분말스프를 적게 넣으세요."]) assert.ok(saysLeave(s), s);
});
test("국물 맛 이야기와 반대 말은 걸리지 않는다", () => {
  for (const s of ["진한 국물 맛을 원할 때 좋습니다.", "국물은 남기지 말고 드세요.", "얼큰한 국물 라면이 당기면 골라 보세요.", "나트륨이 많은 편입니다.", "국물 양을 줄이지 않아도 됩니다.", "남은 국물에 밥을 말면 열량을 줄이기 어려워요.", "국물 맛이 진해 스프를 조절할 필요가 없어요.", "따로 든 스프로 매운맛을 조절할 수 있어요."]) assert.ok(!saysLeave(s), s);
});
test("몇 mg인지 적은 답: 수가 뒤에 와도 세고, mg/kg 은 세지 않는다(직접 지은 문장)", () => {
  for (const s of ["나트륨 1,790mg", "나트륨은 한 봉지에 하루 기준에 가까울 수 있어요(어느 제품 기준 2,080mg)."]) assert.ok(saysMg(s), s);
  for (const s of ["나트륨이 많은 편이에요.", "나트륨과 별개로 캡사이신류가 650mg/kg 들어 있어요.", "나트륨이 높아요.\n칼슘 100mg"]) assert.ok(!saysMg(s), s);
  const spicy = saved.find((w) => w.week === "2026-12-27" && w.slug === "food-instant-best-spicy-ramen")!;
  assert.deepEqual(spicy.sodium, { mentioned: 1, withMg: 1 });
});
test("화면에는 AI 를 탓하는 말이 없다", () => {
  const src = path.join(import.meta.dirname, "..", "..");
  for (const f of fs.readdirSync(src, { recursive: true, encoding: "utf8" }).filter((x) => x.endsWith(".tsx"))) assert.doesNotMatch(fs.readFileSync(path.join(src, f), "utf8"), /숨겼|빠뜨/, f);
});
