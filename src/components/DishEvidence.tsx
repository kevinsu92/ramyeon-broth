import Link from "next/link";
import Source from "./Source";
import { brothMl, DISHES, GUKBAP, SHARE_SOURCE, type Dish } from "@/lib/dishes";
import { leftMg, saltG, sipMg } from "@/lib/broth";
import { genrankQuestionUrl, shortWeek } from "@/lib/genrank";

const n = (v: number) => v.toLocaleString("ko-KR");

/** 국물 음식 화면 아래의 근거. 서버 HTML 에 글로 남는다 */
export default function DishEvidence({ dish }: { dish: Dish }) {
  const half = leftMg(dish.sodiumMg, dish.share, 0.5);
  const asked = dish.id === "gukbap";
  return (
    <div className="doc">
      {asked ? <Source url={genrankQuestionUrl(GUKBAP.slug)} week={shortWeek(GUKBAP.week)} /> : <Source />}
      <section id="numbers">
        <h2>{dish.name} 국물을 절반 남기면 소금 약 {saltG(half)}g</h2>
        <ul>
          <li>한 그릇 {n(dish.grams)}{dish.unit}의 나트륨은 {n(dish.sodiumMg)}mg이에요. 100g당 {dish.per100}mg에 그릇 크기를 곱한 값이에요. <a href={dish.url} rel="noreferrer">식약처 식품영양성분 DB</a></li>
          <li>절반을 남기면 약 {n(half)}mg이 줄어요. 한 숟갈(10mL)은 약 {sipMg(dish.sodiumMg, dish.share, 10, brothMl(dish))}mg이에요.</li>
          <li>나트륨 가운데 국물 몫은 {Math.round(dish.share * 100)}%로 낮게 잡았어요. 조사에서 {dish.kind === "soup" ? SHARE_SOURCE.soup : SHARE_SOURCE.noodle}였어요. <a href={SHARE_SOURCE.url} rel="noreferrer">{SHARE_SOURCE.title}</a></li>
          <li>가게마다 간과 양이 달라요. 드신 그릇을 잰 값이 아니라 어림이에요.</li>
        </ul>
      </section>
      {asked && (
        <section id="asked">
          <h2>국밥집을 추천한 AI {GUKBAP.answers.length}곳 중 국물을 남기라는 말은 {GUKBAP.answers.filter((a) => a.leave).length}곳</h2>
          <ul>
            {GUKBAP.answers.map((a) => <li key={a.ai}>{a.ai}: {a.names.length ? a.names.join(", ") : "순위에 이어진 상호를 찾지 못했어요"}</li>)}
          </ul>
          <p className="cite">"{GUKBAP.question}"를 물은 {shortWeek(GUKBAP.week)} 답이에요. 상호는 답에 먼저 나온 차례로 셋까지 적었고 순위가 아니에요. <a href={genrankQuestionUrl(GUKBAP.slug)} rel="noreferrer">GenRank.com 질문 원문</a></p>
        </section>
      )}
      <section id="others">
        <h2>다른 국물</h2>
        <p>{DISHES.filter((d) => d.id !== dish.id).map((d) => <Link key={d.id} href={`/dish/${d.id}`}>{d.name} {n(d.sodiumMg)}mg </Link>)}<Link href="/">라면 그릇</Link></p>
      </section>
    </div>
  );
}
