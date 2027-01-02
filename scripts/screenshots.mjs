// README 의 화면 그림을 다시 찍는다: BASE_URL=http://localhost:3000 node scripts/screenshots.mjs
// 배포 뒤에는 BASE_URL 에 배포 주소를 넣으면 그 화면이 찍힌다
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = new URL("../public/screenshots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const shot = async (name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}${name}.png` });
};
const click = (name) => page.getByRole("button", { name }).click();
const pour = async (times) => {
  await click(/눌러서 따르기/);
  for (let i = 0; i < times; i++) await click("조금 더 따르기");
};

await page.goto(BASE + "/", { waitUntil: "networkidle" });
// 처음 3초의 미리 보기가 끝난 뒤에 찍는다
await page.waitForTimeout(3500);
await shot("first");
// 손가락으로 옆으로 민 채, 손을 떼기 전에 찍는다
await page.mouse.move(120, 640);
await page.mouse.down();
for (let x = 130; x <= 200; x += 10) {
  await page.mouse.move(x, 640);
  await page.waitForTimeout(60);
}
await shot("tilt");
await page.mouse.up();
await page.goto(`${BASE}/ramen/shin`, { waitUntil: "networkidle" });
await pour(4);
await page.waitForTimeout(800);
await click("여기까지 두고 가기");
await shot("one-left");
await page.evaluate(() => localStorage.setItem("broth-bowls", JSON.stringify([{ at: Date.now() - 36 * 3600e3, id: "shin", remain: 0.4, salt: 1.9 }])));
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await shot("morning");
// 열고 1초 남짓, 조각이 밀려 나가는 중. 매운 라면 그릇이라 여러 곳이 나간다
// 앞에서 남긴 기록이 보이지 않게 새 창에서 찍는다
const fresh = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const early = await fresh.newPage();
await early.goto(`${BASE}/ramen/shin`, { waitUntil: "load" });
await early.waitForTimeout(1150);
await early.screenshot({ path: `${OUT}peek.png` });
// 답장을 열고 짠
await early.goto("about:blank");
await early.goto(`${BASE}/#r=shin&l=60&w=mom&a=shin-gunmyun&m=40`, { waitUntil: "networkidle" });
await early.getByRole("button", { name: "짠 하기" }).click();
await early.waitForTimeout(2500);
await early.screenshot({ path: `${OUT}clink.png` });
// 면을 건져 올리는 순간과 밥을 뜨는 순간
for (const [path, name, ms, file] of [["/ramen/shin", "면 먹기", 780, "noodle"], ["/dish/gukbap", "밥 먹기", 780, "rice"]]) {
  await early.goto(BASE + path, { waitUntil: "networkidle" });
  await early.getByRole("button", { name }).click();
  await early.waitForTimeout(ms);
  await early.screenshot({ path: `${OUT}${file}.png` });
}
await browser.close();
console.log("public/screenshots 에 여덟 장을 저장했습니다.");
