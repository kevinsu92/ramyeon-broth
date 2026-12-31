// next 가 정적 내보내기에서 확장자 없이 쓰는 공유 그림에 .png 를 붙인다. GitHub Pages 는 확장자로 형식을 정한다.
import { readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = new URL("../out/", import.meta.url).pathname;
const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name));
let images = 0;
for (const file of files) {
  if (file.endsWith("/opengraph-image")) { renameSync(file, `${file}.png`); images++; }
  else if (/\.(html|txt)$/.test(file)) {
    const text = readFileSync(file, "utf8"), fixed = text.replaceAll("/opengraph-image?", "/opengraph-image.png?");
    if (fixed !== text) writeFileSync(file, fixed);
  }
}
if (!images) throw new Error("공유 그림을 찾지 못했습니다.");
console.log(`공유 그림 ${images}장에 .png 를 붙였습니다.`);
