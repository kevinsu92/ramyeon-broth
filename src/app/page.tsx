import Home from "@/components/Home";
import JsonLd from "@/components/JsonLd";
import { website } from "@/lib/geo";
import { siteUrl } from "@/lib/site";
import { DEFAULT_ID } from "@/lib/ramen";

export const revalidate = 21600;
export const metadata = { alternates: { canonical: "/" }, openGraph: { siteName: "라면 국물 두고 가", locale: "ko_KR", type: "website", url: "/" } };

export default async function Page() {
  return (
    <>
      <JsonLd data={website(await siteUrl())} />
      <Home id={DEFAULT_ID} />
    </>
  );
}
