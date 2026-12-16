# 육아한눈 — 아기 월령·예방접종·검진·육아수당 계산기

후즈(whosdaman.cafe24.com)의 육아 디지털 상품과 이어지는 **검색 유입형 무료 웹 계산기** 1호입니다.
빌드 도구·서버·외부 라이브러리 없이 HTML/CSS/JS만으로 동작하며, 정적 호스팅에 그대로 올리면 됩니다.

- 기준일: 2026년 12월 16일 (부모급여·아동수당·첫만남이용권 / 질병관리청 표준예방접종일정표 2026 / 국민건강보험공단 영유아 건강검진 / 육아휴직급여는 고용보험법 시행령 제95조·제95조의3 / 영유아보육료·가정양육수당은 교육부 2026년도 보육사업안내)
- 2027년 1월 1일 이후 출생아는 개편 예정 제도(아이맞이지원금·아동기본수당)를 예상치로 함께 표시
- 2026년 추가: 육아휴직급여·6+6 부모육아휴직제 계산기(`leave.html`), 어린이집 보육료·가정양육수당 비교 계산기(`nursery.html`)

**배포 주소:** <https://whosdamen-glitch.github.io/yuka-hannun/> — GitHub Pages(공개 저장소 `whosdamen-glitch/yuka-hannun`, `main` 브랜치 `/ (root)`, 유지비 0원·HTTPS 자동)

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 메인 계산기 (월령·육아수당·다음 일정·접종/검진 표·FAQ) |
| `style.css` | 전체 스타일 (모바일 우선, 600px 이하에서 표가 카드형으로 바뀜) |
| `app.js` | 계산 로직 + 일정 데이터 + 화면 렌더링 |
| `leave.html` | 육아휴직급여·6+6 부모육아휴직제 계산기 (입력, 결과 카드, 월별 계산표, 제도 설명, FAQ) |
| `leave.js` | 육아휴직급여 계산 로직(구간 상한·하한·6+6·한부모) + 화면 렌더링 |
| `nursery.html` | 어린이집 보육료·가정양육수당 비교 계산기 (결론 카드, 두 경우 비교 막대, 86개월 누적, 월령별 표, 2026 단가표, 2027 개편, FAQ) |
| `nursery.js` | 보육료·가정양육수당 비교 로직(부모급여 차액·0/1/2/3~5세반 단가·양육수당·아동수당·2027 개편 예상) + 화면 렌더링 |
| `guide.html` | SEO용 콘텐츠 페이지 — 2026 육아수당·표준예방접종일정표 총정리 |
| `privacy.html` | 개인정보처리방침 (애드센스 심사 대응, 쿠키·제3자 광고 고지 포함) |
| `robots.txt`, `sitemap.xml` | 검색엔진 수집용 |
| `assets/favicon.svg` | 파비콘 |
| `assets/og-cover.png` | SNS 공유 이미지 (1200×630) |
| `assets/whoz-record-cover.png` | 후즈 육아 기록지 표지 (배너 이미지) |
| `assets/_og.html` | OG 이미지 생성용 원본 (배포 시 삭제해도 됨) |

## 로컬에서 확인하기

`index.html`을 브라우저로 열면 바로 동작합니다. (fetch를 쓰지 않아 file:// 에서도 계산이 됩니다.)
로컬 서버로 보고 싶다면 이 폴더에서:

```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 배포하기 (유지비 0원)

### 현재: GitHub Pages (0원)

- 저장소: <https://github.com/whosdamen-glitch/yuka-hannun> (Public)
- 설정: Settings → Pages → Source **Deploy from a branch** → `main` / `/ (root)`
- 주소: <https://whosdamen-glitch.github.io/yuka-hannun/> (1~2분 안에 빌드, HTTPS 자동)
- `.nojekyll` 이 있어 Jekyll 처리 없이 파일이 그대로 올라갑니다. 하위 경로 배포지만 모든 링크가 상대경로라 그대로 동작합니다.

수정한 내용을 올릴 때:

```bash
cd web-tools/baby-care-calculator
git add . && git commit -m "update yuka-hannun"
git push origin main      # push 하면 GitHub Pages가 자동으로 다시 빌드합니다
```

### 대안: Cloudflare Pages (무료)

1. https://dash.cloudflare.com → Workers & Pages → Create → Pages → **Upload assets**
2. 프로젝트 이름을 `yuka-hannun` 으로 만들고 이 폴더의 파일을 통째로 업로드
3. 배포되면 `https://yuka-hannun.pages.dev` 주소가 생깁니다
4. 이후 수정할 때는 같은 화면의 **Create new deployment** 로 폴더를 다시 올리면 됩니다
   (GitHub 저장소와 연결하면 커밋할 때마다 자동 배포됩니다)

## 다른 도메인으로 옮길 때 바꿀 것 (5곳)

지금은 `https://whosdamen-glitch.github.io/yuka-hannun/` 가 모든 파일에 반영되어 있습니다. 도메인을 새로 붙일 때는 아래 4곳을 바꿉니다.

1. `index.html` — `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image`, JSON-LD의 `url`
2. `guide.html` — `canonical`, `og:url`, `og:image`, JSON-LD의 `mainEntityOfPage`
3. `leave.html`, `nursery.html` — `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD의 `url`·`item`
4. `privacy.html` — `canonical`
5. `sitemap.xml`, `robots.txt` — `<loc>` 5개와 Sitemap 주소

검색 한 번으로 바꾸려면:

```bash
grep -rl "yuka-hannun.pages.dev" . | xargs sed -i 's|https://yuka-hannun.pages.dev|https://실제도메인|g'
```

## 애드센스 넣기

1. 애드센스에서 사이트를 추가하고 받은 게시자 ID(`ca-pub-…`)로 `index.html` 상단 주석 안의 `<script>` 한 줄을 살립니다.
   (주석 처리된 코드가 그대로 들어 있습니다 — 주석을 풀고 ID만 바꾸면 됩니다.)
2. 광고를 넣을 자리는 `class="ad-slot"` 인 `div` 8곳입니다 (`index.html`의 `data-slot="1"`, `"2"`, `guide.html`의 `"g1"`, `"g2"`, `leave.html`의 `"l1"`, `"l2"`, `nursery.html`의 `"n1"`, `"n2"`).
   애드센스에서 만든 `<ins class="adsbygoogle" …>` 코드를 그 div 안에 붙여 넣고, 끝에
   `<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>` 를 추가합니다.
3. 지금은 애드센스 승인 전이라 `is-active` 클래스가 없는 광고 슬롯은 CSS에서 숨겨 둡니다
   (`.ad-slot:not(.is-active){display:none}`). 광고를 켤 때 그 div 에 `is-active` 를 붙이면
   빈 점선 박스가 보이고, 광고 코드가 붙었으면 `is-filled` 도 함께 넣어 안내 문구를 지웁니다.
   (예: `<div class="ad-slot is-active is-filled" data-slot="1">`)
4. `ads.txt` 는 애드센스가 알려 주는 한 줄(`google.com, pub-XXXX, DIRECT, f08c47fec0942fa0`)을 이 폴더에 `ads.txt` 로 저장하면 됩니다.

## 도메인 비용 (선택)

| 항목 | 비용 |
| --- | --- |
| 호스팅 (Cloudflare Pages / GitHub Pages) | 0원 |
| `*.pages.dev`, `*.github.io` 기본 주소 | 0원 |
| `.com` / `.kr` 도메인 | 연 1만~2만 원대 (등록기관·이벤트에 따라 다름) |
| Cloudflare를 등록기관으로 쓸 경우 `.com` | 원가 판매라 대체로 연 1만 원대 초반 |
| HTTPS 인증서 | 무료 (자동) |

도메인을 사면 Cloudflare Pages → Custom domains 에서 연결만 하면 됩니다. (DNS만 Cloudflare로 옮기면 됩니다.)

## 해마다 갱신할 숫자 (app.js 상단)

```js
var REGION = { metro:{amount:100000}, nonmetro:{amount:105000}, priority:{amount:110000}, special:{amount:120000} };
var PARENT_BENEFIT = { m0: 1000000, m1: 500000 };   // 부모급여 0세·1세
var DAYCARE_FEE    = { m0: 584000,  m1: 515000  };   // 영유아보육료 단가
function allowanceCap(year){ ... }                    // 아동수당 지급 연령 상한
```
접종 일정은 `VACCINES`, 검진은 `CHECKS` 배열에서 수정합니다. 금액이 바뀐 해에는 이 값들과
화면의 "2026년 기준" 표기, `guide.html`의 표를 함께 고쳐 주세요.

육아휴직급여(`leave.js` 상단):

```js
var FLOOR          = 700000;    // 월 하한액
var CAP_GENERAL_13 = 2500000;   // 일반 1~3개월
var CAP_SINGLE_13  = 3000000;   // 한부모 1~3개월
var CAP_46         = 2000000;   // 4~6개월
var CAP_7PLUS      = 1600000;   // 7개월 이후
var SIXSIX_CAPS    = [2500000, 2500000, 3000000, 3500000, 4000000, 4500000];  // 6+6 1~6개월
var MAX_MONTHS     = 18;        // 1년 6개월
```
금액이 바뀌면 `leave.html`의 "2026년 기준" 표·FAQ, `guide.html` 8번 섹션도 함께 고칩니다.

어린이집 보육료(`nursery.js` 상단):

```js
var PARENT = { 0: 1000000, 1: 500000 };                  // 부모급여 0세·1세
var FEE    = { 0: 584000, 1: 515000, 2: 426000, 3: 280000 };  // 0·1·2세반, 3~5세반(누리과정)
var HOME   = 100000;                                      // 가정양육수당 (24~85개월)
var CHILD  = { metro:100000, nonmetro:105000, priority:110000, special:120000 };
var NEW_BASE = { metro:200000, nonmetro:200000, priority:300000, special:300000 };  // 2027 아동기본수당
var NEW_HOME_ADD = 300000;                                // 2027 0~1세 가정양육 가산
```
보육료 단가가 바뀐 해에는 `nursery.html`의 "2026년 단가" 표·FAQ와 이 값들을 함께 고칩니다.

## 동작 확인 기록

2026-12-16, Chromium(Playwright)로 아래를 확인했습니다.

- 생년월일 입력 → 월령·수당·다음 일정·접종/검진 표가 즉시 갱신 (콘솔 오류 0건)
- 부모급여 24개월 1,800만 원, 아동수당 156개월, 첫만남이용권 200만 원 계산 일치
- 어린이집(첫돌부터) 선택 시 부모급여 24개월 1,200만 원으로 차액 반영
- 어린이집(출생부터) 선택 시 부모급여 4,992,000원 + 보육료 바우처 13,008,000원
- 인구감소 특별지역·둘째: 아동수당 24개월 2,880,000원
- 체크박스 완료 표시·진행률·새로고침 후 유지(localStorage)·탭 전환·지난 일정 숨기기·입력 지우기·결과 복사·인쇄 동작
- 320 / 390 / 768 / 1280px 에서 가로 스크롤 없음 (600px 이하에서 일정표가 카드형으로 전환)
- guide.html / privacy.html: 깨진 내부 링크 0건, 콘솔 오류 0건
- 2026-12-16 갱신: 출생 순위를 첫째 / 둘째 / 셋째 이상 3개로 분리 — 2027년 이후 출생아 아이맞이지원금 첫째 1,000만 · 둘째 1,200만 · 셋째 이상 1,500만 원(우대지역 +500만 원), 2026년 이전 출생아 셋째는 첫만남이용권 300만 원 — guide.html 표와 일치
- 2026-12-16 갱신: 애드센스 승인 전에는 `is-active` 가 없는 `.ad-slot` 이 보이지 않음(점선 박스 숨김), `is-active` 를 붙이면 다시 표시

### 육아휴직급여 계산기(leave.html) 확인 기록 — 2026-12-16

Chromium(Playwright)으로 113개 항목을 확인해 전부 통과했습니다(`web-tools/leave-tests/test.py`).

- 계산 엔진: 일반 300만·12개월 2,310만 원 / 180만·12개월 1,944만 원 / 60만·12개월(하한 70만) 840만 원
- 6+6: 본인 400만·12개월 + 배우자 300만·6개월 → 본인 2,910만·배우자 1,700만·합산 4,610만 원 (월별 상한 250·250·300·350·400·450만 원 적용)
- 6+6 공통 기간 3개월(배우자 3개월) → 본인 2,360만 원(4개월차부터 일반 상한 200만 원)
- 한부모: 400만·12개월 2,460만 원(첫 3개월 상한 300만 원), 120만·12개월 1,296만 원, 600만·18개월 3,000만 원
- 한부모와 6+6을 함께 켜면 한부모 특례만 적용, 배우자 입력칸은 닫힘
- 화면: 입력 즉시 갱신·콤마 표시·휴직 시작일 날짜 라벨·6+6 열 추가·월별 표 행 수·결과 복사·입력 지우기·새로고침 후 유지(localStorage)
- 레이아웃: 390 / 768 / 1280px 가로 스크롤 없음, 640px 이하에서 월별 표가 카드형으로 전환
- `index.html`·`guide.html` 내부 링크와 sitemap 갱신 확인, 콘솔 오류 0건

### 어린이집 보육료 계산기(nursery.html) 확인 기록 — 2026-12-16

Chromium(Playwright)으로 198개 항목을 확인해 전부 통과했습니다(`web-tools/nursery-tests/test.py`).

- 계산 엔진: 0세 1,100,000원(현금) / 어린이집 516,000 + 보육료 584,000 = 1,100,000원 (총 지원가치 동일)
- 1세: 가정양육 600,000원 → 어린이집 현금 100,000 + 보육료 515,000 = 615,000원 (+1만 5천)
- 2세: 200,000원 → 현금 100,000 + 426,000 = 526,000원 (+32만 6천) / 3~5세: +18만 원 / 72개월 이후: 보육료 0
- 86개월 누적(수도권): 가정양육 32,800,000원 vs 어린이집 41,972,000원(현금 13,592,000 + 보육료 28,380,000)
- 지역별 아동수당(비수도권·우대·특별) 반영, 2027년생은 아동기본수당·가정양육 가산 30만 원으로 24개월까지만 계산
- 화면: 예시 버튼, 이용 형태 전환, 지역 변경, 새로고침 후 유지(localStorage), 입력 지우기, 결과 복사
- 레이아웃: 390 / 768 / 1280px 가로 스크롤 없음(640px 이하에서 월령별 표가 카드형), 내비 한 줄 유지
- 네 페이지 모두 내비·도구 카드·푸터에서 서로 연결, 내부 링크 전부 200, 콘솔 오류 0건

### 테스트 스크립트 (다시 돌려 볼 때)

`../_test-shots/run_test.py`(계산값·레이아웃), `test2.py`(체크·저장·탭·복사·인쇄), `shots.py`(구역별 스크린샷).
육아휴직급여 계산기는 `web-tools/leave-tests/test.py`, 어린이집 보육료 계산기는 `web-tools/nursery-tests/test.py` 하나로 계산 엔진·화면·링크·레이아웃을 모두 확인합니다(서버는 스크립트가 직접 띄웁니다).
Playwright와 Chromium이 필요합니다(이 워크스페이스는 `LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu` 필요).

```bash
pip3 install playwright && python3 -m playwright install chromium   # 최초 1회
python3 ../_test-shots/run_test.py
```
