const COUNT = ["영", "한", "두", "세", "네", "다섯", "여섯"];
export const countWord = (n: number) => COUNT[n] ?? String(n);

/** 조각 옆에 붙이는 짧은 이름 */
const SHORT: [RegExp, string][] = [[/^Claude/, "클로드"], [/^Gemini/, "제미나이"], [/^GPT/, "GPT"], [/Google/, "구글 AI 개요"], [/Briefing/, "네이버 브리핑"], [/Tab/, "네이버 AI 탭"]];
export const shortName = (ai: string) => SHORT.find(([re]) => re.test(ai))?.[1] ?? ai;
