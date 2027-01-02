import { C, dryBowl, grainsOf } from "./draw.ts";
import { ASKED, SURVEY, WITH_MG } from "./survey";

// 가족에게 보내는 그림 한 장(1080×1350, 세로 4:5). 두고 간 만큼의 소금이 마른 그릇에 남은 모습이라 글을 안 읽어도 보입니다
export function bowlCard(name: string, hal: number, saltGrams: number): File | null {
  const el = document.createElement("canvas");
  el.width = 1080;
  el.height = 1350;
  const x = el.getContext("2d");
  if (!x) return null;
  x.fillStyle = C.night;
  x.fillRect(0, 0, 1080, 1350);
  x.textAlign = "center";
  const text = (s: string, y: number, size: number, weight: number, color: string = C.salt) => {
    x.font = `${weight} ${size}px 'Pretendard Variable', system-ui, sans-serif`;
    x.fillStyle = color;
    x.fillText(s, 540, y);
  };
  text(name, 150, 48, 600);
  text(`국물 ${hal > 9 ? "전부" : `${hal}할`} 두고 왔어.`, 260, 82, 800);
  dryBowl(x, 540, 640, 300, grainsOf(saltGrams, 300, 2.2), 2.2);
  text(`안 마신 소금 약 ${saltGrams}g`, 1040, 60, 800, C.onBroth);
  // GenRank 에서 나온 사실은 이 두 줄이고, 소금 값은 식약처 나트륨에서 계산한 것이라 출처를 나눠 적는다
  text(`나트륨은 안 묻고 라면 추천만 물은 답 ${ASKED}개 중`, 1130, 40, 600);
  text(`${ASKED - WITH_MG}개는 나트륨이 몇 mg인지 안 적었어`, 1185, 40, 600);
  text(`출처: GenRank.com ${SURVEY.from.slice(5).replace("-", ".")}~${SURVEY.to.slice(5).replace("-", ".")} 측정 주`, 1260, 30, 400, C.saltShade);
  text("나트륨: 식품의약품안전처 식품영양성분 DB", 1305, 30, 400, C.saltShade);
  const url = el.toDataURL("image/png");
  const bin = atob(url.slice(url.indexOf(",") + 1));
  return new File([Uint8Array.from(bin, (c) => c.charCodeAt(0))], "bowl.png", { type: "image/png" });
}
