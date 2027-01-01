import Evidence from "./Evidence";
import Stage, { type Bowlful, type Choice, type Proof } from "./Stage";
import { dayText, genrankQuestionUrl, shortWeek } from "@/lib/genrank";
import { DAILY_MG, findRamen, keptWeeks, latestWeeks, loadWeeks, ordered, otherBowl, piecesOf, proofOf, sameSalt, shareOf, swapOf } from "@/lib/ramen";

export default async function Home({ id }: { id: string }) {
  const data = await loadWeeks();
  const items: Choice[] = ordered(data).map(({ r, count }) => {
    const bowl = piecesOf(r, data);
    return { id: r.id, name: r.name, sodiumMg: r.sodiumMg, soup: r.soup, ask: bowl?.ask ?? null, mg: bowl?.mg ?? null, swap: swapOf(r, data), calls: count, url: bowl ? genrankQuestionUrl(bowl.slug) : null, ...shareOf(r) };
  });
  const p = proofOf(findRamen(id)!, data);
  const saidIn = (slug: string) => latestWeeks(data).find((w) => w.slug === slug)?.answers.filter((a) => a.leave).length ?? 0;
  const found = id === "shin" ? sameSalt(data) : null;
  const same = found && { hit: found.hit, total: found.total, span: found.span, kcal: found.base.kcal, lowKcal: found.dry.kcal, mg: found.base.sodiumMg };
  const proof: Proof = { line: p.line, url: genrankQuestionUrl(p.slug), week: shortWeek(data.latest) + (data.note ? " (저장해 둔 값)" : ""), got: data.fetched ? `, ${dayText(data.fetched)} API 수신` : "", leave: { diet: saidIn("food-instant-best-diet-meal"), spicy: saidIn("food-instant-best-spicy-ramen") }, same };
  const inBowl = piecesOf(findRamen(id)!, data);
  const bowlful: Bowlful | null = inBowl && { ...inBowl, other: otherBowl(inBowl.slug, data) };
  const weekly = keptWeeks(data).filter((w) => w.length).map((w) => ({ now: w.at(-1)!, before: w.at(-2) ?? null }));
  return (
    <main>
      <Stage key={id} items={items} id={id} daily={DAILY_MG} proof={proof} bowlful={bowlful} weekly={weekly} />
      <Evidence ramen={findRamen(id)!} data={data} />
    </main>
  );
}
