import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Home from "@/components/Home";
import JsonLd from "@/components/JsonLd";
import { breadcrumb } from "@/lib/geo";
import { siteUrl } from "@/lib/site";
import { DEFAULT_ID, RAMEN } from "@/lib/ramen";

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => RAMEN.map((r) => ({ id: r.id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = RAMEN.find((x) => x.id === id);
  if (!r) return {};
  return { title: `${r.name} 나트륨`, description: `${r.name} 한 개의 나트륨은 ${r.sodiumMg.toLocaleString("ko-KR")}mg. ${r.soup ? "국물을 두고 가면 얼마나 줄어드는지 기울여 보세요." : "국물이 없는 라면이라 따라 버릴 수 없어요."}`, alternates: { canonical: r.id === DEFAULT_ID ? "/" : `/ramen/${r.id}` }, openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website", url: `/ramen/${r.id}` } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const r = RAMEN.find((x) => x.id === id);
  if (!r) notFound();
  return (
    <>
      {id !== DEFAULT_ID && <JsonLd data={breadcrumb(await siteUrl(), r.name, `/ramen/${id}`)} />}
      <Home id={id} />
    </>
  );
}
