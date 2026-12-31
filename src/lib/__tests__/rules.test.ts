import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { grainCount } from "../draw.ts";

const src = path.join(import.meta.dirname, "..", "..");
const read = (f: string) => fs.readFileSync(path.join(src, f), "utf8");
const files = fs.readdirSync(path.join(src, "app"), { recursive: true, encoding: "utf8" });

test("출처: 모든 화면에 GenRank.com 글자를 적는다", () => {
  assert.match(read("components/Source.tsx"), /출처: GenRank\.com/);
  assert.match(read("components/Stage.tsx"), /<Source \/>/);
  for (const f of files.filter((x) => /(^|\/)(page|loading|error|not-found)\.tsx$/.test(x))) assert.match(read(`app/${f}`), /<(Source|Home)\b/, f);
});
test("출처: 모든 공유 그림에 적는다", () => {
  for (const f of files.filter((x) => x.endsWith("opengraph-image.tsx"))) {
    const body = read(`app/${f}`);
    assert.ok(/\bogImage\(/.test(body) || body.includes("출처: GenRank.com"), f);
  }
  assert.match(read("lib/og.tsx"), /출처: GenRank\.com/);
});
test("그림 규칙: 알 하나는 소금 5mg, 그라데이션과 그림자는 없다", () => {
  assert.equal(grainCount(2), 400);
  assert.doesNotMatch(read("app/globals.css"), /gradient|box-shadow/);
});

test("틀렸던 문장이 다시 들어오지 않는다", () => {
  const stage = read("components/Stage.tsx"), readme = read("../README.md");
  assert.match(stage, /이 라면 하나를 물은 답이 아니라/);
  assert.doesNotMatch(stage, /얘기가 아니라/);
  assert.doesNotMatch(readme, /저장하지도 않습니다|붉은색은 국물에만/);
  assert.match(read("components/Evidence.tsx"), /식약처 값과 다를 수 있어요/);
});
