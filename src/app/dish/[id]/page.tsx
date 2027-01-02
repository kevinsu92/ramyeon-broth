import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Home from "@/components/Home";
import JsonLd from "@/components/JsonLd";
import { breadcrumb } from "@/lib/geo";
import { siteUrl } from "@/lib/site";
import { DISHES, findDish } from "@/lib/dishes";

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => DISHES.map((d) => ({ id: d.id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = findDish((await params).id);
  if (!d) return {};
  return { title: `${d.name} 국물 나트륨`, description: `${d.name} 한 그릇의 나트륨은 약 ${d.sodiumMg.toLocaleString("ko-KR")}mg. 국물을 떠먹고, 기울여 두고 가면 얼마나 줄어드는지 보세요.`, alternates: { canonical: `/dish/${d.id}` }, openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website", url: `/dish/${d.id}` } };
}

export default async function Page({ params }: Props) {
  const d = findDish((await params).id);
  if (!d) notFound();
  return (
    <>
      <JsonLd data={breadcrumb(await siteUrl(), d.name, `/dish/${d.id}`)} />
      <Home id={d.id} />
    </>
  );
}
