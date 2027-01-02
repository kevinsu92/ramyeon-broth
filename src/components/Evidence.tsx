import Link from "next/link";
import { ASK, BROTH, CHECKED_ON, DAILY_MG, FACTS, bags, calls, dietTotals, latestWeeks, piecesOf, sameSalt, shareOf, swapOf, type Data, type Ramen } from "@/lib/ramen";
import { countWord, shortName } from "@/lib/words";
import { leftMg, saltG } from "@/lib/broth";
import { QUESTIONS } from "@/lib/picks";
import Source from "./Source";
import { DISHES } from "@/lib/dishes";
import Twins from "./Twins";
import Bars from "./Bars";
import { ASKED, CATEGORY_URL, SURVEY, WITH_MG, BOIL, entityUrl } from "@/lib/survey";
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
  const half = ramen.soup ? leftMg(ramen.sodiumMg, share, 0.5) : 0;
  const trend = QUESTIONS.map((slug) => {
    const weeks = data.weeks.filter((w) => w.slug === slug).sort((a, b) => a.week.localeCompare(b.week));
    return { slug, weeks, ais: [...new Set(weeks.flatMap((w) => w.answers.map((a) => a.ai)))] };
  }).filter((q) => q.weeks.length > 1);
  const saidIn = (slug: string) => latestWeeks(data).find((w) => w.slug === slug)?.answers.filter((a) => a.leave).length ?? 0;
  const same = ramen.id === "shin" || ramen.id === "shin-gunmyun" ? sameSalt(data) : null;
  const twins = same && [same.base, same.dry].map((r) => ({ id: r.id, name: r.name, kcal: r.kcal, salt: saltG(r.sodiumMg), half: leftMg(r.sodiumMg, shareOf(r).share, 0.5) }));
  return (
    <div className="doc">
      <Source />
      <section id="survey">
        <h2>나트륨은 묻지 않고 라면 추천을 물은 답 {ASKED}개 중, 몇 mg인지 적은 답은 {WITH_MG}개</h2>
        <div className="tally" aria-hidden="true">{Array.from({ length: ASKED }, (_, i) => <i key={i} className={i < WITH_MG ? "on" : undefined} />)}</div>
        <ul className="asked">
          {SURVEY.questions.map((q) => <li key={q.slug}><a href={genrankQuestionUrl(q.slug)} rel="noreferrer">GenRank.com 질문 원문: {q.text}</a><b>{q.withMg}<small>/{q.answers}개</small></b></li>)}
        </ul>
        <p className="cite">{shortWeek(SURVEY.from)}부터 {shortWeek(SURVEY.to)}까지 측정. 저칼로리 라면 답 {total.answers}개 가운데 {total.kcal}개는 열량을 수로 적었어요.</p>
        <a className="brand" href={CATEGORY_URL} rel="noreferrer">GenRank.com 라면 및 간편식 순위</a>
        {entityUrl(ramen.id) && <a className="brand" href={entityUrl(ramen.id)!} rel="noreferrer">GenRank.com의 {ramen.name} 페이지</a>}
      </section>
      <section id="dishes">
        <h2>라면 말고 다른 국물도 두고 갈 수 있어요</h2>
        <p>{DISHES.map((d) => <Link key={d.id} href={`/dish/${d.id}`}>{d.name} {n(d.sodiumMg)}mg </Link>)}</p>
        <p className="cite">한 그릇 기준 식약처 식품영양성분 DB 값이에요.</p>
      </section>
      {same && twins && (
        <section id="same"><details className="fold">
          <summary><h2>저칼로리라던 라면도 말리면 소금은 같아요</h2></summary>
          <Twins pair={twins} />
          <p className="cite">저칼로리 라면을 물은 답 {same.total}개 중 {same.hit}개가 신라면건면을 불렀어요. 열량을 물은 답이라 틀린 답은 아니에요. <a href={genrankQuestionUrl("food-instant-best-diet-meal")} rel="noreferrer">GenRank.com 질문 원문: 저칼로리 라면</a> {same.span} 측정, 나트륨과 열량은 <a href={ramen.label.url} rel="noreferrer">식약처 식품영양성분 DB</a> 값. 국물 몫은 어림이에요.</p>
        </details></section>
      )}
      {ramen.soup && (
        <section id="next"><details className="fold">
          <summary><h2>남은 국물은 지금 버리면 끝이에요</h2></summary>
          <ul className="next">
            <li><b>지금 손으로</b> 폰을 기울이면 국물이 흘러 나가고, 라면 식히듯 후 불면 국물에 녹은 소금이 몇 g인지 드러나요.</li>
            <li><b>내일 아침</b> 아침 8시 달력 일정을 만들면 두고 간 국물이 마른 소금 그릇으로 남아 있어요.</li>
            <li><b>다음 라면</b> 첫 화면에 지난번에 두고 간 만큼이 자국으로 남아요.</li>
            <li><b>식구에게</b> 내 그릇을 주소로 보내면, 받은 사람이 국물을 두고 갈 때 두 그릇이 짠 해요.</li>
            <li><b>옆에 있으면</b> QR을 찍고 폰 두 대를 톡 맞대요.</li>
          </ul>
        </details></section>
      )}

      {ramen.soup && (
        <section id="boil"><details className="fold">
          <summary><h2>면을 따로 삶으라는 말은 답 {ASKED}개 중 {BOIL}개였어요</h2></summary>
          <p>그마저 기름을 덜려는 말이었어요. 그런데 <a href="http://www.mdtoday.co.kr/news/articleView.html?idxno=313363" rel="noreferrer">2018년 실험을 전한 기사</a>를 보면, 면을 따로 삶아 첫 물을 버리고 끓인 라면은 국물까지 다 먹어도 나트륨이 1,890mg에서 1,645mg으로 13% 적었어요.</p>
          <p><b>다음 라면은 면을 따로 삶고, 국물은 두고 가세요.</b></p>
          <p className="cite">라면 한 종류를 잰 실험이고 원논문은 확인하지 못했어요. <a href={genrankQuestionUrl("food-instant-best-diet-meal")} rel="noreferrer">GenRank.com 질문 원문: 저칼로리 라면</a> {span} 측정</p>
        </details></section>
      )}

      <section><details className="fold">
        <summary><h2>{saidIn("food-instant-best-diet-meal") > saidIn("food-instant-best-spicy-ramen") ? "저칼로리를 물으면 AI가 국물 얘기를 더 해요" : "국물이나 스프를 덜 먹으라고 한 AI"}</h2></summary>
        {latestWeeks(data).map((w) => {
          const said = w.answers.filter((a) => a.leave).length;
          return (
            <figure key={w.slug}>
              <figcaption><Link href={`/q/${w.slug}`}>{ASK[w.slug]}</Link><b>{said}<small>/{w.answers.length}곳</small></b></figcaption>
              <ul className="chips" aria-label={`${ASK[w.slug]} 질문에서 국물이나 스프를 덜 먹으라고 한 AI`}>
                {w.answers.map((a) => <li key={a.ai} className={a.leave ? "on" : undefined}><i aria-hidden="true" />{shortName(a.ai)}<span className="sr">{a.leave ? ` 덜 먹으라고 함${(a as { worry?: boolean }).worry ? "(매운 것이 걱정될 때의 방법)" : ""}` : " 남기란 말 없음"}</span></li>)}
              </ul>
              {said > 0 && said < w.answers.length && <p className="sr">남기란 말이 없던 곳은 {w.answers.filter((a) => !a.leave).map((a) => shortName(a.ai)).join(", ")}이에요</p>}
              <p className="cite"><a href={genrankQuestionUrl(w.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[w.slug]}</a> {formatWeek(w.week)} 측정</p>
            </figure>
          );
        })}
        {inBowl && !inBowl.overlap && inBowl.pieces.some((p) => p.leave) && <p className="cite">{inBowl.ask}을 물은 답에서 덜 먹으라고 한 AI는 {ramen.name}을 꼽지 않았어요. <a href={genrankQuestionUrl(inBowl.slug)} rel="noreferrer">GenRank.com 원문</a></p>}
      </details></section>

      {swap && swap.less > 0 && half > swap.less && (
        <section><details className="fold">
          <summary><h2>라면을 바꾸는 것보다 국물을 남기는 게 커요</h2></summary>
          <Bars left={half} swap={swap.less} labels={["국물 절반 남기기", "라면 바꾸기"]} />
          <p className="sr">{ramen.name} 국물을 절반 남기면 약 {n(half)}mg, AI가 부른 저칼로리 국물 봉지라면으로 바꾸면 많아야 {n(swap.less)}mg 줄어요.</p>
          <p className="cite"><a href={genrankQuestionUrl("food-instant-best-diet-meal")} rel="noreferrer">GenRank.com 질문 원문: 저칼로리 라면</a> {span} 측정, 나트륨은 식약처 값</p>
        </details></section>
      )}

      {FACTS.filter((f) => f.products.includes(ramen.id)).map((f) => <section key={f.id} className="fact"><details className="fold"><summary><h2>{f.line}</h2></summary><p>{f.decision}</p><p className="cite"><a href={f.id === "dry-broth" ? kca[0].url : ramen.label.url} rel="noreferrer">{f.id === "dry-broth" ? "소비자원 시험 원문" : "식약처 DB 원문"}</a> {f.basis}{f.id === "dry-broth" && ". 시험값이라 식약처 값으로 센 위의 수와 조금 달라요"}</p></details></section>)}

      <details>
        <summary>AI별, 주별로 보기</summary>
      <section>
        <h2>{ramen.name}, 어느 AI가 불렀을까</h2>
        {called.length ? called.map((c) => (
          <figure key={c.slug}>
            <figcaption><Link href={`/q/${c.slug}`}>{ASK[c.slug]}</Link><b>{c.ais.length}<small>/{c.of}곳</small></b></figcaption>
            <ul className="chips">{c.ais.map((ai) => <li key={ai} className="on"><i aria-hidden="true" />{shortName(ai)}</li>)}</ul>
            <p className="cite"><a href={genrankQuestionUrl(c.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[c.slug]}</a> {shortWeek(c.week)} 측정</p>
          </figure>
        )) : <p>{shortWeek(data.latest)}에는 두 질문 어느 답에도 이 라면이 없었어요.</p>}
      </section>

      {trend.length > 0 && (
        <section>
          <h2>같은 질문인데 주마다 답이 바뀌어요</h2>
          {trend.map((q) => (
            <figure key={q.slug}>
              <figcaption><span>{ASK[q.slug]}</span></figcaption>
              <table className="weeks">
                <caption className="sr">{ASK[q.slug]} 질문에서 주마다 국물이나 스프를 덜 먹으라고 한 AI</caption>
                <thead><tr><td />{q.weeks.map((w) => <th key={w.week} scope="col">{Number(w.week.slice(5, 7))}.{Number(w.week.slice(8))}{w.auto && <span className="sr"> 사람이 읽기 전</span>}</th>)}</tr></thead>
                <tbody>{q.ais.map((ai) => <tr key={ai}><th scope="row">{shortName(ai)}</th>{q.weeks.map((w) => {
                  const a = w.answers.find((x) => x.ai === ai);
                  return <td key={w.week}><i className={a?.leave ? "on" : a ? undefined : "none"} aria-hidden="true" /><span className="sr">{a ? (a.leave ? "말함" : "안 함") : "답 없음"}</span></td>;
                })}</tr>)}</tbody>
              </table>
              <p className="cite"><a href={genrankQuestionUrl(q.slug)} rel="noreferrer">GenRank.com 질문 원문: {ASK[q.slug]}</a></p>
            </figure>
          ))}
        </section>
      )}

      </details>

      <details>
        <summary>이렇게 세었고, 이런 한계가 있어요</summary>
        <p>덜 먹으라는 말은 답의 문장에서 규칙으로 골랐고 {latestWeeks(data).some((w) => w.auto) ? "이번에 새로 읽은 주는 아직 사람이 읽어 확인하지 않았어요." : "걸린 문장은 하나씩 읽어 확인했어요."} 매운 라면 질문은 추천만 물었을 뿐 국물을 남길지는 묻지 않았어요. 모두 그날 받은 답이라 다시 물으면 달라질 수 있어요.</p>
        <p>부른 AI 수는 답에 제품 이름이 그대로 적힌 경우만 셌어요. “컵누들”처럼 맛을 안 밝힌 이름은 넣지 않았어요. AI 답에 적힌 나트륨 수는 이 화면에서 쓰는 식약처 값과 다를 수 있어요.</p>
        {light.length > 0 && <p>화면에서 견주는 국물 있는 저칼로리 봉지라면 {light.length}개는 {light.map((r) => r.name).join(", ")}이에요. 같은 {countWord(total.weeks)} 주의 답에 나왔고 식약처 값을 확인한 것만 셌어요. 컵라면과 볶음면은 넣지 않았어요.</p>}
        {light.some((r) => r.id === "hururuk") && <p>후루룩칼국수의 값은 식약처에 2019년 줄 하나뿐이라 지금 포장과 다를 수 있어요. 바꿔서 줄어드는 나트륨의 가장 큰 수는 이 값에서 나와요.</p>}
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
          {" "}<a href={kca[0].url} rel="noreferrer">2019년 소비자원 시험</a>과 <a href={kca[2].url} rel="noreferrer">2013년 학술지 조사</a>를 보면 시험마다 값이 달라요. <a href="https://www.segye.com/newsView/20261214509181" rel="noreferrer">2018년 실험을 옮긴 기사</a>에서는 끓인 뒤 국물에 54%가 있었어요. 그 값이라면 두고 가서 줄이는 양은 위의 수보다 적어요.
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
