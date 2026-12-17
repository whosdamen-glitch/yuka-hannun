/* ============================================================
   육아한눈 · nursery.js
   어린이집 보육료 · 가정양육수당 · 부모급여 비교 계산기
   기준 2026년 (2027년 1월 1일 이후 출생아는 개편 예정 금액을 예상치로 표시)

   근거
   - 부모급여: 보건복지부 「2026년 부모급여 안내」 — 0세 월 100만 원,
     1세 월 50만 원(만 2세 미만). 어린이집 이용 시 영유아보육료를 뺀
     차액을 현금으로 지급(0세 41만 6천 원, 1세 차액 없음).
   - 영유아보육료: 교육부 「2026년도 보육사업안내」 지원단가(기본보육)
     0세반 584,000 · 1세반 515,000 · 2세반 426,000 · 3~5세반 280,000
   - 가정양육수당: 24개월 이상~86개월 미만 월 10만 원
   - 아동수당: 2026년 만 9세 미만, 수도권 10만 · 비수도권 10만 5천 ·
     인구감소지역 우대 11만 · 특별 12만 원
   - 2027년 개편(예정): 아동기본수당 월 20만(우대지역 30만) + 0~1세
     가정양육 가산 월 30만 원. 보육료 단가는 확정 전이라 2026년 단가로 가정.

   모든 계산은 브라우저 안에서만 이루어지며, 입력값은 서버로 보내지 않습니다.
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 2026년 기준값 ─────────────────────────────────────── */
  var PARENT = { 0: 1000000, 1: 500000 };              // 부모급여 (0세·1세)
  var FEE = { 0: 584000, 1: 515000, 2: 426000, 3: 280000 };  // 영유아보육료 기본보육
  var HOME = 100000;                                   // 가정양육수당 (월)
  var CHILD = { metro: 100000, nonmetro: 105000, priority: 110000, special: 120000 };

  // 가정양육수당 지급 구간(24개월 이상 ~ 86개월 미만)
  var HOME_FROM = 24, HOME_TO = 85;

  // 2027년 1월 1일 이후 출생아 적용 예정 (2027. 7. 1. 시행)
  var NEW_BASE = { metro: 200000, nonmetro: 200000, priority: 300000, special: 300000 };
  var NEW_HOME_ADD = 300000;                           // 0~1세 가정양육 가산

  var BAND_NAME = ['0세', '1세', '2세', '3~5세', '72개월 이후'];
  var BAND_RANGE = ['0~11개월', '12~23개월', '24~35개월', '36~71개월', '취학 전까지'];

  /* ── 구간 ──────────────────────────────────────────────── */
  function bandOf(m) {
    if (m < 12) return 0;
    if (m < 24) return 1;
    if (m < 36) return 2;
    if (m < 72) return 3;
    return 4;
  }

  function feeOf(band) {
    return band < 4 ? FEE[band] : 0;
  }

  function childAllow(region) {
    return CHILD[region] || CHILD.metro;
  }

  /* ── 한 달치 계산 ──────────────────────────────────────
     m      : 생후 개월수
     region : metro | nonmetro | priority | special
     regime : 'old'(2026년 제도) | 'new'(2027년 개편 예정)
     돌려주는 값
       home : 가정양육일 때 (cash 현금, total 총 지원가치)
       dc   : 어린이집일 때   (cash 현금, voucher 바우처+현금 아닌 몫, total)
       child: 아동수당
       fee  : 보육료 바우처
  ─────────────────────────────────────────────────────── */
  function calcMonth(m, region, regime) {
    var band = bandOf(m);
    var fee = feeOf(band);
    var child = childAllow(region);
    var home = { cash: 0, total: 0, base: 0, gift: 0, kind: 'none' };
    var dc = { cash: 0, voucher: 0, total: 0, gift: 0 };

    if (regime === 'new') {
      var base = NEW_BASE[region] || NEW_BASE.metro;   // 아동기본수당
      var cashHalf = Math.floor(base / 2);
      var giftHalf = base - cashHalf;                  // 지역사랑상품권 몫
      var add = m < 24 ? NEW_HOME_ADD : 0;
      home.base = base;
      home.gift = giftHalf;
      home.cash = cashHalf + add;
      home.total = base + add;
      home.kind = 'basic';
      dc.gift = giftHalf;
      dc.cash = cashHalf;
      dc.voucher = giftHalf + fee;
      dc.total = base + fee;
      return { m: m, band: band, fee: fee, child: 0, home: home, dc: dc,
               regime: 'new', add: add, gift: giftHalf };
    }

    var pay = 0, kind = 'none';
    if (band <= 1) {
      pay = PARENT[band];
      kind = 'parent';                                 // 부모급여
    } else if (m >= HOME_FROM && m <= HOME_TO) {
      pay = HOME;
      kind = 'home';                                   // 가정양육수당
    }

    home.base = pay;
    home.kind = kind;
    home.cash = pay + child;
    home.total = home.cash;

    var diffCash = kind === 'parent' ? Math.max(0, pay - fee) : 0;
    dc.cash = diffCash + child;
    dc.voucher = fee;
    dc.total = dc.cash + fee;

    return { m: m, band: band, fee: fee, child: child, home: home, dc: dc,
             regime: 'old', add: 0, gift: 0 };
  }

  /* ── 이번 달 두 경우 비교 ─────────────────────────────── */
  function compare(m, region, regime) {
    var r = calcMonth(m, region, regime);
    r.cashDiff = r.home.cash - r.dc.cash;   // +면 어린이집이 그만큼 적게 들어옴
    r.totalDiff = r.dc.total - r.home.total; // +면 어린이집 총 지원가치가 큼
    return r;
  }

  /* ── 태어나서 N개월까지 누적 ────────────────────────────
     upto : 86 → 0~85개월(초등 입학 전). 2027 개편은 확정 전이라 24개월까지만.
  ─────────────────────────────────────────────────────── */
  function cumulative(region, regime, upto) {
    var end = upto || 86;
    if (regime === 'new' && end > 24) end = 24;
    var s = {
      months: end,
      home: { cash: 0, total: 0 },
      dc: { cash: 0, total: 0, fee: 0 },
      parent: 0, homeAllow: 0, fee: 0, child: 0, gift: 0
    };
    for (var m = 0; m < end; m++) {
      var r = calcMonth(m, region, regime);
      s.home.cash += r.home.cash;
      s.home.total += r.home.total;
      s.dc.cash += r.dc.cash;
      s.dc.total += r.dc.total;
      s.dc.fee += r.fee;
      s.fee += r.fee;
      if (regime === 'new') {
        s.parent += r.home.base;
        s.gift += r.gift || 0;
        s.homeAllow += r.add || 0;
      } else {
        if (r.home.kind === 'parent') s.parent += r.home.base;
        else if (r.home.kind === 'home') s.homeAllow += r.home.base;
        s.child += r.child;
      }
    }
    s.cashDiff = s.home.cash - s.dc.cash;
    s.totalDiff = s.dc.total - s.home.total;
    return s;
  }

  var API = {
    PARENT: PARENT,
    FEE: FEE,
    HOME: HOME,
    CHILD: CHILD,
    NEW_BASE: NEW_BASE,
    NEW_HOME_ADD: NEW_HOME_ADD,
    BAND_NAME: BAND_NAME,
    BAND_RANGE: BAND_RANGE,
    bandOf: bandOf,
    feeOf: feeOf,
    calcMonth: calcMonth,
    compare: compare,
    cumulative: cumulative
  };

  root.Nursery = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  if (typeof document === 'undefined') return;   // DOM 없는 환경에서는 계산 모듈만

  /* ============================================================
     화면
     ============================================================ */
  var KEY = 'yuka-nursery:v1';
  var NOW = new Date();
  var NOW_M = NOW.getFullYear() * 12 + NOW.getMonth();       // 0부터 시작하는 월 인덱스

  function $(id) { return document.getElementById(id); }

  var F = {
    form: $('calc'),
    year: $('birthY'),
    month: $('birthM'),
    region: $('region'),
    condSummary: $('condSummary'),
    picked: $('pickedAge'),
    hint: $('emptyHint'),
    demo: $('demoBtn'),
    results: $('results'),
    diffHead: $('diffHeading'),
    diffBig: $('diffCash'),
    diffSub: $('diffSub'),
    diffChip: $('diffChip'),
    diffList: $('diffList'),
    cmpHome: $('cmpHome'),
    cmpDc: $('cmpDc'),
    cmpHomeSum: $('cmpHomeSum'),
    cmpDcSum: $('cmpDcSum'),
    cmpHomeBar: $('cmpHomeBar'),
    cmpDcCashBar: $('cmpDcCashBar'),
    cmpDcFeeBar: $('cmpDcFeeBar'),
    cmpHomeTxt: $('cmpHomeTxt'),
    cmpDcCashTxt: $('cmpDcCashTxt'),
    cmpDcFeeTxt: $('cmpDcFeeTxt'),
    cmpNote: $('cmpNote'),
    cumHead: $('cumHeading'),
    cumBig: $('cumTotal'),
    cumSub: $('cumSub'),
    cumHomeSum: $('cumHomeSum'),
    cumDcSum: $('cumDcSum'),
    cumHomeName: $('cumHomeName'),
    cumDcName: $('cumDcName'),
    cumHomeBar: $('cumHomeBar'),
    cumDcBar: $('cumDcBar'),
    cumList: $('cumList'),
    cumNote: $('cumNote'),
    monthBody: $('monthBody'),
    tableNote: $('tableNote'),
    reset: $('reset'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  /* ── 숫자·날짜 도구 ──────────────────────────────────── */
  function won(n) {
    var v = Math.round(n);
    var sign = v < 0 ? '−' : '';
    return sign + Math.abs(v).toLocaleString('ko-KR') + '원';
  }
  function manwon(n) {
    var v = Math.round(n);
    var sign = v < 0 ? '−' : '';
    var a = Math.abs(v);
    if (a < 10000) return sign + a.toLocaleString('ko-KR') + '원';
    var man = Math.round(a / 1000) / 10;
    return sign + (man % 1 === 0 ? man.toFixed(0) : man.toFixed(1)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만 원';
  }
  function plus(n) {
    if (n === 0) return '차이 없음';
    return (n > 0 ? '+' : '−') + manwon(Math.abs(n));
  }
  function clampInt(v, min, max) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  /* ── 입력 읽기 ───────────────────────────────────────── */
  function readInputs() {
    var y = clampInt(F.year.value, 2019, 2027);
    var mo = clampInt(F.month.value, 1, 12);
    var region = F.region.value;
    if (!CHILD[region]) region = 'metro';
    var mode = 'home';
    var checked = document.querySelector('input[name="mode"]:checked');
    if (checked && checked.value === 'daycare') mode = 'daycare';
    return {
      year: y, month: mo, region: region, mode: mode,
      birthIndex: y * 12 + (mo - 1),
      regime: y >= 2027 ? 'new' : 'old',
      picked: !!(F.year.value && F.month.value)
    };
  }

  function ageOf(inp) {
    return NOW_M - inp.birthIndex;          // 음수면 아직 태어나기 전
  }

  function ddayText(inp, age) {
    var name = inp.year + '년 ' + inp.month + '월';
    if (age < 0) return name + ' 출생 예정 · 출생 후 첫 달 기준으로 계산했습니다';
    if (age < 24) return name + '생 · 생후 ' + age + '개월 (' + NOW.getFullYear() + '년 ' + (NOW.getMonth() + 1) + '월 기준)';
    return name + '생 · 생후 ' + age + '개월 (' + Math.floor(age / 12) + '세 ' + (age % 12) + '개월)';
  }

  /* ── 그리기 ─────────────────────────────────────────── */
  function render() {
    var inp = readInputs();
    var region = inp.region;
    var regime = inp.regime;

    if (!inp.picked) {
      F.results.hidden = true;
      F.hint.hidden = false;
      F.picked.hidden = true;
      F._inp = null;
      return;
    }

    var age = ageOf(inp);
    var shown = Math.max(0, Math.min(age, 155));
    var cur = compare(shown, region, regime);

    F.results.hidden = false;
    F.hint.hidden = true;
    F.picked.hidden = false;
    F.picked.textContent = ddayText(inp, age);

    /* 1) 결론 카드 */
    var cashDiff = cur.cashDiff;
    var totalDiff = cur.totalDiff;
    F.diffHead.classList.add('is-ready');
    F.diffBig.textContent = cashDiff > 0 ? '−' + won(cashDiff) : '차이 없음';
    F.diffChip.textContent = inp.mode === 'daycare' ? '지금은 어린이집' : '지금은 가정양육';
    F.diffChip.className = 'chip ' + (inp.mode === 'daycare' ? 'soon' : '');

    var sub = [];
    if (cashDiff > 0) {
      sub.push('통장에 들어오는 현금이 이만큼 줄어듭니다');
    } else {
      sub.push('통장에 들어오는 현금은 그대로입니다');
    }
    sub.push('가정양육 ' + won(cur.home.cash) + ' → 어린이집 ' + won(cur.dc.cash));
    sub.push('총 지원가치는 ' + (totalDiff === 0 ? '같습니다' : (totalDiff > 0 ? plus(totalDiff) + ' 늘어납니다' : plus(totalDiff))));
    F.diffSub.textContent = sub.join(' · ');

    var rows = [];
    rows.push(row('가정양육 현금', (regime === 'new' ? '아동기본수당 현금' : (cur.home.kind === 'parent' ? '부모급여' : (cur.home.kind === 'home' ? '가정양육수당' : '지급 없음'))) + ' + 아동수당', won(cur.home.cash), false));
    if (regime === 'new') {
      rows.push(row('어린이집 현금', '아동기본수당 현금만', won(cur.dc.cash), false));
      rows.push(row('보육료 바우처 (어린이집으로)', '2026년 단가 가정 · 확정 전', won(cur.fee), true));
      rows.push(row('어린이집 총 지원가치', '아동기본수당 + 보육료', won(cur.dc.total), false));
    } else {
      rows.push(row('어린이집 현금', cur.band <= 1 ? '부모급여 차액 + 아동수당' : '아동수당만', won(cur.dc.cash), false));
      rows.push(row('보육료 바우처 (어린이집으로)', '국민행복카드로 어린이집 결제', won(cur.fee), true));
      rows.push(row('어린이집 총 지원가치', '현금 + 보육료 바우처', won(cur.dc.total), false));
    }
    F.diffList.innerHTML = rows.join('');

    /* 2) 이번 달 비교 막대 */
    var max = Math.max(cur.home.total, cur.dc.total, 1);
    F.cmpHome.classList.toggle('is-on', inp.mode === 'home');
    F.cmpDc.classList.toggle('is-on', inp.mode === 'daycare');
    F.cmpHomeSum.textContent = won(cur.home.total);
    F.cmpDcSum.textContent = won(cur.dc.total);
    F.cmpHomeBar.style.width = (cur.home.total / max * 100) + '%';
    F.cmpDcCashBar.style.width = (cur.dc.cash / max * 100) + '%';
    F.cmpDcFeeBar.style.width = (cur.dc.voucher / max * 100) + '%';
    F.cmpHomeTxt.textContent = won(cur.home.cash);
    F.cmpDcCashTxt.textContent = won(cur.dc.cash);
    F.cmpDcFeeTxt.textContent = won(cur.dc.voucher);

    var note;
    if (regime === 'new') {
      note = '2027년 1월 1일 이후 출생아는 개편 예정 제도(아동기본수당 + 0~1세 가정양육 가산)로 계산한 예상치입니다. ' +
        '어린이집 이용 시 보육료 단가는 아직 확정되지 않아 2026년 단가로 가정했습니다.';
    } else if (cur.band <= 1) {
      note = '부모급여는 현금으로만 주는 돈이 아닙니다. 어린이집을 이용하면 영유아보육료 바우처가 먼저 적용되고 ' +
        '남는 차액만 현금으로 들어옵니다(0세 100만 − 58만 4천 = 41만 6천, 1세는 보육료가 더 커서 차액 없음).';
    } else {
      note = '24개월이 지나면 부모급여가 끝나고 가정양육수당(월 10만 원) 또는 보육료 바우처로 바뀝니다. ' +
        '보육료가 양육수당보다 커서, 총 지원가치는 어린이집을 이용할 때 더 큽니다.';
    }
    F.cmpNote.textContent = note;

    /* 3) 누적 카드 */
    var upto = regime === 'new' ? 24 : 86;
    var sum = cumulative(region, regime, upto);
    F.cumHead.textContent = regime === 'new'
      ? '출생~23개월 24개월분 (개편 예상)'
      : '태어나서 86개월까지 (초등 입학 전)';
    F.cumBig.textContent = won(sum.dc.total);
    F.cumSub.textContent = '어린이집을 계속 보냈을 때 총 지원가치 · 가정양육 ' + manwon(sum.home.total) +
      ' · 차이 ' + plus(sum.totalDiff);
    var maxSum = Math.max(sum.home.total, sum.dc.total, 1);
    F.cumHomeName.textContent = '가정양육 ' + sum.months + '개월';
    F.cumDcName.textContent = '어린이집 ' + sum.months + '개월';
    F.cumHomeSum.textContent = won(sum.home.total);
    F.cumDcSum.textContent = won(sum.dc.total);
    F.cumHomeBar.style.width = (sum.home.total / maxSum * 100).toFixed(1) + '%';
    F.cumDcBar.style.width = (sum.dc.total / maxSum * 100).toFixed(1) + '%';
    var cl = [];
    if (regime === 'new') {
      cl.push(row('아동기본수당 (24개월)', '현금 ' + manwon(sum.gift) + '은 상품권', won(sum.parent), false));
      cl.push(row('0~1세 가정양육 가산 (가정양육만)', '월 30만 원 × 24개월', won(sum.homeAllow), false));
      cl.push(row('보육료 바우처 (어린이집만)', '2026년 단가 가정', won(sum.fee), true));
      cl.push(row('현금 합계', '가정양육 ' + manwon(sum.home.cash) + ' / 어린이집 ' + manwon(sum.dc.cash),
        (sum.home.cash - sum.dc.cash > 0 ? '−' : '') + manwon(Math.abs(sum.home.cash - sum.dc.cash)), false));
    } else {
      cl.push(row('부모급여 (0~23개월)', '0세 100만 + 1세 50만, 가정양육 기준', won(sum.parent), false));
      cl.push(row('가정양육수당 (24~85개월)', '월 10만 원 × 62개월', won(sum.homeAllow), false));
      cl.push(row('보육료 바우처 (어린이집만)', '0·1·2세반 + 누리과정 36개월', won(sum.fee), true));
      cl.push(row('아동수당 (86개월)', '두 경우 모두 같음', won(sum.child), false));
      cl.push(row('현금 차이 (어린이집 기준)', '가정양육 ' + manwon(sum.home.cash) + ' · 어린이집 ' + manwon(sum.dc.cash),
        (sum.home.cash - sum.dc.cash > 0 ? '−' : '') + manwon(Math.abs(sum.home.cash - sum.dc.cash)), false));
    }
    F.cumList.innerHTML = cl.join('');
    F.cumNote.textContent = regime === 'new'
      ? '24개월 이후 가정양육수당·보육료 단가가 개편 뒤에도 유지될지는 확정 자료가 없어 누적은 24개월까지만 계산했습니다.'
      : '현금과 보육료 바우처를 더한 금액입니다. 첫만남이용권·지자체 출산지원금은 두 경우가 같아 넣지 않았습니다.';

    /* 4) 월령별 표 */
    renderTable(inp, region, regime, shown);

    /* 5) 다음 단계 카드 — 보내는 형태에 맞춰 */
    if (window.YHNextStep) {
      YHNextStep.set('product', {
        sub: inp.mode === 'daycare'
          ? '이미 어린이집을 보내고 있다면 — 입소 준비물과 첫 2주 루틴을 점검해 보세요.'
          : '어린이집 보내기로 정했다면 입소 준비물부터 챙기세요.'
      });
    }
    window.YH_SHARE_TEXT = (inp.mode === 'daycare' ? '지금은 어린이집 · ' : '지금은 가정양육 · ') +
      '현금 ' + won(cur.home.cash) + ' → ' + won(cur.dc.cash) + ', 총 자원가치 차이 ' + (totalDiff === 0 ? '없음' : plus(totalDiff));

    F._inp = inp;
    F._cur = cur;
    F._sum = sum;
  }

  function row(label, sub, value, dim) {
    return '<li' + (dim ? ' class="extra"' : '') + '><span>' + label +
      (sub ? '<small>' + sub + '</small>' : '') + '</span><b>' + value + '</b></li>';
  }

  function renderTable(inp, region, regime, shown) {
    var out = [];
    for (var b = 0; b <= 4; b++) {
      var m = [0, 12, 24, 36, 72][b];
      var cells = '';
      var isNow = bandOf(shown) === b;
      cells += '<td data-l="">' + BAND_NAME[b] +
        (isNow ? ' <span class="chip soon">지금</span>' : '') +
        '<span class="m-date">' + BAND_RANGE[b] + '</span></td>';

      if (regime === 'new' && b > 1) {
        cells += '<td data-l="가정양육 현금">확정 전</td>' +
          '<td data-l="어린이집 현금">확정 전</td>' +
          '<td data-l="보육료 바우처">확정 전</td>' +
          '<td data-l="어린이집 총 지원">확정 전</td>' +
          '<td data-l="차이">—</td>';
      } else {
        var r = calcMonth(m, region, regime);
        cells += '<td data-l="가정양육 현금">' + won(r.home.cash) + '</td>';
        cells += '<td data-l="어린이집 현금"><b>' + won(r.dc.cash) + '</b></td>';
        cells += '<td data-l="보육료 바우처">' + won(r.fee) + '</td>';
        cells += '<td data-l="어린이집 총 지원">' + won(r.dc.total) + '</td>';
        var d = r.dc.total - r.home.total;
        cells += '<td data-l="차이">' + (d === 0 ? '—' : plus(d)) + '</td>';
      }
      out.push('<tr' + (isNow ? ' class="is-now"' : '') + '>' + cells + '</tr>');
    }
    F.monthBody.innerHTML = out.join('');

    var note = regime === 'new'
      ? '2027년 1월 1일 이후 출생아 기준. 아동기본수당 월 20만 원(우대지역 30만 원)과 0~1세 가정양육 가산 30만 원을 반영한 예상치이며, 24개월 이후는 확정 전입니다.'
      : '아동수당(지역별 월 10만~12만 원)은 두 경우에 똑같이 들어오므로 위 표의 두 열에 모두 포함되어 있습니다. 0세·1세는 부모급여, 24개월 이후는 가정양육수당과 보육료 구간입니다.';
    F.tableNote.textContent = note;
  }

  /* ── 결과 복사용 글 ──────────────────────────────────── */
  function summaryText() {
    var inp = F._inp, cur = F._cur, sum = F._sum;
    if (!inp || !cur) return '';
    var lines = ['육아한눈 · 어린이집 보육료 비교 (' + (inp.regime === 'new' ? '2027 개편 예상' : '2026년 기준') + ')'];
    lines.push('· ' + F.picked.textContent);
    lines.push('· 이번 달 가정양육 현금 ' + won(cur.home.cash) + ' / 어린이집 현금 ' + won(cur.dc.cash) +
      ' + 보육료 ' + won(cur.fee) + ' = ' + won(cur.dc.total));
    lines.push('· 어린이집 이용 시 현금 ' + (cur.cashDiff > 0 ? '−' + won(cur.cashDiff) : '차이 없음') +
      ', 총 지원가치 ' + plus(cur.totalDiff));
    lines.push('· ' + F.cumHead.textContent + ': 가정양육 ' + won(sum.home.total) + ' / 어린이집 ' + won(sum.dc.total));
    lines.push('※ 2026년 부모급여·영유아보육료·가정양육수당·아동수당 기준 참고값. 실제 지급액은 지자체·어린이집 안내에 따릅니다.');
    return lines.join('\n');
  }

  /* ── 저장 / 복원 ─────────────────────────────────────── */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        y: F.year.value, m: F.month.value, region: F.region.value,
        mode: (document.querySelector('input[name="mode"]:checked') || {}).value || 'home'
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 그냥 넘어갑니다 */ }
  }

  function restore() {
    var raw, v;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return false;
    try { v = JSON.parse(raw); } catch (e) { return false; }
    if (!v) return false;
    if (v.y) F.year.value = String(clampInt(v.y, 2019, 2027));
    if (v.m) F.month.value = String(clampInt(v.m, 1, 12));
    if (v.region && CHILD[v.region]) F.region.value = v.region;
    if (v.mode === 'daycare') $('modeDay').checked = true; else $('modeHome').checked = true;
    return true;
  }

  function syncSummary() {
    var txt = {
      metro: '수도권', nonmetro: '비수도권',
      priority: '인구감소지역(우대)', special: '인구감소지역(특별)'
    }[F.region.value] || '수도권';
    F.condSummary.textContent = txt + ' · 아동수당 ' + manwon(childAllow(F.region.value));
  }

  /* ── 연·월 옵션 채우기 ───────────────────────────────── */
  function fillOptions() {
    var html = '<option value="">연도</option>';
    for (var i = 2019; i <= 2027; i++) {
      html += '<option value="' + i + '">' + i + '년</option>';
    }
    F.year.innerHTML = html;
    var mh = '<option value="">월</option>';
    for (var k = 1; k <= 12; k++) {
      mh += '<option value="' + k + '">' + k + '월</option>';
    }
    F.month.innerHTML = mh;
    // 처음 열었을 때는 비워 둡니다 (플레이스홀더)
    F.year.value = '';
    F.month.value = '';
  }

  fillOptions();

  function update(silent) {
    syncSummary();
    render();
    if (!silent) save();
  }

  /* ── 이벤트 ─────────────────────────────────────────── */
  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    update();
    if (!F.year.value || !F.month.value) {
      F.year.focus();
      return;
    }
    F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  ['change', 'input'].forEach(function (ev) {
    F.year.addEventListener(ev, function () { update(); });
    F.month.addEventListener(ev, function () { update(); });
    F.region.addEventListener(ev, function () { update(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"]'), function (el) {
    el.addEventListener('change', function () { update(); });
  });

  F.demo.addEventListener('click', function () {
    F.year.value = '2025';
    F.month.value = '6';
    $('modeHome').checked = true;
    update();
  });

  F.reset.addEventListener('click', function () {
    F.year.value = '';
    F.month.value = '';
    F.region.value = 'metro';
    $('modeHome').checked = true;
    try { localStorage.removeItem(KEY); } catch (e) { }
    update({ silent: true });
    F.year.focus();
    F.copyDone.textContent = '입력을 지웠습니다';
    setTimeout(function () { F.copyDone.textContent = ''; }, 2200);
  });

  F.copyBtn.addEventListener('click', function () {
    var text = summaryText();
    if (!text) return;
    var done = function () {
      F.copyDone.textContent = '복사했습니다';
      setTimeout(function () { F.copyDone.textContent = ''; }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  });

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { }
    document.body.removeChild(ta);
  }

  F.printBtn.addEventListener('click', function () { window.print(); });

  /* 첫 화면 */
  restore();
  syncSummary();
  render();
})(typeof window !== 'undefined' ? window : this);
