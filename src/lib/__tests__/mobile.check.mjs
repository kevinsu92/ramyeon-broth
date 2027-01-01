// 설치된 Chrome 으로 320×568, 375×667, 390×844 에서 따르기, 아침, 보내기, 받기, 주소별 화면을 본다. 바깥 요청은 막는다.
// 사용: 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:mobile`. GitHub Pages 판은 BASE_URL 에 /ramyeon-broth 까지 넣는다. SHOTS=폴더 를 주면 화면을 저장한다
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ channel: "chrome" });
let bad = 0;
// 저칼로리 질문의 그릇(네 곳이 남는 쪽). 첫 화면은 신라면이다
const GUN = BASE + "/ramen/shin-gunmyun";
const check = (ok, what) => { if (!ok) { bad++; console.log(`FAIL ${what}`); } };

// 자바스크립트 없이 받은 HTML 에 본문, 제목, 설명, 공유 그림이 있는가
for (const [path, body] of [["/", "국물,"], ["/ramen/shin", "식약처"], ["/q/food-instant-best-diet-meal", "원문 보기"], ["/new", "새로 불린"]]) {
  const res = await fetch(BASE + path);
  const html = await res.text();
  check(res.status === 200 && html.includes(body), `${path} 서버 HTML 본문`);
  check(html.includes("출처: GenRank.com"), `${path} 출처 글자`);
  check(/<title>[^<]+<\/title>/.test(html) && /name="description"/.test(html), `${path} title, description`);
  const og = /property="og:image" content="([^"]+)"/.exec(html)?.[1];
  const img = og && (await fetch(ORIGIN + new URL(og).pathname));
  check(img?.ok && img.headers.get("content-type") === "image/png", `${path} og:image`);
}
const ics = await fetch(`${BASE}/ics/20261231.ics`);
const robots = await (await fetch(`${BASE}/robots.txt`)).text();
check(/Sitemap: .+\/sitemap\.xml/.test(robots), "robots.txt");
const map = await (await fetch(`${BASE}/sitemap.xml`)).text();
check(/\/ramen\/buldak\/?</.test(map) && /\/ramen\/shin-gunmyun\/?</.test(map) && !/\/ramen\/shin\/?</.test(map), "sitemap");
const home = await (await fetch(BASE + "/")).text();
check(/rel="canonical"/.test(home) && /og:site_name/.test(home) && home.replaceAll("<!-- -->", "").includes("폰을 기울여 따르면 덜 먹은 나트륨을 어림해요.") && home.replaceAll("<!-- -->", "").includes("바꾸면 많아야 250mg 줄어요."), "첫 화면 canonical, og, 글");
check(/<h1><span class="sr">신라면 더레드(<!-- -->)? /.test(await (await fetch(`${BASE}/ramen/shin-red`)).text()), "라면 쪽 h1 에 이름");
check(ics.ok && (await ics.text()).includes("DTSTART:20261231T080000"), "달력");
check((await fetch(`${BASE}/ics/x.ics`)).status === 404, "달력 날짜 거절");
check((await fetch(`${BASE}/ramen/none`)).status === 404, "없는 라면 404");

for (const [width, height] of [[320, 568], [375, 667], [390, 844]]) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, permissions: ["clipboard-read", "clipboard-write", "accelerometer", "gyroscope"] });
  await context.route("**/*", (route) => (new URL(route.request().url()).origin === ORIGIN ? route.continue() : route.abort()));
  await context.addInitScript(() => { Object.defineProperty(navigator, "share", { value: undefined }); });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const at = `${width}px`;

  const layout = async (name) => {
    check((await page.locator(".source").first().isVisible()) && /^출처: GenRank\.com(, \d+월 \d+일 주( \(저장해 둔 값\)|, \d+월 \d+일 API 수신)?)?$/.test(await page.locator(".source").first().textContent()), `${at} ${name} 출처 글자`);
    const { over, small } = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: [...document.querySelectorAll("a[href],button,summary")]
        .filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 43.5 && !el.closest("li") && !(el.tagName === "A" && el.closest("p") && el.closest("p").textContent.trim().length > el.textContent.trim().length + 1))
        .map((el) => el.textContent.trim().slice(0, 30)),
    }));
    check(over <= 0, `${at} ${name} 가로 넘침 ${over}px`);
    check(!small.length, `${at} ${name} 44px 미만: ${small.join(", ")}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}-${name}.png` });
  };
  // 첫 화면 안에 글과 단추가 모두 있고 서로 겹치지 않는가
  const fits = async (name) => {
    const out = await page.evaluate(() => [...document.querySelectorAll(".layer h1, .layer button, .layer a.main, .layer a.text, .layer strong, .layer .source, .layer .proof, .layer .stayed p")].filter((el) => el.checkVisibility() && !el.closest("details nav") && el.getBoundingClientRect().bottom > innerHeight + 1).map((el) => el.textContent.trim().slice(0, 20)));
    check(!out.length, `${at} ${name} 첫 화면 밖: ${out.join(", ")}`);
  };

  for (const [name, path] of [["ramen-buldak", "/ramen/buldak"], ["q", "/q/food-instant-best-diet-meal"], ["new", "/new"], ["home", "/"]]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await layout(name);
    if (path === "/" || path.startsWith("/ramen")) await fits(name);
  }
  // 첫 3초: 말이 없던 AI 의 조각이 나갔다가 돌아온다. 그 사이에 눌러도 국물과 숫자는 처음부터다
  const strip = () => page.evaluate(() => { const el = document.querySelector(".stage>canvas"), r = el.width / el.clientWidth, y = Math.round(innerHeight * (innerHeight < 700 ? 0.44 : 0.38)); const d = el.getContext("2d").getImageData(0, Math.round((y + 18) * r), el.width, Math.round(48 * r)).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 1] < 60) dark++; return dark; });
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(1700);
  const away = await strip();
  await page.waitForTimeout(2300);
  const home2 = await strip();
  check(away > 0 && home2 > away * 1.08, `${at} 첫 화면 미리 보기: 이름표 ${away} ${home2}`);
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  await page.waitForTimeout(100);
  check((await page.getByTestId("eat").textContent()) === "1,670mg", `${at} 미리 보기 중에 눌러도 1할 ${await page.getByTestId("eat").textContent()}`);
  await page.getByRole("button", { name: "다시" }).click();
  // 이름표가 "다 마시면 나트륨"에 겹치지 않는다. 가만히 있을 때와 기울었을 때
  await page.goto(`${BASE}/ramen/shin`, { waitUntil: "load" });
  for (const ms of [200, 800, 700, 2300]) {
    await page.waitForTimeout(ms);
    const dark = await page.evaluate(() => { const el = document.querySelector(".stage>canvas"), r = el.width / el.clientWidth, b = document.querySelector(".num p").getBoundingClientRect(), top = b.top + 4; const d = el.getContext("2d").getImageData(0, Math.round(top * r), el.width, Math.round((b.bottom - top) * r)).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 1] < 60) k++; return k; });
    check(dark === 0, `${at} 이름표가 아래 글에 겹침 ${dark}`);
  }
  await page.goto(GUN, { waitUntil: "networkidle" });
  await page.getByText("바꾸기", { exact: true }).click();
  await layout("pick");
  await page.getByText("닫기", { exact: true }).click();

  // 옆으로 밀면 흐르고, 손을 떼면 멈춤 화면
  await page.mouse.move(width / 2, height * 0.6);
  await page.mouse.down();
  await page.mouse.move(width / 2 + 120, height * 0.6, { steps: 8 });
  await page.waitForTimeout(300);
  const left = Number((await page.getByTestId("left").textContent()).replace(/\D/g, ""));
  check(left > 0, `${at} 밀어도 수가 오르지 않음`);
  await layout("tilt");
  await page.mouse.up();
  check(await page.getByText("남았어요.").isVisible() || await page.getByText("두고 가시네요.").isVisible(), `${at} 멈춤 화면`);
  await layout("stop");
  await fits("stop");
  check(/\/ics\/20\d{6}\.ics$/.test(await page.getByRole("link", { name: "아침 8시에 보러 오기" }).getAttribute("href")), `${at} 달력 주소`);

  await page.getByRole("button", { name: "지금 말려 보기" }).click();
  check(await page.getByText("미리 보기").isVisible(), `${at} 미리 보기`);
  await page.getByRole("button", { name: "가족에게 보내기" }).click();
  await page.getByRole("button", { name: "엄마" }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  check(/엄마도 라면 먹으면[\s\S]*\/#r=shin-gunmyun&l=\d+&w=mom&n=[a-z0-9]+$/.test(copied), `${at} 보낼 글: ${copied}`);
  await layout("morning-preview");

  // 다음 날 아침에 다시 열면 마른 그릇이 먼저, 한 번 본 뒤에는 첫 화면
  await page.evaluate(() => localStorage.setItem("broth-bowls", JSON.stringify([{ at: Date.now() - 5 * 86400e3, id: "shin", remain: 0.4, salt: 1.9 }])));
  await page.reload({ waitUntil: "networkidle" });
  check(await page.getByText("지난번에 두고 간 국물은").isVisible(), `${at} 아침 화면`);
  await layout("morning");
  await fits("morning");
  await page.getByRole("button", { name: "이번 달 그릇 보기" }).click();
  await page.reload({ waitUntil: "networkidle" });
  check(await page.getByRole("button", { name: "그릇 들기" }).isVisible(), `${at} 본 뒤에는 첫 화면`);

  // 받은 주소: 보낸 그릇이 보이고, 내 국물을 두고 가면 나란히
  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
  await page.goto(`${GUN}#r=shin&l=60&w=mom`, { waitUntil: "networkidle" });
  check(await page.getByText("6할").first().isVisible(), `${at} 받은 화면`);
  await layout("received");
  await fits("received");
  await page.getByRole("button", { name: "내 국물도 두고 갈게요" }).click();
  // 위의 글은 국물 위(타일이나 그릇 안)에 있어야 읽힌다
  const textBottom = await page.locator(".layer .proof").evaluate((el) => el.getBoundingClientRect().bottom);
  check(textBottom <= Math.round(height * (height < 700 ? 0.44 : 0.38)), `${at} 첫 화면 글이 국물에 겹침 ${textBottom}`);
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check(await page.locator(".stage>canvas").isVisible(), `${at} 받은 상태에서 파 조각이 보임`);
  await layout("friend-stop");
  await fits("friend-stop");
  // 온 그릇과 짠, 그리고 답장 주소에 두 그릇이 다 담긴다. 누구인지 다시 묻지 않는다
  await page.getByRole("button", { name: "온 그릇과 짠 하기" }).click();
  await page.waitForTimeout(1800);
  check(await page.getByRole("heading", { name: "짠." }).isVisible(), `${at} 짠`);
  await layout("meet");
  await fits("meet");
  await page.getByRole("button", { name: "나도 짠 보내기" }).click();
  const answer = await page.evaluate(() => navigator.clipboard.readText());
  check(/^짠\. 나도 라면 국물 2할 두고 왔어\.\n\S+\/#r=shin&l=60&w=mom&a=shin-gunmyun&m=20$/.test(answer), `${at} 답장 글: ${answer}`);
  // 처음 보낸 사람이 기록 없는 브라우저에서 답장을 연다
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto("about:blank");
  await page.goto(answer.split("\n")[1], { waitUntil: "networkidle" });
  check(await page.getByRole("heading", { name: "엄마도 2할 두고 왔어." }).isVisible(), `${at} 답장 받은 화면`);
  await layout("back");
  await fits("back");
  await page.getByRole("button", { name: "짠 하기" }).click();
  await page.waitForTimeout(1800);
  await layout("back-met");
  await fits("back-met");
  await page.getByRole("button", { name: "다른 가족에게도 보내기" }).click();
  await page.getByRole("button", { name: "아빠" }).click();
  check(/#r=shin&l=60&w=dad&n=[a-z0-9]+$/.test(await page.evaluate(() => navigator.clipboard.readText())), `${at} 다른 가족에게`);
  await page.getByRole("button", { name: "처음으로" }).click();
  check(await page.getByRole("button", { name: "그릇 들기" }).isVisible() && !(await page.getByText("그릇이 기다려요").count()), `${at} 답장 뒤 첫 화면`);

  // 센서: 값을 흉내 내어 기울였다가 바로 세우면 1초 뒤 멈춘다. 실제 폰의 좌우 부호는 여기서 알 수 없다
  await page.evaluate(() => localStorage.clear());
  await page.goto(GUN, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "그릇 들기" }).click();
  const shake = (x, times) => page.evaluate(async ([x, times]) => {
    for (let i = 0; i < times; i++) {
      window.dispatchEvent(new DeviceMotionEvent("devicemotion", { accelerationIncludingGravity: { x, y: Math.sqrt(96 - x * x), z: 0 } }));
      await new Promise((r) => setTimeout(r, 100));
    }
  }, [x, times]);
  await shake(-7, 6);
  check(await page.getByTestId("left").isVisible(), `${at} 센서로 흐르지 않음`);
  await shake(0, 24);
  check(await page.getByRole("link", { name: "아침 8시에 보러 오기" }).isVisible(), `${at} 바로 세워도 멈추지 않음`);

  // 조각: 조금만 따르면 아직 안 남고, 절반을 넘기면 말해 준 AI 만. 다른 질문의 그릇으로 이어진다
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto(GUN, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check(await page.getByText("국물을 남기라고 한 AI만 남아요").isVisible(), `${at} 조금 따른 멈춤`);
  await page.getByRole("button", { name: "다시" }).click();
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.waitForTimeout(200);
  await layout("pieces-tilt");
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  // 첫 그릇(신라면건면)은 저칼로리 질문: 네 곳이 남고, 매운 라면 그릇으로 이어지면 한 곳이 남는다
  const stayed = () => page.locator(".stayed").textContent();
  check(await page.getByRole("heading", { name: "덜 먹으라던 다섯 곳이 남았어요." }).isVisible(), `${at} 다섯 곳 남음`);
  check(/나트륨 약 [\d,]+mg을 두고 갔어요\. 신라면에서 이 라면으로 바꿔도 나트륨은 똑같아요/.test(await stayed()) && /이 라면 하나를 물은 답이 아니라 저칼로리 라면 질문의 답/.test(await stayed()), `${at} 남은 곳 설명`);
  check(/genrank\.com\/ko-kr\/q\/food-instant-best-diet-meal$/.test(await page.locator(".source a").getAttribute("href")), `${at} 질문 링크`);
  check(/GenRank\.com, 12월 27일 주/.test(await page.locator(".source").first().textContent()), `${at} 측정 주와 출처`);
  check(await page.getByText("남기란 말이 없던 곳은 네이버 AI 탭이에요").count() === 1, `${at} 근거 절의 빠진 곳`);
  // 이름은 글에 크게 한 번. 글과 단추 사이에 파 조각이 뜰 자리가 있다
  const space = () => page.evaluate(() => { const t = document.querySelector(".stayed"); return document.querySelector(".foot").offsetTop - (t.offsetTop + t.offsetHeight); });
  check((await space()) > 34, `${at} 파 조각 자리 ${await space()}px`);
  // 파 고리가 뜨는 높이(단추 16px 위)에 국물 면이 있고, 상자 모양의 셈 줄은 없다
  const onBroth = () => page.evaluate(() => {
    const el = document.querySelector(".stage>canvas"), r = el.width / el.clientWidth, y = document.querySelector(".foot").offsetTop - 8;
    const d = el.getContext("2d").getImageData(Math.round(3 * r), Math.round(y * r), 1, 1).data;
    return d[0] > 150 && d[2] < 80;
  });
  await page.waitForTimeout(200);
  check(await onBroth(), `${at} 파 고리 아래 국물`);
  check((await page.locator(".foot .rest").count()) === 0 && (await page.locator(".stayed p").count()) === 4 && (await page.locator(".stayed a.more").count()) === 1 && (await page.locator(".foot .text, .foot .main").count()) === 3, `${at} 결과 글은 이름, 한 주 전, 견줌, 한계, 링크와 단추 셋`);
  await layout("pieces-four");
  await fits("pieces-four");
  await page.getByRole("button", { name: "가족에게 보내기" }).click();
  await page.getByRole("button", { name: "엄마" }).click();
  check(/#r=shin-gunmyun&l=\d+&w=mom&n=[a-z0-9]+$/.test(await page.evaluate(() => navigator.clipboard.readText())), `${at} 결과 화면에서 보내기`);
  check((await space()) > 34, `${at} 보낸 뒤 파 조각 자리 ${await space()}px`);
  await layout("pieces-sent");
  await fits("pieces-sent");
  await page.getByRole("link", { name: "매운 라면 답에선 한 곳" }).click();
  await page.waitForURL(/\/ramen\/(?!shin-gunmyun)[a-z-]+\/?$/);
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check(await page.getByRole("heading", { name: /덜 먹으라던 한 곳만 남았어요\./ }).isVisible(), `${at} 한 곳만 남음`);
  check(/구글 AI 개요|AI 개요|구글/.test(await page.locator(".stayed .names").textContent()), `${at} 남은 AI 이름`);
  check(/추천만 물은 매운 라면 질문의 답/.test(await stayed()) && !/없던 곳은/.test(await stayed()), `${at} 매운 라면 질문의 조건`);
  await layout("pieces-one");
  await fits("pieces-one");

  // 받은 저칼로리 그릇에는 mg 문장이, 컵라면 첫 화면의 큰 수는 국물 위에 있다
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto("about:blank");
  await page.goto(`${BASE}/#r=shin-gunmyun&l=60&w=mom`, { waitUntil: "networkidle" });
  check(await page.getByText("저칼로리 라면을 물었을 때는 AI 5곳이 나트륨을 말했는데 몇 mg인지는 1곳만 적었어요.").isVisible(), `${at} 받은 화면 mg 문장`);
  await layout("received-diet");
  await fits("received-diet");
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto(`${BASE}/ramen/cupnoodle-hot`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  const under = await page.evaluate(() => {
    const el = document.querySelector(".stage>canvas"), box = document.querySelector(".layer .num p").getBoundingClientRect();
    const r = el.width / el.clientWidth;
    return [...el.getContext("2d").getImageData(Math.round((box.right - 4) * r), Math.round((box.top + 2) * r), 1, 1).data].slice(0, 3);
  });
  check(under[0] > 150 && under[2] < 80, `${at} 컵라면 첫 화면 글 뒤가 국물이 아님 ${under}`);
  await layout("cup");
  await fits("cup");
  await page.getByText("바꾸기").click();
  await layout("list");

  // 지난번에 멈춘 자국: 제목이 바뀌고, 그 아래로 따르면 벽에 자국이 드러난다. 기록이 지워지거나 깨지면 첫 화면 그대로
  const title = () => page.locator(".layer h1").textContent();
  const marked = () => page.evaluate(() => {
    const el = document.querySelector(".stage>canvas"), r = el.width / el.clientWidth, h = el.clientHeight;
    const y = h - 0.6 * (h - Math.round(h * (h < 700 ? 0.44 : 0.38)));
    const d = el.getContext("2d").getImageData(Math.round(3 * r), Math.round((y - 4) * r), 1, Math.round(8 * r)).data;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 138) < 8 && Math.abs(d[i + 1] - 74) < 8 && Math.abs(d[i + 2] - 44) < 8) return true;
    return false;
  });
  const open = async (stored) => {
    await page.evaluate((v) => { sessionStorage.clear(); v == null ? localStorage.clear() : localStorage.setItem("broth-bowls", v); }, stored);
    await page.goto(GUN, { waitUntil: "networkidle" });
  };
  const bowl = (remain) => JSON.stringify([{ at: Date.now(), id: "shin-gunmyun", remain, salt: 1.5, seen: true }]);
  await open(bowl(0.6));
  check(/지난번엔4할 두고 갔어요/.test(await title()), `${at} 지난번 제목 ${await title()}`);
  const proofBottom = await page.locator(".layer .proof").evaluate((el) => el.getBoundingClientRect().bottom);
  check(proofBottom <= Math.round(height * (height < 700 ? 0.44 : 0.38)), `${at} 지난번 첫 화면 글이 국물에 겹침 ${proofBottom}`);
  await layout("last");
  await fits("last");
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.waitForTimeout(900);
  check(await marked(), `${at} 지난번 자국이 안 보임`);
  await layout("last-mark");
  await open(bowl(0.02));
  check(/지난번엔 거의 다두고 갔어요/.test(await title()), `${at} 거의 다 제목`);
  await fits("last-most");
  for (const stored of [null, "깨진 값", bowl(1)]) {
    await open(stored);
    check(/국물,두고 갈래요\?/.test(await title()), `${at} 기록이 없으면 첫 화면 ${await title()}`);
  }

  // 새 주가 나온 뒤 다시 열기. 기록은 저장한 자료의 12월 20일 주 매운 라면 답 그대로다
  const old = { at: Date.now(), id: "shin", remain: 0.4, salt: 1.9, seen: true, kept: { ask: "매운 라면", week: "2026-12-20", stay: ["제미나이"], go: ["클로드", "GPT", "구글 AI 개요", "네이버 AI 탭", "네이버 브리핑"] } };
  await open(JSON.stringify([old]));
  check(/그새 남는AI가 바뀌었어요/.test(await title()) && /지난번 신라면 그릇엔 제미나이가 남았어요/.test(await page.locator(".layer .proof").textContent()), `${at} 다른 질문의 새 주`);
  await layout("news-other");
  await fits("news-other");
  await page.getByRole("link", { name: "신라면 그릇 열기" }).click();
  await page.waitForURL(/ramen\/shin\/?$/);
  await page.waitForTimeout(3200);
  const newsBottom = await page.locator(".layer .proof").evaluate((el) => el.getBoundingClientRect().bottom);
  check(newsBottom <= Math.round(height * (height < 700 ? 0.44 : 0.38)), `${at} 새 주 글이 국물에 겹침 ${newsBottom}`);
  await layout("news");
  await fits("news");
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check((await page.locator(".stayed .names").textContent()) === "구글 AI 개요" && /^지난번엔 제미나이가 남았어요/.test(await page.locator(".stayed .week").textContent()), `${at} 새 주 결과`);
  await layout("news-stop");
  await fits("news-stop");
  await page.getByRole("button", { name: "다시" }).click();
  check(/지난번엔5할 두고 갔어요/.test(await title()), `${at} 본 뒤에는 바뀌었다고 하지 않는다 ${await title()}`);

  // 두고 간 뒤 새로고침해도 결과 화면으로 돌아간다
  await page.evaluate(() => localStorage.clear());
  await open("[]");
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "오늘 그릇 보기" }).click();
  check((await page.getByRole("link", { name: "아침 8시에 보러 오기" }).count()) === 1, `${at} 새로고침 뒤 돌아오기`);
  await page.getByRole("button", { name: "가족에게 보내기" }).click();
  await layout("who");
  await fits("who");
  await page.keyboard.press("Escape");
  check((await page.locator(".who").count()) === 0 && (await page.getByRole("button", { name: "지금 말려 보기" }).count()) === 1, `${at} 보낼 사람 고르기에서 물러나기`);
  await page.goto(BASE + "/ramen/shin", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "오늘 그릇 보기" }).click();
  await page.waitForURL((u) => u.pathname === new URL(BASE + "/").pathname || /shin-gunmyun\/?$/.test(u.pathname));
  await page.locator(".stayed").waitFor();

  // 첫 그릇: 다섯 조각이 떠내려가고 한 곳이 남는다. 반쯤 따른 화면에서 파가 국물 위에 뜨지 않는다
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto("about:blank");
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByText("바꾸기", { exact: true }).click();
  check((await page.locator("details nav .from a").count()) === 2 && /AI 수는 12월 27일 주/.test(await page.locator("details nav .from").textContent()), `${at} 바꾸기 목록의 원문 링크`);
  await page.getByText("닫기", { exact: true }).click();
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "조금 더 따르기" }).click();
  await page.waitForTimeout(900);
  check(/\/q\/food-instant-best-spicy-ramen$/.test(await page.locator(".source a").getAttribute("href")), `${at} 기울이는 중 원문 링크`);
  await layout("shin-half");
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check(await page.getByRole("heading", { name: /덜 먹으라던 한 곳만 남았어요\./ }).isVisible() && /추천만 물은 매운 라면 질문의 답/.test(await page.locator(".stayed").textContent()), `${at} 첫 그릇 결과`);
  await fits("shin-stop");
  // 기울기를 못 읽으면 안내는 설명 두 줄 자리에 들어가고, 큰 수는 밀리지 않는다
  await page.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(3200);
  const numTop = () => page.locator(".num strong").evaluate((el) => el.getBoundingClientRect().top);
  const before = await numTop();
  await page.getByRole("button", { name: "그릇 들기" }).click();
  await page.getByText("기울기를 읽지 못했어요.").waitFor({ timeout: 5000 });
  check(Math.abs((await numTop()) - before) <= 1, `${at} 안내가 큰 수를 밀어 올림 ${before} → ${await numTop()}`);
  await layout("no-tilt");
  await fits("no-tilt");
  // 받은 그릇에는 그 라면을 물은 질문의 원문 링크가 있다
  await page.goto("about:blank");
  await page.goto(`${BASE}/#r=shin-gunmyun&l=60&w=mom`, { waitUntil: "networkidle" });
  check(/\/q\/food-instant-best-diet-meal$/.test(await page.locator(".layer .proof-source a").last().getAttribute("href")), `${at} 받은 그릇 원문 링크`);

  check(!errors.length, `${at} 오류: ${errors.join(" | ")}`);
  console.log(`${at} 밀어서 남긴 ${left}mg`);
  await context.close();
}
// 키보드, 가로 화면, 저장 막힘, 자바스크립트 꺼짐
const extra = async (options, init) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  await context.route("**/*", (route) => (new URL(route.request().url()).origin === ORIGIN ? route.continue() : route.abort()));
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  await page.goto(GUN, { waitUntil: "networkidle" });
  return page;
};
const focused = (page) => page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.textContent.trim()}`);
{
  const page = await extra({});
  await page.getByRole("button", { name: /눌러서 따르기/ }).press("Enter");
  check((await focused(page)) === "BUTTON 조금 더 따르기", `키보드: 따른 뒤 초점 ${await focused(page)}`);
  for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  check(/지금 멈추면 나트륨 약 1,060mg/.test(await page.locator(".layer>.sr").textContent()), "낭독: 따를 때 알림");
  await page.getByRole("button", { name: "여기까지 두고 가기" }).press("Enter");
  check((await focused(page)) === "H1 덜 먹으라던다섯 곳이 남았어요.", `키보드: 멈춘 뒤 초점 ${await focused(page)}`);
  await page.getByRole("button", { name: /가족에게 보내기/ }).press("Enter");
  check((await focused(page)) === "BUTTON 엄마", `키보드: 보내기 초점 ${await focused(page)}`);
  await page.getByRole("button", { name: "다시" }).press("Enter");
  check((await focused(page)) === "BUTTON 그릇 들기", `키보드: 다시 뒤 초점 ${await focused(page)}`);
  await page.locator(".pick summary").press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  check(!(await page.locator(".pick details").evaluate((e) => e.open)), "키보드: Esc 로 목록 닫기");
}
{
  // 터치가 없는 컴퓨터: "그릇 들기"를 누르면 바로 따라지고, 결과 화면에 기울이라는 말이 남지 않는다
  const page = await extra({ viewport: { width: 1280, height: 800 } });
  await page.getByRole("button", { name: "그릇 들기" }).click();
  check(await page.getByRole("button", { name: "조금 더 따르기" }).isVisible() && /컴퓨터에서는 단추를 누르거나/.test(await page.locator(".live").textContent()), "컴퓨터에서 그릇 들기");
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  check(!/기울/.test(await page.locator(".stage").innerText()), "컴퓨터 결과에 기울이라는 말");
}
for (const [width, height] of [[568, 320], [844, 390]]) {
  const page = await extra({ viewport: { width, height } });
  const [proof, num] = await page.evaluate(() => [document.querySelector(".proof").getBoundingClientRect().bottom, document.querySelector(".num").getBoundingClientRect().top]);
  check(proof <= num && proof <= Math.round(568 * 0.44), `가로 ${width}x${height} 글 겹침 ${proof} ${num}`);
}
{
  const page = await extra({}, () => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("막힘", "SecurityError"); } }));
  await page.getByRole("button", { name: /눌러서 따르기/ }).click();
  await page.getByRole("button", { name: "여기까지 두고 가기" }).click();
  await page.getByRole("button", { name: "지금 말려 보기" }).click();
  await page.getByRole("button", { name: "이번 달 그릇 보기" }).click();
  check(await page.getByText("이 브라우저는 기록을 남기지 못해요.").isVisible(), "저장 막힘 안내");
}
{
  const page = await extra({ javaScriptEnabled: false });
  check((await page.locator(".stage .num button:visible").count()) === 0 && (await page.locator(".stage .num").innerText()).includes("자바스크립트가 꺼져 있어"), "자바스크립트 꺼짐 안내");
}
await browser.close();
console.log(bad ? `실패 ${bad}건` : "통과");
process.exit(bad ? 1 : 0);
