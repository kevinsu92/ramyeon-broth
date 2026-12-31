import Source from "@/components/Source";
import Kitchen from "@/components/Kitchen";
import Link from "next/link";

export const metadata = { title: "없는 그릇" };

export default function NotFound() {
  return (
    <main className="doc page">
      <Kitchen empty />
      <Source />
      <h1>그 그릇은 없어요</h1>
      <p><Link href="/">첫 화면으로</Link></p>
    </main>
  );
}
