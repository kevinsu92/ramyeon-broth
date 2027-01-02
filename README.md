# 국물 두고 가

출처: [GenRank.com](https://www.genrank.com)

라면을 다 먹고 국물을 마실지 망설이는 사람이, 그 자리에서 폰을 기울여 국물을 두고 가고 덜 먹은 나트륨을 보는 휴대폰 화면입니다.

**[지금 기울여 보기 →](https://kevinsu92.github.io/ramyeon-broth/)** 설치와 가입 없이 바로 됩니다. [시연 영상](https://youtu.be/Vxlt3rATNx8)의 앱 화면은 배포본 녹화이고 폰 틀과 쏟아지는 국물, 자막은 영상에서 덧그렸습니다.

<img src="public/screenshots/first.png" width="240" alt="첫 화면. 국물, 두고 갈래요?"> <img src="public/screenshots/tilt.png" width="240" alt="폰을 기울여 국물을 따르는 중"> <img src="public/screenshots/card.png" width="240" alt="가족에게 보내는 그림. 마른 그릇에 안 마신 소금이 남아 있고, AI에게 라면을 물은 답 72개 중 68개는 나트륨이 몇 mg인지 안 적었다고 적혀 있다">

## 찾은 것 두 가지

- 나트륨은 묻지 않고 라면 추천만 물은 AI 답 72개 중 몇 mg인지 적은 답은 4개였습니다. (GenRank.com, 2026년 12월 6일 주부터 27일 주까지)
- 저칼로리 라면을 물은 답 24개 중 14개가 신라면건면을 불렀지만 나트륨은 신라면과 같은 1,790mg입니다. 열량을 물은 답이라 틀린 답은 아닙니다.

## 누가 언제 다시 여나

라면을 먹은 날 국물을 덜고 나면 두 가지가 남습니다. 아침 8시 달력 일정을 만들면 다음 날 마른 소금 그릇을 보고, 다음에 라면을 먹을 때는 지난번에 두고 간 만큼이 첫 화면에 자국으로 남아 있습니다.

## 바로 실행

```bash
git clone https://github.com/kevinsu92/ramyeon-broth.git && cd ramyeon-broth && npm ci && npm run dev
```

API 키 없이도 저장해 둔 값으로 돌아갑니다. 쓰는 GenRank.com API 경로는 [아래 표](#쓴-genrank-api-경로)에 있습니다.

## 만든 도구

코드와 문서는 AI 코딩 도구 Claude Code로 썼고 방향과 범위, 올릴지는 참가자가 정했습니다. 화면은 Chrome의 휴대폰 크기 흉내로 검사했고 실제 휴대폰에서는 아직 확인하지 않았습니다. 시연 영상의 음악과 효과음은 직접 합성했습니다.

## 떠먹고 건져 먹기

<img src="public/screenshots/noodle.png" width="240" alt="젓가락이 면을 끌어올리는 장면"> <img src="public/screenshots/rice.png" width="240" alt="숟가락에 국밥의 밥과 건더기를 뜬 장면">

"한 숟갈"은 국물을, "면 먹기"(국밥은 "밥 먹기")는 건더기를 먹습니다. 젓가락이 면을 끌어올리고 그릇의 면이 줄며, 국물 몫이 아닌 나머지 나트륨을 면 8젓가락(밥 10술)에 나눠 쌓습니다. 젓가락 수는 어림입니다. 한 입이라도 먹으면 큰 수가 "지금까지 먹은 나트륨"으로 바뀝니다. 장면은 [`eat.ts`](src/lib/eat.ts), 후루룩과 꿀꺽 소리는 [`eatsound.ts`](src/lib/eatsound.ts)가 만듭니다. 소리 파일은 없습니다.

## 라면 말고 국물 음식

`/dish/gukbap`, `/dish/jjamppong`, `/dish/udon`에서도 떠먹고, 불고, 기울여 두고 갈 수 있습니다. 나트륨은 식약처 식품영양성분 DB의 100g당 값에 한 그릇 크기를 곱했습니다(국밥 800g 2,304mg, 짬뽕 1,000mL 1,950mg, 우동 800mL 2,160mg). 국물 몫은 [서울 국물음식 조사(영양과 건강 저널 2020)](https://e-jnh.org/DOIx.php?id=10.4163%2Fjnh.2020.53.6.663)의 낮은 쪽 값(국 65%, 면류 49%)을 썼습니다. 국밥 화면에는 "국밥 맛집 추천해 줘"에 답한 AI 여섯 곳이 부른 상호를 적습니다. 2026년 12월 27일 주 답에서 국물을 남기라는 말은 없었습니다. 값은 `data/dishes.json`에 저장해 둔 것입니다.

## 코드에서 바로 확인하는 곳

| 확인할 것 | 코드 |
|---|---|
| 휴대폰 크기마다 다른 배치 | [`globals.css`](src/app/globals.css) `@media (max-height:700px)`, `(min-height:760px)`, `(max-width:340px)`, `(orientation:landscape) and (max-height:500px)` |
| 주소마다 다른 제목, 설명, 공유 그림 | [`/ramen/[id]`](src/app/ramen/[id]/page.tsx) `return { title: `${r.name} 나트륨`, description: …, openGraph: { url: `/ramen/${r.id}` } }`, 같은 폴더의 `opengraph-image.tsx` |
| 수치 옆에서 누르는 원문 링크 | [`Evidence.tsx`](src/components/Evidence.tsx) `<a href={genrankQuestionUrl(w.slug)}>GenRank.com 질문 원문: {ASK[w.slug]}</a> {formatWeek(w.week)} 측정` |
| 빈 결과를 알리는 글 | [`Evidence.tsx`](src/components/Evidence.tsx) `called.length ? … : <p>{shortWeek(data.latest)}에는 두 질문 어느 답에도 이 라면이 없었어요.</p>`, [`/new`](src/app/new/page.tsx) "…주에는 새 이름이 없어요." |
| 결과를 보고 이어서 하는 일 | [`Stage.tsx`](src/components/Stage.tsx) "남은 국물, 지금 버렸어요" 단추 → 그릇이 비고 → "아침 8시에 보러 오기" |

## 라면 앞에서 몸으로 하는 것

| 동작 | 일어나는 일 | 코드 |
|---|---|---|
| **폰을 기울인다** | 국물이 흘러 나가고 나트륨 수가 줄어듭니다 | [`Stage.tsx`](src/components/Stage.tsx) |
| **한 숟갈 뜨고, 꾹 눌러 들이켠다** | 국물 면이 내려가고 마신 만큼 나트륨이 쌓입니다. 신라면 국물 한 숟갈(10mL)은 약 24mg입니다(국물 500mL로 본 어림) | [`broth.ts`](src/lib/broth.ts)의 `sipMg` |
| **라면 식히듯 후 분다** | 김이 밀리고, 국물을 남기라는 말이 없던 AI 파 조각이 날아갑니다. 패인 자리에는 국물에 녹은 소금의 g 수가 드러납니다. 소리는 세기만 재고 녹음하거나 보내지 않습니다 | [`blow.ts`](src/lib/blow.ts) |
| **폰 두 대를 톡 맞댄다** | 마주 앉은 사람이 QR을 찍고 부딪치면 소금 그릇이 옆 폰으로 건너가 "짠" 합니다. 서버는 없고 두 폰이 각자 충격을 읽습니다 | [`knock.ts`](src/lib/knock.ts), [`qr.ts`](src/lib/qr.ts) |

마이크나 움직임 센서를 허락하지 않아도 단추로 같은 장면을 볼 수 있습니다. 부는 세기와 부딪치는 세기의 기준값은 컴퓨터의 가짜 신호로만 확인했습니다.

## AI 답에서 알게 된 것

- **저칼로리 라면을 물은 답 24개 중 14개가 신라면건면을 불렀는데, 나트륨은 신라면과 똑같은 1,790mg입니다.** 열량은 500에서 350kcal로 줄지만 짠 정도는 그대로입니다(식약처 값). 열량을 물은 데 답한 것이라 틀린 답은 아닙니다. 첫 화면 아래에서 두 라면의 그릇을 나란히 말려 남는 소금 4.5g이 같은 것을 보여 줍니다([`Twins.tsx`](src/components/Twins.tsx)).
- **라면을 바꾸는 것보다 국물을 절반 남기는 쪽이 나트륨이 더 줄어듭니다.** AI가 매운 라면으로 부른 국물 봉지라면 12개를 저칼로리로 부른 8개와 짝지은 96짝이 모두 그랬습니다. 바꾸면 많아야 350mg, 남기면 약 570~640mg이 줄어듭니다(국물 몫은 어림).
- **라면 추천을 물은 답 72개 가운데 나트륨이 몇 mg인지 적은 답은 4개였습니다.** 세 질문 모두 나트륨은 묻지 않았습니다.
- **면을 따로 삶으라고 한 답은 72개 중 2개였고 둘 다 기름을 덜려는 말이었습니다.** [2018년 실험 보도](http://www.mdtoday.co.kr/news/articleView.html?idxno=313363)에서는 이렇게 끓이면 국물까지 먹어도 나트륨이 13% 적었습니다(라면 한 종류, 원논문 미확인). 화면은 이것을 다음 라면의 할 일로 적습니다([`picks.ts`](src/lib/picks.ts)의 `saysBoil`, [`survey.mjs`](scripts/survey.mjs)).
- 저칼로리 답 24개는 모두 열량을 수로 적었지만 나트륨을 mg으로 적은 답은 2개였습니다.

모두 2026년 12월 6일 주부터 27일 주까지의 [GenRank.com](https://www.genrank.com) 답입니다. 그날 받은 답이라 AI가 늘 그렇게 답한다는 뜻은 아닙니다.

## 결과를 본 다음 할 일, 다시 여는 때

절반 넘게 두고 가면 덜 먹으라던 AI만 남은 결과 화면이 나옵니다. "남은 국물, 지금 버렸어요"를 누르면 그릇의 국물이 마저 빠지고 "버렸어요. 내일 아침엔 소금만 남아요."로 바뀝니다. 바로 아래 아침 8시 단추로 이어집니다.

| 언제 | 할 일 |
|---|---|
| 지금 | **아침 8시에 보러 오기**를 누르면 달력 일정이 생깁니다. **지금 말려 보기**로 미리 볼 수도 있습니다 |
| 지금 | **가족에게 보내기**. 받은 가족이 국물을 두고 가면 두 그릇이 "짠" 하고, 그 짠을 돌려보냅니다. 그림 보내기를 지원하는 폰은 그릇 그림이 함께 갑니다 |
| 다음 날 아침 | 두고 간 국물이 마른 소금 그릇으로 보입니다. 안 드신 소금 알을 톡 치고 흔들어 볼 수 있고 이번 달 그릇도 셉니다 |
| 다음 라면 | 첫 화면 제목이 "지난번엔 4할 두고 갔어요."로 바뀌고 그 높이에 마른 자국이 남습니다 |
| 새 측정 주 | 남는 AI가 바뀌었으면 "그새 남는 AI가 바뀌었어요."라고 알립니다 |

홈 화면에 추가하면 앱처럼 열 수 있습니다([`manifest.ts`](src/app/manifest.ts)). 실제 사용자가 다시 여는지는 확인한 적이 없습니다.

## 휴대폰 배치

위에서부터 질문, AI가 부른 곳(파 고리), 국물 그릇, 나트륨 수, 단추 순서입니다. 읽는 것은 위의 타일 벽에, 손이 닿는 것은 아래 국물에 두었습니다.

### 글꼴, 여백, 누르는 곳 ([`globals.css`](src/app/globals.css))

| 자리 | 390×844 | 320×568 |
|---|---|---|
| 좌우 여백 | 22px | 20px |
| 제목 | 44px, 굵기 800, 자간 -0.045em | 34px |
| 나트륨 큰 수 | 76px | 60px |
| 설명 글 | 14px | 13px |
| 큰 단추 높이 | 58px, 모서리 6px | 44px |
| 국물 면이 시작하는 높이 | 화면의 38% | 44% |

글꼴은 Pretendard 가변 글꼴 하나이고 본문은 16px입니다. 단추와 따로 놓인 링크는 44px 이상입니다(문장 속 링크는 제외). [`mobile.check.mjs`](src/lib/__tests__/mobile.check.mjs)가 320, 375, 390px에서 이를 검사합니다.

### 화면 크기마다 다른 규칙

| 조건 | 바뀌는 것 |
|---|---|
| `max-height:700px` | 제목, 수, 단추, 여백을 줄여 한 화면에 담습니다 |
| `min-height:760px` | 결과 제목과 AI 이름, 막대를 키워 빈자리를 줄입니다 |
| `max-width:340px` | 가족의 그릇이 와 있으면 안내가 국물에 겹치지 않게 파 조각 설명을 뺍니다 |
| `orientation:landscape` and `max-height:500px` | 가로로 눕힌 폰은 세로 높이 568px를 지키고 밀어서 봅니다 |
| `prefers-reduced-motion`, `forced-colors` | 움직임을 끄거나, 고대비 설정에서 캔버스를 걷습니다 |

### 빌드한 화면에서 잰 자리 (2027-01-02)

| 화면 | 제목 (위~아래 y) | 나트륨 수 | 동작 단추 | 옆으로 넘침 |
|---|---|---|---|---|
| 320×568 | 78~154 | 348~408 | 458~502 한 줄, 두고 가기 96×44와 셋 56×44 | 0px |
| 375×667 | 78~154 | 447~507 | 557~601 한 줄, 두고 가기 116×44와 셋 68×44 | 0px |
| 390×844 | 86~184 | 500~576 | 두고 가기 638~696 346×58, 아래 셋 111×58 | 0px |

세 크기 모두 스크롤 없이 질문과 나트륨 수, 단추가 보입니다.

색은 그릇 타일 `#dbe2da`, 종이 `#eff1ea`, 국물 `#b93816`, 글씨 `#1d2421`, 크림 `#fff3dd`, 아침 바탕 `#22343d`입니다. 글자 대비(WCAG 계산)는 타일 위 12.0, 국물 위 크림 5.3, 아침 바탕 위 11.5입니다.

## 데이터 옆의 GenRank.com 링크

| 화면에 나오는 문장 | 곁의 원문 |
|---|---|
| "저칼로리 AI 답 24개 중 14개가 신라면건면" | [저칼로리 라면 질문](https://www.genrank.com/ko-kr/q/food-instant-best-diet-meal) |
| "AI 6곳 중 2곳 추천" (신라면) | [매운 라면 질문](https://www.genrank.com/ko-kr/q/food-instant-best-spicy-ramen) |
| "저칼로리 라면 답에서 AI 6곳 중 3곳이 불렀어요." (신라면건면) | [저칼로리 라면 질문](https://www.genrank.com/ko-kr/q/food-instant-best-diet-meal) |

첫 화면의 파 고리를 누르면 질문 원문이 열립니다. "바꾸기" 목록, 결과 화면, 아래 근거의 수치 곁에도 원문 링크가 있고([`Stage.tsx`](src/components/Stage.tsx), [`Evidence.tsx`](src/components/Evidence.tsx)) 측정 주를 함께 적습니다. 라면 41개는 GenRank.com 항목 페이지(`/ko-kr/e/`)와 연결합니다. 모든 화면과 공유 그림에 "출처: GenRank.com"을 적습니다.

## 비었을 때, 늦을 때, 실패할 때

| 상황 | 화면에 알리는 글 |
|---|---|
| 이번 주 어느 답에도 없는 라면 | "12월 27일 주에는 두 질문 어느 답에도 이 라면이 없었어요." |
| 새 이름이 없는 주 ([`/new`](src/app/new/page.tsx)) | "…주에는 새 이름이 없어요." |
| 답이 없는 주 ([`/q/`](src/app/q/[slug]/page.tsx)) | "이번 주에는 답이 없어요." |
| 남기라는 말이 하나도 없는 결과 | "남은 곳이 없어요." |
| 국물 없는 볶음면 | "볶음면은 두고 갈 국물이 없어요. 대신 소스를 덜 넣으면 돼요." |
| 불러오는 중 ([`loading.tsx`](src/app/new/loading.tsx)) | "국물을 담는 중이에요." |
| 없는 주소, 화면 오류 | "그 그릇은 없어요", "그릇을 못 가져왔어요"와 다시 시도 단추 |
| API 키 없음, 8초 초과, 429, 인증 거절, 404, 서버 오류 | 저마다 다른 안내와 저장해 둔 값 ([`genrank-api.ts`](src/lib/genrank-api.ts)의 `describeFailure`) |
| 기울기 센서를 못 읽는 폰 | "기울기를 읽지 못했어요. 대신 손가락으로 화면을 옆으로 밀어 보세요." |
| 마이크를 거절하거나 못 읽음 | "눌러서 후" 단추로 바뀝니다 |
| 충격을 못 읽는 폰 | "충격을 읽지 못해요. 눌러서 짠 해요." |
| 자바스크립트가 꺼짐 | 글은 그대로 읽히고 기울일 수 없다고 알립니다 |

## 주소마다 다른 제목, 설명, 공유 그림

| 주소 | 화면 제목 | 설정하는 곳 |
|---|---|---|
| `/` | 라면 국물 두고 가: 남긴 나트륨 세기 | [`layout.tsx`](src/app/layout.tsx), [`opengraph-image.tsx`](src/app/opengraph-image.tsx) |
| `/ramen/shin-gunmyun` | 신라면건면 나트륨 \| 라면 국물 두고 가 | [`generateMetadata`](src/app/ramen/[id]/page.tsx). 라면마다 나트륨 수를 적은 설명과 [공유 그림](src/app/ramen/[id]/opengraph-image.tsx) |
| `/q/food-instant-best-spicy-ramen` | 질문 문장 \| 라면 국물 두고 가 | [`generateMetadata`](src/app/q/[slug]/page.tsx). 질문마다 설명과 [공유 그림](src/app/q/[slug]/opengraph-image.tsx) |
| `/new` | 새로 불린 라면 \| 라면 국물 두고 가 | [`metadata`](src/app/new/page.tsx), [공유 그림](src/app/new/opengraph-image.tsx) |

주소마다 canonical도 따로 두고 [`sitemap.ts`](src/app/sitemap.ts), [`robots.ts`](src/app/robots.ts), 구조화 데이터와 `/llms.txt`([`geo.ts`](src/lib/geo.ts))를 만듭니다.

## 쓴 GenRank API 경로

기준 주소는 `https://www.genrank.com/api/v2`입니다.

| 경로 | 화면에 쓰는 곳 | 부르는 코드 |
|---|---|---|
| `GET /questions/food-instant-best-spicy-ramen/results?language=ko` | 파 조각의 AI, 부른 AI 수, 남는 AI, `/q/`, `/new` | [`genrank-api.ts`](src/lib/genrank-api.ts), [`build-pages.mjs`](scripts/build-pages.mjs) |
| `GET /questions/food-instant-best-diet-meal/results?language=ko` | 위와 같고, 열량과 나트륨을 적은 답의 수 | 같은 파일 |
| `GET /questions/{slug}/results?week=` | 네 주 72개 답의 집계(`data/survey.json`) | [`survey.mjs`](scripts/survey.mjs) |

**키 보안.** 키는 `GENRANK_API_KEY` 환경값으로 서버와 빌드 단계에서만 읽고 로그, 오류 문구, 응답에 넣지 않습니다. 배포물 `out/`에 키가 남으면 빌드가 실패합니다([`leak.mjs`](scripts/leak.mjs)). 답 원문은 화면에 보여 주지 않고 저장소에도 올리지 않습니다.

**갱신.** GitHub Pages 판은 `main`에 올릴 때와 매주 화요일에 API를 읽어 빌드하고 받은 날짜를 첫 화면에 적습니다. 서버 배포는 여섯 시간마다 다시 읽습니다. 어느 쪽이든 실패하면 저장해 둔 값을 보여 주며 그렇게 적습니다.

## 실행

```bash
npm ci
npm run build && npm start
```

키가 없어도 저장해 둔 값으로 돌아갑니다. 검사는 `npm run typecheck`, `npm test`(79개), 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:mobile`(설치된 Chrome 필요)입니다.

| | GitHub Pages | Vercel 같은 서버 |
|---|---|---|
| 빌드 | `npm run build:pages` (정적 파일 `out/`) | `npm run build` |
| 주소 | `/ramyeon-broth` 아래 | 도메인 바로 아래 |
| 응답 헤더(CSP 등) | 붙일 수 없음 | `next.config.mjs`의 `headers` |

Pages는 [`pages.yml`](.github/workflows/pages.yml)이 검사 뒤 배포하며 `node scripts/serve-pages.mjs`로 내 컴퓨터에서 같은 경로에 띄울 수 있습니다. 서버 배포에서 주소는 배포 환경값이나 `SITE_URL`에서 읽습니다.

## 쓰는 법

1. 첫 화면에는 신라면이 담겨 있고 국물의 파 여섯 조각은 매운 라면 질문에 답한 AI 여섯 곳입니다. 신라면 하나를 두고 물은 것도, 국물을 어떻게 할지 물은 것도 아닙니다. 다른 라면은 "바꾸기"에서 고릅니다.
2. 열면 그릇이 스스로 세 번 기울어 나트륨 수가 줄었다가 돌아옵니다. 손을 대면 멈춥니다.
3. "국물 두고 가기"를 누르고 폰을 기울입니다. 손가락으로 밀거나 "눌러서 따르기"를 눌러도 됩니다. 국물을 남기라는 말이 없던 AI 조각부터 떠내려갑니다.
4. 가족에게 보낸 주소의 `#` 뒤에는 라면, 비율, 부르는 말, 임의의 네 글자만 담기고 서버로 가지 않습니다.

## 화면

| 열고 1초쯤 | 남은 곳 | 짠 | 다음 날 아침 |
|---|---|---|---|
| <img src="public/screenshots/peek.png" width="200" alt="신라면 화면을 연 직후의 시연. 그릇이 기울어 국물이 흘러 나가고 나트륨 수가 준다"> | <img src="public/screenshots/one-left.png" width="200" alt="국물을 절반 두고 간 화면. 덜 먹으라던 한 곳만 남았어요 아래에 구글 AI 개요가 보인다"> | <img src="public/screenshots/clink.png" width="200" alt="짠 화면. 엄마의 소금 그릇과 내 소금 그릇이 맞닿아 있다"> | <img src="public/screenshots/morning.png" width="200" alt="아침 화면. 마른 그릇에 안 드신 소금 알이 하얗게 남아 있다"> |

## 자료와 수집 방법

- [`data/asked.json`](data/asked.json): 네 주 동안 AI가 부른 이름. `node scripts/picks.mjs <주별 저장 파일들>`로 다시 만듭니다
- [`data/survey.json`](data/survey.json): 답 72개에서 센 수만 담았습니다. 판정은 앱과 같은 `saysMg`([`picks.ts`](src/lib/picks.ts))입니다
- [`data/products.json`](data/products.json): 라면 41개의 나트륨. 식약처 식품영양성분 DB 화면에서 제품별로 조회해 식품코드와 기준일, 주소를 옮겼고 일부에는 한국소비자원 시험값도 있습니다
- [`data/broth-share.json`](data/broth-share.json), [`data/facts.json`](data/facts.json): 국물에 든 몫의 근거, 화면에 싣는 문장의 계산 근거

"국물이나 스프를 덜 먹으라고 했다"는 판정은 문장 규칙([`picks.ts`](src/lib/picks.ts))으로 합니다. 저장한 네 주의 걸린 문장은 하나씩 읽어 확인했고, 새 주는 규칙만 적용했다고 화면에 적습니다. 부른 AI 수는 답에 제품 이름이 그대로 적힌 경우만 셉니다.

## 한계

- 국물에 든 나트륨의 몫은 튀긴 면 68%(한 제품만 잰 값), 건면 72%, 신라면건면 82%로 봅니다. 컵라면은 잰 값이 없어 학생식당 라면 조사의 49%를 빌린 어림입니다.
- 실제로 따라 버린 양은 재지 않습니다. 소금 g은 나트륨을 모두 소금으로 친 값이고 마른 그릇은 그림입니다.
- 실제 아이폰과 안드로이드에서 기울기 방향과 허락 창, 진동, 입김과 충격을 알아차리는 세기를 확인하지 않았습니다.
- 실제 포장과 제조사 홈페이지는 보지 않았습니다. 새로 불린 라면에는 같은 제품의 다른 표기가 섞일 수 있습니다.
- 기록은 이 브라우저에만 남아서 브라우저가 지우면 처음 화면이 나옵니다.

MIT 라이선스는 코드에만 적용됩니다. GenRank.com 자료는 GenRank 약관을, Pretendard 글꼴은 [SIL Open Font License 1.1](src/fonts/OFL.txt)을 따릅니다.
