/** 구조화 데이터. 값 안의 "<" 가 script 를 닫지 못하게 바꾼다 */
export default function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
