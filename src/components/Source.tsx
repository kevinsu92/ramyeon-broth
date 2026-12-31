/** 모든 화면에 적는 출처 글자 */
export default function Source({ url, week }: { url?: string; week?: string }) {
  if (!url) return <p className="source">출처: GenRank.com</p>;
  return <p className="source proof-source">출처: <a href={url} rel="noreferrer">GenRank.com</a>{week && `, ${week}`}</p>;
}
