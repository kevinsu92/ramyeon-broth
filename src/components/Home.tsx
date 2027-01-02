import DishEvidence from "./DishEvidence";
import Evidence from "./Evidence";
import Stage, { type Bowlful, type Choice, type Proof } from "./Stage";
import { dayText, genrankQuestionUrl, shortWeek } from "@/lib/genrank";
import { brothMl, DISHES, findDish, GUKBAP } from "@/lib/dishes";
import { DAILY_MG, findRamen, keptWeeks, latestWeeks, loadWeeks, ordered, otherBowl, piecesOf, proofOf, sameSalt, shareOf, swapOf } from "@/lib/ramen";

export default async function Home({ id }: { id: string }) {
  const data = await loadWeeks();
  const items: Choice[] = ordered(data).map(({ r, count }) => {
    const bowl = piecesOf(r, data);
    return { id: r.id, name: r.name, sodiumMg: r.sodiumMg, soup: r.soup, ask: bowl?.ask ?? null, mg: bowl?.mg ?? null, swap: swapOf(r, data), calls: count, url: bowl ? genrankQuestionUrl(bowl.slug) : null, ...shareOf(r) };
  });
  const dishes: Choice[] = DISHES.map((d) => ({ id: d.id, name: d.name, sodiumMg: d.sodiumMg, share: d.share, guess: true, soup: true, ask: null, mg: null, swap: null, calls: 0, url: d.url, dish: { broth: brothMl(d), rice: d.kind === "soup" } }));
  items.push(...dishes);
  const weekly = keptWeeks(data).filter((w) => w.length).map((w) => ({ now: w.at(-1)!, before: w.at(-2) ?? null }));
  const dish = findDish(id);
  if (dish) {
    // 국밥은 AI 에게 물은 답이 있고, 나머지는 식약처 값만 보인다
    const asked = dish.id === "gukbap", leave = GUKBAP.answers.filter((a) => a.leave).length;
    const line = asked ? `"${GUKBAP.question}"에 답한 AI ${GUKBAP.answers.length}곳 중 국물을 남기라는 말은 ${leave}곳.` : `${dish.name} 한 그릇 ${dish.grams}${dish.unit}, 식약처 100g당 ${dish.per100}mg.`;
    const dishProof: Proof = { line, url: asked ? genrankQuestionUrl(GUKBAP.slug) : dish.url, week: asked ? shortWeek(GUKBAP.week) + " (저장해 둔 값)" : "", got: "", plain: !asked, listWeek: shortWeek(data.latest), leave: { diet: 0, spicy: 0 }, same: null };
    return (
      <main>
        <Stage key={id} items={items} id={id} daily={DAILY_MG} proof={dishProof} bowlful={null} weekly={weekly} />
        <DishEvidence dish={dish} />
      </main>
    );
  }
  const p = proofOf(findRamen(id)!, data);
  const saidIn = (slug: string) => latestWeeks(data).find((w) => w.slug === slug)?.answers.filter((a) => a.leave).length ?? 0;
  const found = id === "shin" ? sameSalt(data) : null;
  const same = found && { hit: found.hit, total: found.total, span: found.span, kcal: found.base.kcal, lowKcal: found.dry.kcal, mg: found.base.sodiumMg };
  const proof: Proof = { line: p.line, url: genrankQuestionUrl(p.slug), week: shortWeek(data.latest) + (data.note ? " (저장해 둔 값)" : ""), got: data.fetched ? `, ${dayText(data.fetched)} API 수신` : "", leave: { diet: saidIn("food-instant-best-diet-meal"), spicy: saidIn("food-instant-best-spicy-ramen") }, same };
  const inBowl = piecesOf(findRamen(id)!, data);
  const bowlful: Bowlful | null = inBowl && { ...inBowl, other: otherBowl(inBowl.slug, data) };
  return (
    <main>
      <Stage key={id} items={items} id={id} daily={DAILY_MG} proof={proof} bowlful={bowlful} weekly={weekly} />
      <Evidence ramen={findRamen(id)!} data={data} />
    </main>
  );
}
