/** 속 화면 맨 위의 띠. 타일 벽과 기운 국물. empty 면 빈 그릇 하나 */
export default function Kitchen({ empty = false }: { empty?: boolean }) {
  return (
    <svg className="band" viewBox="0 0 430 64" preserveAspectRatio={empty ? "xMidYMid slice" : "none"} height="64" aria-hidden="true">
      <rect width="430" height="64" fill="#dbe2da" />
      {empty ? (
        <circle cx="215" cy="32" r="22" fill="#eff1ea" stroke="#8fa096" strokeWidth="5" />
      ) : (
        <>
          <path d="M0 52L430 20V64H0Z" fill="#b93816" />
          <path d="M0 52L430 20" stroke="#ef8a3a" strokeWidth="4" />
        </>
      )}
    </svg>
  );
}
