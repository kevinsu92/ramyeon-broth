"use client";

// 저칼로리라며 가장 많이 불린 건면과 신라면을 나란히 말린다. 나트륨이 같으면 남는 소금 그릇도 같다
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SaltBowl } from "./Bowls";

export interface Twin { id: string; name: string; kcal: number; salt: number; half: number }

export default function Twins({ pair }: { pair: Twin[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.4 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="twins" ref={box}>
      {pair.map((p) => (
        <figure key={p.id}>
          {seen ? <SaltBowl salt={p.salt} drying label={`${p.name} 한 개의 나트륨을 소금으로 치면 약 ${p.salt}g`} /> : <span className="saltbowl" />}
          <figcaption><b>{p.name}</b>{p.kcal}kcal, 소금 {p.salt}g</figcaption>
          <Link href={`/ramen/${p.id}`}>국물 절반이면 −{p.half}mg</Link>
        </figure>
      ))}
    </div>
  );
}
