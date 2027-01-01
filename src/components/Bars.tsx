const n = (v: number) => v.toLocaleString("ko-KR");

/** 글 대신 막대 둘: 국물을 두고 간 양과 라면을 바꿔서 줄어드는 양 */
export default function Bars({ left, swap, labels = ["국물 두고 가기", "라면 바꾸기"] }: { left: number; swap: number; labels?: [string, string] }) {
  return (
    <div className="bars" aria-hidden="true">
      {([[labels[0], left], [labels[1], swap]] as const).map(([what, mg]) => (
        <div key={what}><span>{what}</span><i><b style={{ width: `${Math.max(1, (mg / left) * 100)}%` }} /></i><em>{n(mg)}mg</em></div>
      ))}
    </div>
  );
}
