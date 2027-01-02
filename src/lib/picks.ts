// GenRank 의 라면 질문 두 개에서 어느 AI 가 어느 라면을 불렀는지만 뽑는다. 답 원문은 저장하지도 보여 주지도 않는다.
import type { QuestionResults } from "./genrank-api.ts";

export const QUESTIONS = ["food-instant-best-spicy-ramen", "food-instant-best-diet-meal"] as const;

export interface AskedWeek {
  slug: string;
  text: string;
  week: string;
  /** 나트륨을 말한 답의 수와 몇 mg 인지까지 적은 답의 수 */
  sodium: { mentioned: number; withMg: number };
  /** 열량을 수로 적은 답의 수 */
  kcal: number;
  /** worry: 덜 먹으라는 말이 모두 "매운 것이 걱정되면"이라는 조건에 붙어 있다 */
  answers: { ai: string; names: string[]; leave: boolean; worry?: boolean }[];
  /** 걸린 문장을 사람이 아직 읽지 않은 새 주 */
  auto?: boolean;
}

// 국물이나 스프를 덜 먹으라는 말. "국물 맛", "국물을 원하면"은 걸리지 않게 동사를 함께 본다
const LEAVE = /국물[^.\n]{0,25}(남기(?!지)|남겨|줄이(?!지)|줄여|적게|버리(?!지)|반만|마시지\s*(마|말|않)|비우지\s*(마|말|않)|섭취량?\s*조절)|(스프|수프)[^.\n]{0,20}(절반|반만|2\/3|조절|적게)/;
// 덜 먹지 않아도 된다는 말, 줄이기 어렵다는 말, 스프로 맛을 맞춘다는 말은 뺀다
const NOT_LEAVE = /(조절할|조절하실|줄일|남길)\s*필요(가|는)?\s*(전혀\s*)?없|(줄이|남기|조절하)지\s*않아도|줄이기(는)?\s*어려|(풍미|맛|맵기)(을|를)\s*조절/;
// 나트륨이 아니라 매운 것이 걱정될 때의 방법으로 적은 말
const WORRY = /(자극|매운|맵)[^.\n]{0,20}(걱정|부담)/;
export const sentences = (text: string) => text.split("\n").flatMap((line) => line.replaceAll("**", "").split(/(?<=[.!?])\s/)).map((x) => x.trim()).filter(Boolean);
const isLeave = (s: string) => LEAVE.test(s) && !NOT_LEAVE.test(s);
export const leaveSentences = (text: string) => sentences(text).filter(isLeave);
export const saysLeave = (text: string) => sentences(text).some(isLeave);

// "나트륨 … (어느 제품 기준 2,080mg)"처럼 수가 뒤에 오는 문장까지 본다. 캡사이신의 mg/kg 은 거른다
const MG = /나트륨[^\n]{0,60}\d[\d,]*\s*(mg|㎎)(?!\s*\/)/;
export const saysMg = (text: string) => MG.test(text);

const leaveOf = (text: string) => {
  const found = leaveSentences(text);
  return { leave: found.length > 0, ...(found.length > 0 && found.every((s) => WORRY.test(s)) ? { worry: true } : {}) };
};

export function toAsked(r: QuestionResults): AskedWeek {
  const ok = r.responses.filter((x) => x.status === "ok");
  const text = ok.map((x) => x.response_text ?? "");
  return {
    slug: r.question.slug,
    text: r.question.text,
    week: r.week_start,
    sodium: { mentioned: text.filter((t) => t.includes("나트륨")).length, withMg: text.filter(saysMg).length },
    kcal: text.filter((t) => /kcal|㎉|킬로칼로리/i.test(t)).length,
    answers: ok.map((x) => ({ ai: r.models.find((m) => m.model_id === x.model_id)?.name ?? x.model_id, names: (x.entities ?? []).map((e) => e?.name).filter((n) => typeof n === "string"), ...leaveOf(x.response_text ?? "") })),
  };
}

/** 이 조건에 맞는 이름을 부른 AI */
export const calledIn = (week: AskedWeek, test: (name: string) => boolean) => week.answers.filter((a) => a.names.some(test)).map((a) => a.ai);

/** 면을 따로 삶아 첫 물을 버리라고 적은 답인지 */
export const saysBoil = (text: string) => /데[치쳐친칠]|면.{0,14}(따로|먼저|한 ?번).{0,14}(삶|끓)|(삶|끓)은 ?(첫 )?물.{0,10}(버|따라)/.test(text);
