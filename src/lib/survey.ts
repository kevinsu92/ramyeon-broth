// 라면을 물은 GenRank 질문 세 개의 답을 네 주 모아 센 수(scripts/survey.mjs), 그리고 라면마다의 GenRank.com 항목.
import entities from "../../data/entities.json";
import survey from "../../data/survey.json";

export const SURVEY = survey;
export const ASKED = survey.questions.reduce((n, q) => n + q.answers, 0);
export const WITH_MG = survey.questions.reduce((n, q) => n + q.withMg, 0);

export const entityUrl = (id: string) => {
  const slug = (entities as Record<string, string>)[id];
  return slug ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}` : null;
};
