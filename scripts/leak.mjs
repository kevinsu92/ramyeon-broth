// 내보낸 파일에 API 키나 키 모양의 글자가 남았는지 본다. 걸린 파일 이름만 돌려주고 값은 어디에도 적지 않는다.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function findKey(dir, key) {
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name))
    .filter((file) => { const bytes = readFileSync(file); return (!!key && bytes.includes(key)) || /grk_[A-Za-z0-9_-]{8,}/.test(bytes.toString("latin1")); });
}
