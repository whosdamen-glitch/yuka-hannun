/* ============================================================
   육아한눈 — 카시트·유모차 선택 가이드 (gear.html)
   탭 전환 + 질문 3개(단계·환경·예산)로 추천 타입·체크포인트 표시.
   외부 API·서버 전송 없음. 모든 계산은 이 브라우저 안에서만 동작.
   ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('gear');
  if (!root) return;

  /* ── 탭 (카시트 / 유모차) ─────────────────────────── */
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.tab[data-panel]'));
  var panels = {
    car: document.getElementById('panel-car'),
    stroller: document.getElementById('panel-stroller')
  };

  function selectPanel(key) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-panel') === key;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    Object.keys(panels).forEach(function (k) {
      if (panels[k]) panels[k].hidden = (k !== key);
    });
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () {
      selectPanel(t.getAttribute('data-panel'));
    });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      selectPanel(next.getAttribute('data-panel'));
    });
  });

  /* ── 공통 헬퍼 ────────────────────────────────────── */
  function bullets(items) {
    return '<ul class="gear-list">' + items.map(function (t) {
      return '<li>' + t + '</li>';
    }).join('') + '</ul>';
  }

  function resultCard(o) {
    return '' +
      '<div class="gear-card">' +
        '<span class="gear-card-tag">추천 타입</span>' +
        '<h3 class="gear-card-title">' + o.title + '</h3>' +
        '<p class="gear-card-why">' + o.why + '</p>' +
        '<p class="gear-card-sub">고를 때 체크포인트</p>' +
        bullets(o.points) +
        '<p class="gear-card-sub">대표 라인업 (브랜드·모델 예시)</p>' +
        '<p class="gear-brands">' + o.brands + '</p>' +
        (o.alt ? '<p class="gear-alt">' + o.alt + '</p>' : '') +
        '<button type="button" class="gear-reset">처음부터 다시 고르기</button>' +
      '</div>';
  }

  /* ── 카시트 추천 로직 ─────────────────────────────── */
  function renderCar(s) {
    var type, title, why, brands, alt = '';
    var pts = [];

    if (s.age === 'infant') {
      if (s.env === 'travel' || s.env === 'switch' || s.env === 'nobelts' || s.budget === 'low') {
        type = 'basket';
        title = '바구니형 카시트 <small style="font-size:.62em;font-weight:700;color:var(--ink-soft)">뒤보기 전용</small>';
        why = '신생아부터 약 15개월(키 87cm·13kg 안팎)까지 쓰는 들고 다니는 카시트입니다. 차를 자주 바꾸거나 예산을 아껴야 할 때 시작점으로 무난합니다.';
        brands = '순성(캐리), 다이치(블리바 에어·블리바 픽스), 브라이텍스(베이비세이프), 싸이벡스(클라우드 T), 뉴나(피파 넥스트), 폴레드(라이징스타), 시크(맥스 아이리스 i)';
        alt = '<b>대안:</b> 차 한 대에 오래 달아 두고 ISOFIX가 있다면 신생아 겸용 <b>회전형(40~105cm)</b>으로 시작해 바구니형을 건너뛰는 방법도 있습니다.';
        pts.push('제품 라벨의 사용 키 하한(40~45cm)이 신생아에게 맞는지, <b>베이스 포함 총액</b>이 얼마인지 확인하세요.');
        if (s.env === 'travel' || s.env === 'switch') pts.push('차량 3점식 안전띠로도 고정되는 제품이면 다른 차·택시·여행지에서도 쓸 수 있습니다.');
        if (s.env === 'nobelts') pts.push('ISOFIX 고리가 없는 차라면 차량 3점식 안전띠로 고정되는 제품인지 확인하세요. 회전형은 ISOFIX 전용이 많아 선택이 좁습니다.');
        if (s.env === 'isofix') pts.push('차에 늘 두고 쓴다면 ISOFIX 베이스 결합형이 탈착이 빠릅니다. 쓰는 유모차와 어댑터가 맞는지도 확인하세요.');
      } else {
        type = 'swivel';
        title = '신생아 겸용 회전형 카시트 <small style="font-size:.62em;font-weight:700;color:var(--ink-soft)">40~105cm</small>';
        why = '신생아 때는 뒤보기로, 15개월이 지나도 키가 허락하는 한 뒤보기를 이어 가다 앞보기로 전환하는 제품입니다. ISOFIX가 있는 차 한 대에 오래 달아 두는 구성에 맞습니다.';
        brands = '조이(아이스핀 360), 브라이텍스(듀얼픽스 플러스), 싸이벡스(제로나), 뉴나(토들 넥스트), 다이치(블리바 360), 순성(아크·우노 올인원), 시크(아이플랜 360)';
        alt = '<b>함께 보면:</b> 바구니형을 따로 쓰면 잠든 아기를 깨우지 않고 차에서 유모차로 옮기기 편합니다. 1년 남짓 쓰는 제품이라 대여·중고도 많이 찾습니다.';
        pts.push('뒤보기 허용 키(보통 105cm 안팎), 360도 회전, 리클라인 각도를 확인하세요.');
        if (s.budget === 'low') pts.push('30만~40만 원대 국내 브랜드 올인원 회전형도 i-Size 인증 제품이 있습니다. 전연령 제품은 단계마다 설명서대로 바꿔 태워야 합니다.');
        else pts.push('프리미엄 라인은 뒤보기 허용 키와 측면 충돌 보호, 베이스 분리형 여부가 갈립니다. 무게(12~14kg 안팎)도 확인하세요.');
      }
    } else if (s.age === 'toddler') {
      if (s.env === 'travel' || s.env === 'nobelts' || s.env === 'switch' || s.budget === 'low') {
        type = 'toddler';
        title = '토들러형 카시트 <small style="font-size:.62em;font-weight:700;color:var(--ink-soft)">앞보기 5점식 하네스</small>';
        why = '15개월 이후에는 앞보기 5점식 하네스 제품이 가볍고 저렴한 편입니다. 다만 아이 키가 아직 87~105cm 안팎이라면 뒤보기를 더 이어 갈 수 있는 회전형이 안전에 유리합니다.';
        brands = '브라이텍스(어드밴스픽스 프로), 조이, 다이치, 순성, 시크 등 앞보기 5점식 라인';
        alt = '<b>대안:</b> 차 한 대에 늘 달아 두고 ISOFIX가 있다면 뒤보기 허용 한도가 높은 <b>회전형(0~4·5세 겸용)</b>을 함께 비교해 보세요.';
        pts.push('R129 기준 앞보기 제품은 키 76cm 미만 아이에게 쓸 수 없습니다. 라벨의 사용 키·체중 범위를 먼저 보세요.');
        if (s.env === 'nobelts') pts.push('ISOFIX 고리가 없는 차라면 차량 안전띠로 고정되는 제품인지 확인하세요(회전형 대부분은 ISOFIX 전용).');
        if (s.env === 'travel') pts.push('대중교통·여행이 많으면 가벼운 앞보기 5점식이나 차량 안전띠 고정식이 실용적입니다.');
        if (s.env === 'switch') pts.push('차를 자주 바꿔 단다면 무게가 7kg 안팎인 가벼운 제품이 낫습니다.');
      } else {
        type = 'swivel';
        title = '회전형 카시트 <small style="font-size:.62em;font-weight:700;color:var(--ink-soft)">0~4·5세 겸용</small>';
        why = '아직 뒤보기 한도가 남아 있다면 회전형으로 뒤보기를 더 이어 가다 앞보기로 전환하는 편이 안전합니다. 문 쪽으로 돌려 태우고 내릴 수 있어 하루 여러 번 승하차할 때도 편합니다.';
        brands = '조이(아이스핀 360), 브라이텍스(듀얼픽스 플러스), 싸이벡스(제로나), 다이치(블리바 360), 순성(아크·우노 올인원), 시크(아이플랜 360)';
        alt = '<b>확인:</b> 아이 키가 이미 뒤보기 허용 키(보통 105cm 안팎)를 넘었다면 앞보기 5점식 <b>토들러형</b>이나 다음 단계인 주니어를 봐도 됩니다.';
        pts.push('생후 15개월까지는 뒤보기, 그 뒤에도 제품이 허용하는 최대 키·체중까지 뒤보기를 유지하세요.');
        pts.push('ISOFIX 고정부 2개와 상부 테더·지지대 공간이 우리 차에 있는지 차량 매뉴얼에서 확인하세요.');
        if (s.budget === 'low') pts.push('30만~40만 원대 국내 브랜드 회전형도 있습니다. 뒤보기 허용 키와 i-Size 인증 여부를 꼭 비교하세요.');
      }
    } else {
      type = 'junior';
      title = '주니어 카시트 <small style="font-size:.62em;font-weight:700;color:var(--ink-soft)">하이백 부스터</small>';
      why = '키 100cm·15kg 전후부터 150cm(약 36~50kg)까지 차량 안전띠가 어깨와 골반에 맞도록 받쳐 주는 제품입니다. 등받이 있는 하이백이 측면·머리 보호에 유리합니다.';
      brands = '브라이텍스(키드픽스 PRO), 싸이벡스(솔루션 T), 조이(아이트래버), 다이치(브이가드 주니어), 순성(빌리), 시크(맥스 아이진)';
      alt = '<b>참고:</b> 등받이 없는 부스터 쿠션은 개정 기준상 키 125cm 미만 아이에게 쓸 수 없고, 짧은 이동·카풀용 보조로 두는 것이 일반적입니다.';
      pts.push('키 100~150cm 제품이 대부분입니다. 헤드레스트·폭 조절 단계와 커버 분리 세탁 여부를 확인하세요.');
      if (s.env === 'switch' || s.env === 'travel') pts.push('차를 자주 바꿔 단다면 5~7kg대 가벼운 주니어가 편합니다. 차량 3점식 안전띠 + ISOFIX 보조 고정 제품을 보세요.');
      if (s.env === 'nobelts') pts.push('ISOFIX 없이 차량 안전띠만으로 쓰는 제품인지 확인하세요. ISOFIX는 보조 고정일 뿐 안전띠 구속이 기본입니다.');
      if (s.budget === 'low') pts.push('국내 브랜드 보급 라인·직전 모델은 20만 원대도 있습니다. ADAC 등 독립 충돌 시험 점수(낮을수록 좋음)와 KC 인증을 함께 보세요.');
    }

    if (s.env === 'isofix' && (type === 'swivel' || type === 'toddler')) {
      pts.push('ISOFIX가 있는 차라도 모든 좌석에 고리가 있지는 않습니다. 3열·조수석 설치 가능 여부를 확인하세요.');
    }
    if (s.age === 'infant') {
      pts.push('뒤보기 카시트는 <b>에어백이 켜진 조수석에 절대 설치하지 마세요.</b>');
    }
    if (s.budget === 'high' || s.budget === 'any') {
      pts.push('비싼 제품이 꼭 더 안전한 것은 아닙니다. i-Size(R129) 인증, 측면 충돌 보호, 라벨의 사용 범위, 우리 차 장착 방식이 먼저입니다.');
    }
    pts.push('KC 안전인증 표시와 인증번호를 제품안전정보센터에서 조회해 리콜 이력을 확인하세요. 라벨의 사용 키(cm)·체중(kg)과 제조연월도 봅니다.');

    return resultCard({ title: title, why: why, points: pts.slice(0, 6), brands: brands, alt: alt });
  }

  /* ── 유모차 추천 로직 ─────────────────────────────── */
  function renderStroller(s) {
    var type;
    if (s.age === 'nb') {
      type = (s.env === 'walk' && (s.budget === 'high' || s.budget === 'any')) ? 'deluxe' : 'mid';
    } else if (s.age === 'sit') {
      if (s.env === 'stairs' || s.env === 'trip') type = 'light';
      else if (s.env === 'walk' && (s.budget === 'high' || s.budget === 'any')) type = 'deluxe';
      else type = 'mid';
    } else if (s.age === 'toddler') {
      type = (s.env === 'walk') ? 'mid' : 'light';
    } else {
      type = 'light';
    }

    var title, why, brands, alt = '';
    var pts = [];

    if (type === 'deluxe') {
      title = '디럭스형 유모차';
      brands = '부가부(폭스 5), 에그, 잉글레시나(앱티카), 싸이벡스(프리암), 실버크로스(리프2), 미마(자리 맥스)';
      if (s.age === 'nb') {
        why = '큰 바퀴(25~30cm)와 서스펜션, 150° 이상 눕힘과 배시넷이 기본인 제품입니다. 목을 가누기 전 아기를 매일 산책할 때 승차감·충격 흡수 차이가 가장 큽니다.';
        alt = '<b>대안:</b> 매일 걷는 산책이 아니라면 신생아 풀플랫·배시넷을 지원하는 <b>절충형</b>이 더 오래 쓰기 좋습니다.';
      } else {
        why = '큰 바퀴와 서스펜션으로 승차감이 좋지만 무게가 10~15kg이고 부피가 큽니다. 집 근처 매일 산책이 중심이고 차에 싣는 일이 적을 때 맞습니다.';
        alt = '<b>대안:</b> 차로 외출하는 날이 많다면 8~10kg대 <b>절충형</b>이 더 실용적입니다.';
      }
      pts.push('신생아 때부터 쓴다면 <b>A형(등받이 150° 이상 눕힘)</b>인지, 배시넷이 기본 포함인지 확인하세요.');
      if (s.env === 'walk') pts.push('매일 산책이라면 바퀴 지름(25~30cm)과 서스펜션, 시트 높이를 비교하세요.');
      if (s.env === 'car') pts.push('접었을 때의 크기와 무게(10~15kg)를 실측해 트렁크에 들어가는지, 혼자 싣기 괜찮은지 확인하세요.');
      if (s.env === 'stairs') pts.push('계단·엘리베이터 없는 집이라면 디럭스형은 10~15kg로 부담이 큽니다. 절충형·휴대용과 무게를 꼭 비교하세요.');
      if (s.env === 'trip') pts.push('비행기를 탄다면 접은 크기와 무게를 확인하세요. 디럭스형은 기내 반입이 되지 않는 경우가 많습니다.');
      if (s.budget === 'high' || s.budget === 'any') pts.push('디럭스형은 80만~240만 원대입니다. 브랜드보다 바퀴·서스펜션·시트 높이 같은 실제 사용 요소를 비교하세요.');
    } else if (type === 'mid') {
      title = '절충형 유모차';
      brands = '부가부(드래곤플라이), 잉글레시나(일렉타), 리안(솔로), 줄즈(허브2), 페도라, 조이(마이트랙스) — 신생아 때는 풀플랫·배시넷 지원 모델 확인';
      if (s.age === 'nb') {
        why = '신생아 때는 150° 이상 완전 눕힘(풀플랫)과 배시넷이 되는지가 먼저입니다. 절충형 중 풀플랫·배시넷을 지원하는 모델이면 신생아부터 한 대로 3~4세까지 쓸 수 있습니다.';
        alt = '<b>참고:</b> 대부분의 휴대용 유모차는 신생아 풀플랫이 되지 않거나 뉴본팩이 별도라, 신생아 때는 절충형·디럭스형이 안전합니다.';
      } else if (s.age === 'sit') {
        why = '디럭스보다 2~4kg 가볍고(8~10kg 안팎) 접으면 트렁크에 들어가, 6개월부터 돌 이후까지 한 대로 쓰기 무난합니다.';
        alt = '<b>대안:</b> 계단·대중교통·여행이 잦다면 4~7kg대 <b>휴대용</b>을 함께 비교하세요.';
      } else {
        why = '12개월 이후에도 3~4세까지 쓸 수 있고, 차 트렁크에 싣기 괜찮은 무게(8~10kg 안팎)입니다. 아이가 걷기 시작하면 탑승 시간은 줄어듭니다.';
        alt = '<b>대안:</b> 계단·버스·여행이 많다면 4~7kg대 <b>휴대용</b>이 편합니다.';
      }
      if (s.age === 'nb') pts.push('등받이를 150° 이상 눕힐 수 있는 <b>A형</b>인지, 배시넷·뉴본팩이 포함인지 별도 구매인지 확인하세요.');
      else pts.push('한 손 폴딩(접기)이 되는지, 접었을 때 세로·가로·높이 크기와 무게를 확인하세요.');
      if (s.env === 'car') pts.push('접은 크기가 우리 차 트렁크에 들어가는지 실측하세요. 세단 트렁크에도 대부분 들어갑니다.');
      if (s.env === 'stairs') pts.push('계단·버스가 많다면 무게와 한 손 폴딩, 접은 상태에서 들고 다니기 편한지 보세요.');
      if (s.env === 'trip') pts.push('비행기가 잦다면 기내 반입 규격인지 항공사 기준을 확인하세요. 절충형은 대부분 위탁 수하물로 가야 합니다.');
      if (s.env === 'walk') pts.push('매일 산책이 중심이라면 바퀴 지름(20~25cm 안팎)과 서스펜션을 비교하세요.');
      if (s.budget === 'low') pts.push('30만 원 이하라면 국산 보급 라인·직전 모델·대여나 중고를 함께 보세요. 신생아용은 배시넷 포함 총액을 확인하세요.');
      if (s.budget === 'mid') pts.push('30만~70만 원대에는 국산 절충형(40만~80만 원대)과 실속형 수입 라인이 많습니다.');
      if (s.budget === 'high' || s.budget === 'any') pts.push('수입 절충형은 90만~160만 원대입니다. 무게가 10kg을 넘는 모델도 있으니 들어 보세요.');
    } else {
      title = '휴대용(경량) 유모차';
      brands = '스토케 요요⁵, 베이비젠 요요, 줄즈 에어2, 부가부 버터플라이, 잉글레시나 퀴드, 에그Z, 리안 그램플러스, 콤비, 아프리카(매지컬 에어), 미마(미로)';
      if (s.age === 'sit') {
        why = '기내 반입이 가능한 크기로 3단 접이되는 6~7kg대 제품이 많습니다. 아이가 허리를 가누는 6개월 전후부터 쓸 수 있고, 계단·버스·여행이 많을 때 특히 편합니다.';
        alt = '<b>주의:</b> 바퀴가 작아 보도블록 진동이 그대로 오고, 풀플랫이 안 되는 모델이 많습니다.';
      } else if (s.age === 'toddler') {
        why = '12개월 이후에는 휴대용(경량) 유모차가 실용적입니다. 4~7kg대라 계단·버스·트렁크에 싣기 쉽고 기내 반입이 되는 제품도 많습니다.';
        alt = '<b>주의:</b> 바퀴가 작아 진동은 더 느껴지고 짐칸이 작은 모델이 많습니다.';
      } else {
        why = '이미 절충형·디럭스를 쓰고 있다면 두 번째 유모차는 4~7kg대 휴대용이 정석입니다. 짧은 외출·여행·할머니 댁용으로 두고 쓰기 좋습니다.';
        alt = '<b>참고:</b> 아이가 걷기 시작했고 먼 거리만 아니라면 밀기 겸용 트라이크(18개월 이후)도 선택지입니다.';
      }
      pts.push('유모차 안전기준의 <b>B형(만 6개월부터)</b> 기준인지, 생후 6개월 미만 아이는 뉴본팩·배시넷이 있는 모델인지 확인하세요.');
      pts.push('무게(4~7kg대), 한 손 폴딩 여부, 5점식 하네스·범퍼바 포함 여부를 확인하세요.');
      if (s.env === 'trip') pts.push('접은 크기가 기내 반입 규격에 맞는지 항공사 기준을 확인하세요(항공사마다 다름).');
      if (s.env === 'stairs') pts.push('계단·버스에서 한 손으로 접어 들 수 있는지, 접었을 때 세워 둘 수 있는지 확인하세요.');
      if (s.env === 'car') pts.push('접었을 때 크기와 트렁크 높이를 확인하세요. 경차 트렁크에도 대부분 들어갑니다.');
      if (s.env === 'walk') pts.push('바퀴 지름이 15cm 안팎으로 작아 보도블록·턱에서 진동이 큽니다. 매일 장거리 산책이 중심이라면 절충형과 비교하세요.');
      if (s.budget === 'low') pts.push('국산·실속형 초경량은 10만~30만 원대, 프리미엄(요요·줄즈·부가부)은 70만~110만 원대입니다.');
      if (s.budget === 'high' || s.budget === 'any') pts.push('요요⁵(76만~110만 원대), 줄즈 에어2·부가부 버터플라이(80만~90만 원대)가 대표적입니다.');
      if (s.budget === 'mid') pts.push('30만~70만 원대에는 국산 경량 라인과 잉글레시나 퀴드(50만 원대) 같은 실속 라인이 있습니다.');
    }

    if (s.age === 'nb' && type !== 'mid') {
      pts.push('신생아 때는 배시넷·뉴본팩이 별도인 경우가 많으니 총액을 비교하세요.');
    }
    pts.push('유모차는 카시트와 달리 <b>KC 안전확인</b> 대상입니다. 안전확인 표시·신고번호를 확인하고 제품안전정보센터에서 리콜 이력을 조회하세요.');
    pts.push('수입 브랜드는 병행수입 제품이 섞일 수 있습니다. A/S·보증을 받으려면 공식 수입사·정품 판매처인지 확인하세요.');

    return resultCard({ title: title, why: why, points: pts.slice(0, 6), brands: brands, alt: alt });
  }

  /* ── 퀴즈 초기화 ──────────────────────────────────── */
  function initQuiz(kind, render) {
    var panel = document.getElementById('panel-' + kind);
    var result = document.getElementById('res-' + kind);
    if (!panel || !result) return;

    var state = { age: null, env: null, budget: null };
    var opts = Array.prototype.slice.call(panel.querySelectorAll('.gear-opt'));
    var emptyMsg = kind === 'car'
      ? '위 질문 3개(아이 단계 · 주 사용 환경 · 예산)를 모두 고르면 추천 타입과 체크포인트가 여기에 표시됩니다.'
      : '위 질문 3개(아이 개월수 · 주 사용 환경 · 예산)를 모두 고르면 추천 타입과 체크포인트가 여기에 표시됩니다.';

    function update() {
      opts.forEach(function (b) {
        var on = state[b.getAttribute('data-q')] === b.getAttribute('data-v');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var missing = ['age', 'env', 'budget'].filter(function (k) { return !state[k]; });
      if (missing.length) {
        result.innerHTML = '<p class="gear-empty">' + emptyMsg + '</p>';
        return;
      }
      result.innerHTML = render(state);
    }

    panel.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var b = t.closest('.gear-opt');
      if (b) {
        state[b.getAttribute('data-q')] = b.getAttribute('data-v');
        update();
        return;
      }
      if (t.closest('.gear-reset')) {
        state = { age: null, env: null, budget: null };
        update();
        var first = panel.querySelector('.gear-opt');
        if (first) first.focus();
      }
    });

    update();
  }

  selectPanel('car');
  initQuiz('car', renderCar);
  initQuiz('stroller', renderStroller);
})();
