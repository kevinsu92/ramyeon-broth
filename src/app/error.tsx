"use client";
import Source from "@/components/Source";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="doc page">
      <Source />
      <h1>그릇을 못 가져왔어요</h1>
      <p>잠시 뒤에 다시 눌러 주세요.</p>
      <button type="button" className="second" onClick={reset}>다시 시도</button>
    </main>
  );
}
