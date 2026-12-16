# 육아한눈 — 아기 월령·예방접종·검진·육아수당 계산기

후즈(whosdaman.cafe24.com)의 육아 디지털 상품과 이어지는 **검색 유입형 무료 웹 계산기** 1호입니다.
빌드 도구·서버·외부 라이브러리 없이 HTML/CSS/JS만으로 동작하며, 정적 호스팅에 그대로 올리면 됩니다.

- 기준일: 2026년 12월 17일 (부모급여·아동수당·첫만남이용권 / 질병관리청 표준예방접종일정표 2026 / 국민건강보험공단 영유아 건강검진 / 육아휴직급여는 고용보험법 시행령 제95조·제95조의3 / 영유아보육료·가정양육수당은 교육부 2026년도 보육사업안내 / 연말정산·의료비는 소득세법 제59조의4와 2026년 귀속 국세청 안내 / 실손보험은 4세대 표준약관과 금융위 2026.11.19. 실손24 자료)
- 2027년 1월 1일 이후 출생아는 개편 예정 제도(아이맞이지원금·아동기본수당)를 예상치로 함께 표시
- 2026년 추가: 육아휴직급여·6+6 부모육아휴직제 계산기(`leave.html`), 어린이집 보육료·가정양육수당 비교 계산기(`nursery.html`), 2026년 귀속 연말정산 자녀·카드·의료비 공제 계산기(`tax.html`), 실손보험 청구액·의료비 세액공제 계산기(`medical.html`)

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
| `tax.html` | 2026년 귀속 연말정산 계산기 (결정세액·소득/세액공제 합계·항목별 절세·카드 한도 미터·체크카드 전환 시뮬레이션·달라진 점·체크리스트·FAQ) |
| `tax.js` | 연말정산 로직 — 근로소득공제·기본세율·근로소득세액공제·신용카드 등 소득공제(문턱 25%, 자녀별 한도, 추가 한도)·자녀/출산·의료비·교육비·연금계좌·보장성보험·표준세액공제 + 화면 렌더링 |
| `medical.html` | 실손보험 청구액·의료비 세액공제 계산기 (가족별 급여·비급여 병원비, 실손 예상 청구액, 실손 차감 후 공제, 실손24·서류 체크, 필요 서류, FAQ) |
| `medical.js` | 실손 계산 로직(4세대 급여 20%·비급여 30%, 통원 최소공제 1만·2만·3만, 비급여 회당 20만 한도) + 의료비 세액공제(3% 문턱, 일반 700만 한도, 15·20·30%, 문턱 차감 순서) + 화면 렌더링 |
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
3. `leave.html`, `nursery.html`, `tax.html`, `medical.html` — `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD의 `url`·`item`
4. `privacy.html` — `canonical`
5. `sitemap.xml`, `robots.txt` — `<loc>` 6개와 Sitemap 주소

검색 한 번으로 바꾸려면:

```bash
grep -rl "yuka-hannun.pages.dev" . | xargs sed -i 's|https://yuka-hannun.pages.dev|https://실제도메인|g'
```

## 애드센스 넣기

1. 애드센스에서 사이트를 추가하고 받은 게시자 ID(`ca-pub-…`)로 `index.html` 상단 주석 안의 `<script>` 한 줄을 살립니다.
   (주석 처리된 코드가 그대로 들어 있습니다 — 주석을 풀고 ID만 바꾸면 됩니다.)
2. 광고를 넣을 자리는 `class="ad-slot"` 인 `div` 12곳입니다 (`index.html`의 `data-slot="1"`, `"2"`, `guide.html`의 `"g1"`, `"g2"`, `leave.html`의 `"l1"`, `"l2"`, `nursery.html`의 `"n1"`, `"n2"`, `tax.html`의 `"t1"`, `"t2"`, `medical.html`의 `"m1"`, `"m2"`).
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

연말정산(`tax.js` 상단 `C` 객체, 2026년 귀속):

```js
var C = {
  PERSON: 1500000, EARNED_DED_CAP: 20000000, PENSION_RATE: 0.045,
  CARD_RATE_CREDIT: 0.15, CARD_RATE_DEBIT: 0.30, CARD_RATE_MARKET: 0.40, CARD_RATE_TRANSIT: 0.40,
  CARD_THRESHOLD: 0.25, CARD_GROSS_LINE: 70000000,
  CARD_BASE_NO_CHILD: [3000000, 2500000], CARD_BASE_ONE: [3500000, 2750000], CARD_BASE_TWO: [4000000, 3000000],
  CARD_EXTRA: [3000000, 2000000], INCOME_DED_TOTAL_CAP: 25000000,
  MEDICAL_RATE: 0.15, MEDICAL_LIMIT: 7000000, MEDICAL_THRESHOLD: 0.03,
  EDU_RATE: 0.15, EDU_LIMIT_PER_CHILD: 3000000,
  PENSION_LIMIT: 6000000, PENSION_LIMIT_IRP: 9000000, PENSION_RATE_HIGH: 0.15, PENSION_RATE_LOW: 0.12,
  INS_RATE: 0.12, INS_LIMIT: 1000000, STANDARD_CREDIT: 130000,
  CHILD_CREDIT_1: 250000, CHILD_CREDIT_2: 550000, CHILD_CREDIT_EXTRA: 400000,
  BIRTH_CREDIT: [0, 300000, 500000, 700000], LOCAL_RATE: 0.10
};
```
세율은 같은 파일의 `BRACKETS`(기본세율 8구간)와 `earnedCreditCap()`(근로소득세액공제 한도)을 함께 고칩니다.
자녀세액공제 대상 나이는 소득세법 부칙에 따라 해마다 올라갑니다(2026년 만 9세 → 2027년 만 10세 → … → 2030년 만 13세).
`tax.html`의 "달라진 점" 표·FAQ와 `tax.js`의 안내 문구도 같은 해 기준으로 맞춥니다.

실손·의료비(`medical.js` 상단 `C` 객체, 4세대·2026년 귀속):

```js
var C = {
  RATE_COVERED: 0.20, RATE_NON: 0.30,        // 4세대 급여·비급여 자기부담률
  MIN_CLINIC: 10000, MIN_TERTIARY: 20000, MIN_NON: 30000,  // 통원 최소공제
  NON_VISIT_CAP: 200000, ANNUAL_CAP: 50000000,
  THRESHOLD: 0.03, GENERAL_LIMIT: 7000000,   // 의료비 3% 문턱, 일반 700만 원 한도
  RATE_MED: 0.15, RATE_PREMATURE: 0.20, RATE_INFERTILITY: 0.30, LOCAL_RATE: 0.10
};
```
5세대(2026.5.6~)가 일반화되면 이 값과 `medical.html`의 4세대 안내·FAQ를 함께 손봐야 합니다.
비중증 비급여 50%·최소 5만 원, 급여 통원의 건강보험 본인부담률 연동이 핵심 차이입니다.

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

### 연말정산 계산기(tax.html) 확인 기록 — 2026-12-17

계산 엔진 58개 항목(`web-tools/tax-tests/engine-test.js`, quickjs 러너)과 Chromium(Playwright) 화면 점검을 통과했습니다.

- 근로소득공제 구간(3,000만 975만 / 5,000만 1,225만 / 8,000만 1,375만 / 1억2천만 1,515만 / 2억 1,675만 / 한도 2,000만), 산출세액 8구간
- 카드 공제 공개 예시 일치: 총급여 5,000만·신용 2,000만·체크 800만·전통시장 150만·대중교통 80만 → 문턱 차감 후 444만 5천 원, 자녀 0명 392만 원 / 2명 444만 5천 원
- 문턱(총급여 25%) 미달·정확히 일치 시 공제 0원, 체크카드만 1,500만 → 75만 원
- 총급여 5,000만·본인만: 과세표준 3,400만 → 산출 384만 → 근로소득세액공제 66만 → 결정세액 305만 원(지방세 30만 5천)
- 자녀세액공제 1명 25만·2명 55만·3명 95만·4명 135만, 출산 30·50·70만 원, 의료비 6세 이하 한도 없음/일반 700만, 연금저축 600만·IRP 합산 900만(15%·12%)
- 항목별 절세액은 그 항목만 뺀 값으로 계산, 소득공제·세액공제 묶음 효과와 총 절세액 표시, 세액공제가 세액을 넘으면 "받지 못한 공제" 안내
- 체크카드 전환: 전환 금액별 소득공제 증가·소득세·지방세 절감 표시, 같은 효과 행은 묶고 "최대" 행 유지, 한도 포화·문턱 미달 시 각각 다른 안내
- 예시 시나리오(총급여 5,200만·자녀 1명·6세 이하·신용 1,400만·체크 500만·전통시장 120만·대중교통 80만·의료비 180만·교육비 240만·연금 300만·보험 90만): 결정세액 1,905,000원, 절세 1,416,500원(지방세 포함 1,558,150원)
- 화면: 입력 즉시 갱신·콤마·접힌 항목 요약·자녀 수에 따른 공제대상 선택지 갱신·토글 카드 강조·결과 복사·입력 지우기·새로고침 후 유지(localStorage)
- 레이아웃: 390 / 768 / 1,280px 가로 스크롤 없음, 640px 이하에서 항목별·전환 표가 카드형 전환, 인쇄/A4 PDF 6쪽
- 다섯 페이지 내비·도구 카드·푸터 상호 연결, 깨진 내부 링크 0건, 콘솔·페이지 오류 0건, sitemap에 `tax.html` 추가

### 실손·의료비 계산기(medical.html) 확인 기록 — 2026-12-17

계산 엔진 93개 항목(`web-tools/medical-tests/engine-test.js`, quickjs 러너)과 Chromium(Playwright) 화면 점검을 통과했습니다.

- 4세대 청구: 의원 급여 3만 원 → 자기부담 1만·보험금 2만 / 8,000원 → 0원, 비급여 5만 → 2만, 비급여 80만 → 회당 20만 한도로 20만, 상급종합 급여 5만 → 3만, 입원 급여 300만 → 240만
- 예상 청구(예시): 본인 114만 + 6세 이하 자녀 208만 = 322만 원(병원비 440만, 내 부담 118만)
- 의료비 공제: 총급여 5,000만·본인 300만 → 22만 5,000원, 일반 1,050만 → 105만(700만 한도), 일반 100만이 문턱을 못 채우면 남은 50만을 본인에서 차감, 6세 이하 1,000만 → 127만 5,000원
- 실손 차감: 본인 500만·실손 100만 → 공제 37만 5,000원(미차감 52만 5,000원, 15만 원 감소), 실손=병원비면 공제 0원, 실손이 병원비보다 많으면 초과 안내
- 미숙아 20%·난임 30%, 65세 이상·장애인 토글(700만 원 한도 없음), 문턱 차감 순서(일반 → 본인·6세 이하·65세 이상 → 미숙아 → 난임), 지방세 포함 10%
- 화면: 총급여만 넣으면 결과 숨김, 예시 값 → 청구 322만·공제 9만 7,500원(지방세 포함 10만 7,250원), 청구 전 모드 1만 9,500원, 예상보다 적게 받은 금액 52만 원 안내, 초과 수령·미입력 안내, 결과 복사
- 레이아웃: 320 / 360 / 390 / 600 / 768 / 1,024 / 1,280 / 1,440px 가로 넘침 0, 720~900px 내비 한 줄 유지
- 여섯 페이지 내비·도구 카드·푸터 상호 연결, sitemap에 `medical.html` 추가, 콘솔·페이지 오류 0건, 실패 요청 0건

### 테스트 스크립트 (다시 돌려 볼 때)

`../_test-shots/run_test.py`(계산값·레이아웃), `test2.py`(체크·저장·탭·복사·인쇄), `shots.py`(구역별 스크린샷).
육아휴직급여 계산기는 `web-tools/leave-tests/test.py`, 어린이집 보육료 계산기는 `web-tools/nursery-tests/test.py` 하나로 계산 엔진·화면·링크·레이아웃을 모두 확인합니다(서버는 스크립트가 직접 띄웁니다). 연말정산 계산 엔진은 `web-tools/tax-tests/run_engine_test.py`(quickjs 러너)로 확인합니다. 실손·의료비 계산 엔진은 `web-tools/medical-tests/engine-test.js`(+`run_engine_test.py`)와 `page_test.py`로 확인합니다.
Playwright와 Chromium이 필요합니다(이 워크스페이스는 `LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu` 필요).

```bash
pip3 install playwright && python3 -m playwright install chromium   # 최초 1회
python3 ../_test-shots/run_test.py
```
