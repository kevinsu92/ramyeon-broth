import Link from "next/link";
import { ASK, BROTH, CHECKED_ON, DAILY_MG, FACTS, bags, calls, dietTotals, keptWeeks, latestWeeks, piecesOf, shareOf, swapOf, type Data, type Ramen } from "@/lib/ramen";
import { countWord, shortName } from "@/lib/words";
import { weekText } from "@/lib/weekly";
import Source from "./Source";
import { fetchedText, formatWeek, genrankQuestionUrl, shortWeek } from "@/lib/genrank";

const n = (v: number) => v.toLocaleString("ko-KR");

/** 첫 화면 아래의 근거. 서버 HTML 에 글로 남는다 */
export default function Evidence({ ramen, data }: { ramen: Ramen; data: Data }) {
  const called = calls(ramen, data);
  const { share, guess } = shareOf(ramen);
  const total = dietTotals(data);
  const { hot, light } = bags(data);
  const swap = hot.includes(ramen) ? swapOf(ramen, data) : null;
  const span = `${shortWeek(total.from)}부터 ${shortWeek(total.to)}까지 ${countWord(total.weeks)} 주`;
  const kca = BROTH.measurements;
  const inBowl = piecesOf(ramen, data);
  return (
    <div className="doc">
      <Source />
      <h2>{ramen.name}, 어느 AI가 불렀을까</h2>
      {called.length ? (
        <ul>{called.map((c) => <li key={c.slug}><Link href={`/q/${c.slug}`}>“{c.text}”</Link>라고 물으니 AI {c.of}곳 중 {c.ais.length}곳이 불렀어요: {c.ais.map(shortName).join(", ")}. <a href={genrankQuestionUrl(c.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[c.slug]}</a>, {shortWeek(c.week)} 측정</li>)}</ul>
      ) : (
        <p>{shortWeek(data.latest)}에는 두 질문 어느 답에도 이 라면이 없었어요.</p>
      )}
      <p>부른 AI 수는 답에 제품 이름이 그대로 적힌 경우만 셌어요. “컵누들”처럼 맛을 안 밝힌 이름은 넣지 않았어요.</p>
      <p>{span} 동안 저칼로리 라면을 물은 답 {total.answers}개 가운데 {total.kcal === total.answers ? "모두가" : `${total.kcal}개가`} 열량을 수로 적었고, 나트륨을 mg으로 적은 답은 {total.withMg}개예요. AI 답에 적힌 나트륨 수는 이 화면에서 쓰는 식약처 값과 다를 수 있어요.</p>
      {light.length > 0 && <p>화면에서 견주는 국물 있는 저칼로리 봉지라면 {light.length}개는 {light.map((r) => r.name).join(", ")}이에요. 같은 {countWord(total.weeks)} 주의 답에 나왔고 식약처 값을 확인한 것만 셌어요. 컵라면과 볶음면은 넣지 않았어요.{swap && ` ${ramen.name}에서 이 ${light.length}개 중 하나로 바꾸면 ${swap.less ? `나트륨은 많아야 ${n(swap.less)}mg 줄어요` : "나트륨은 줄지 않아요"}.`}</p>}
      {light.some((r) => r.id === "hururuk") && <p>후루룩칼국수의 값은 식약처에 2019년 줄 하나뿐이라 지금 포장과 다를 수 있어요. 바꿔서 줄어드는 나트륨의 가장 큰 수는 이 값에서 나와요.</p>}

      {FACTS.filter((f) => f.products.includes(ramen.id)).map((f) => <p key={f.id}><b>{f.line}</b> {f.decision}<small>{f.basis}{f.id === "dry-broth" && ". 시험값이라 식약처 값으로 센 위의 수와 조금 달라요"}</small></p>)}

      <h2>국물이나 스프를 덜 먹으라고 한 AI</h2>
      <ul>
        {latestWeeks(data).map((w) => {
          const said = w.answers.filter((a) => a.leave).map((a) => shortName(a.ai) + ((a as { worry?: boolean }).worry ? "(매운 것이 걱정될 때의 방법)" : ""));
          const silent = w.answers.filter((a) => !a.leave).map((a) => shortName(a.ai));
          return <li key={w.slug}>“{w.text}”라고 물었을 때는 AI {w.answers.length}곳 중 {said.length}곳이 적었어요{said.length > 0 && `: ${said.join(", ")}`}.{said.length > 0 && silent.length > 0 && silent.length < said.length && ` 남기란 말이 없던 곳은 ${silent.join(", ")}이에요.`} <a href={genrankQuestionUrl(w.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[w.slug]}</a>, {formatWeek(w.week)} 측정. <Link href={`/q/${w.slug}`}>라면 고르기</Link></li>;
        })}
      </ul>
      {inBowl && !inBowl.overlap && inBowl.pieces.some((p) => p.leave) && <p>{inBowl.ask}을 물은 답에서 국물을 덜 먹으라고 한 AI는 이 라면({ramen.name})을 꼽지 않았어요.</p>}
      <p>덜 먹으라는 말은 답의 문장에서 규칙으로 골랐고 {latestWeeks(data).some((w) => w.auto) ? "이번에 새로 읽은 주는 아직 사람이 읽어 확인하지 않았어요." : "걸린 문장은 하나씩 읽어 확인했어요."} 매운 라면 질문은 추천만 물었을 뿐 국물을 남길지는 묻지 않았어요. 모두 그날 받은 답이라 다시 물으면 달라질 수 있어요.</p>

      <h2>주마다 바뀌는 그릇</h2>
      <p>GenRank.com은 같은 질문을 매주 다시 묻고, 절반을 따른 그릇에 남는 AI도 바뀌곤 해요.</p>
      <ul>{keptWeeks(data).filter((w) => w.length > 1).map((w) => <li key={w[0].ask}>{w[0].ask}: {w.map((k) => `${shortWeek(k.week)}에는 ${weekText(k)}`).join(", ")}. <a href={genrankQuestionUrl(Object.keys(ASK).find((s) => ASK[s] === w[0].ask)!)} rel="noreferrer">GenRank.com 질문 원문: {w[0].ask}</a></li>)}</ul>

      <details>
        <summary>{ramen.name}의 나트륨 값과 이 화면의 한계</summary>
      <p>
        {ramen.name} 한 개의 나트륨 {n(ramen.sodiumMg)}mg은 <a href={ramen.label.url} rel="noreferrer">식약처 식품영양성분 DB</a> 값이에요(기준 {ramen.label.asOf}, 확인 {CHECKED_ON}).
        {ramen.tested && <> <a href={ramen.tested.url} rel="noreferrer">한국소비자원 시험</a>({ramen.tested.publishedOn}{ramen.tested.url.includes("156788558") && ", 붙임 보도자료 12쪽"})에서는 {n(ramen.tested.sodiumMg)}mg이었어요.</>}
        {ramen.tested?.url.includes("156788558") && " 소비자원은 시험한 12개 제품의 영양정보 표시가 모두 기준에 맞았다고 밝혔어요."}
        {" "}하루 기준은 {n(DAILY_MG)}mg이에요.
      </p>
      {ramen.soup && (
        <p>
          {guess ? `컵라면은 잰 값을 찾지 못해서 2013년 논문이 대학 학생식당 라면을 잰 ${Math.round(share * 100)}%를 빌려 어림했어요.` : `국물에 든 몫은 약 ${Math.round(share * 100)}%예요.`}
          {ramen.brothShare?.basis === "shinGunmyun" && " 2019년에 잰 값이라 지금 파는 제품과는 다를 수 있어요."}
          {" "}<a href={kca[0].url} rel="noreferrer">2019년 소비자원 시험</a>과 <a href={kca[2].url} rel="noreferrer">2013년 학술지 조사</a>를 보면 시험마다 값이 달라요.
          화면의 국물은 흉내라서 실제로 두고 간 양은 재지 않아요. 소금 g은 나트륨을 모두 소금으로 친 값이고 마른 그릇도 그림이에요.
        </p>
      )}
      <p>실제 포장과 제조사 홈페이지는 보지 않았어요. 나트륨을 제한하라는 말을 들었다면 의사의 말을 따르세요.</p>
      </details>

      {data.note && <p role="status">{data.note} 지금은 {formatWeek(data.latest)} 값이에요.</p>}
      {data.fetched && <p role="status">AI의 답은 {fetchedText(data.fetched)}에 GenRank API에서 받았어요.</p>}
      <p><Link href="/new">새로 불린 라면 보기</Link></p>
    </div>
  );
}
