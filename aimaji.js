/* ============================================================
   육아한눈 · aimaji.js
   2027 아이맞이지원금 · 아동기본수당 계산기

   기준: 2026-12-02 국회 예산 의결(2027년도 예산) + 보건복지부
   2026-12-03 보도참고자료 「2027년 예산 153조 3,397억 원 확정」 붙임2
   (2027년 양육지원급여 개편방안), 복지로 뉴스(2026-12-04).
   ※ 아동수당법 개정안은 2026-12-07 국회 보건복지위원회를 통과했고
     2026-12-17 현재 법제사법위원회·본회의 심사 전입니다. 금액과 시행일은
     예산·정부 개편방안 기준의 '예상치'입니다.

   제도 요약
   - 아이맞이지원금: 출생 후 1년간 분기별 4회 현금.
     기본지역 첫째 1,000만 · 둘째 1,200만 · 셋째 이상 1,500만 원,
     우대지역은 각 500만 원 추가.
   - 아동기본수당: 13세 미만 월 20만 원(우대지역 30만 원).
     절반은 현금, 절반은 지역사랑상품권 등.
   - 0~1세 가정양육 가산: 어린이집 등을 쓰지 않으면 월 30만 원 현금 추가.
   - 시행 2027-07-01, 2027-01-01 이후 출생아부터 소급 적용.
     2027년 1~6월 출생아는 출생월부터 기존 아동수당·부모급여·
     첫만남이용권을 먼저 받고 7월 이후 차액을 정산받습니다.
       아이맞이지원금 정산 = 총액 − (첫만남이용권 + 2027년 1~6월 부모급여)
       아동기본수당 정산 = 2027년 1~6월분 × (아동기본수당 − 아동수당)
   - 2026-12-31 이전 출생아: 현행 제도 유지(아동수당 지급 연령만 단계 상향).

   모든 계산은 브라우저 안에서만 이루어지며, 입력값은 서버로 보내지 않습니다.
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 기준값 (원) ───────────────────────────────────────── */
  var CUT = { y: 2027, m: 7 };        // 개편 시행 (2027-07-01)
  var APPLY = { y: 2027, m: 1 };      // 소급 적용 시작 출생 (2027-01-01)
  var TOTAL_MONTHS = 156;             // 출생월 ~ 13세 생일이 있는 달의 전달 (13년)

  var GRANT = {                       // 아이맞이지원금 총액
    1: { basic: 10000000, pref: 15000000 },
    2: { basic: 12000000, pref: 17000000 },
    3: { basic: 15000000, pref: 20000000 }
  };
  var BASIC = { basic: 200000, pref: 300000 };   // 아동기본수당 (월)
  var ADDON = 300000;                            // 0~1세 가정양육 가산 (월, 현금)
  var FIRST_MEET = { 1: 2000000, 2: 3000000, 3: 3000000 };  // 첫만남이용권
  var PARENT = { 0: 1000000, 1: 500000 };        // 부모급여 0세·1세 (월)
  var CHILD_NOW = 100000;                        // 현행 아동수당 (월, 수도권 기준)
  var QUARTERS = 4;                              // 아이맞이지원금 지급 횟수

  var RANK_NAME = { 1: '첫째', 2: '둘째', 3: '셋째 이상' };

  /* ── 날짜 도구 ─────────────────────────────────────────── */
  function mi(y, m) { return y * 12 + (m - 1); }
  function at(i) { return { y: Math.floor(i / 12), m: (i % 12) + 1 }; }
  function ymText(i) { var d = at(i); return d.y + '년 ' + d.m + '월'; }

  /* ── 계산 ──────────────────────────────────────────────
     input = { year, month, rank(1|2|3), pref(boolean), care('home'|'daycare') }
  ─────────────────────────────────────────────────────── */
  function calc(input) {
    var birthIdx = mi(input.year, input.month);
    var cutIdx = mi(CUT.y, CUT.m);
    var applyIdx = mi(APPLY.y, APPLY.m);
    var rank = Math.min(3, Math.max(1, parseInt(input.rank, 10) || 1));
    var pref = !!input.pref;
    var home = input.care !== 'daycare';

    var caseType = birthIdx >= cutIdx ? 'new' : (birthIdx >= applyIdx ? 'retro' : 'old');
    var eligible = caseType !== 'old';

    var grantTotal = eligible ? (pref ? GRANT[rank].pref : GRANT[rank].basic) : 0;
    var perQuarter = grantTotal / QUARTERS;
    var basicMonthly = pref ? BASIC.pref : BASIC.basic;
    var basicCash = Math.floor(basicMonthly / 2);
    var basicGift = basicMonthly - basicCash;

    var h1Months = caseType === 'retro' ? (cutIdx - birthIdx) : 0;
    var firstMeet = FIRST_MEET[rank];
    var paidOldH1 = caseType === 'retro' ? firstMeet + PARENT[0] * h1Months : 0;
    var grantLeft = caseType === 'retro' ? grantTotal - paidOldH1 : 0;
    var basicBack = caseType === 'retro' ? h1Months * (basicMonthly - CHILD_NOW) : 0;
    var addonMonths = 0;

    /* 월별 흐름 — 태어난 달부터 155개월까지 */
    var months = [];
    for (var k = 0; k < TOTAL_MONTHS; k++) {
      var idx = birthIdx + k;
      var r = { k: k, idx: idx, age: k, grant: 0, basic: 0, gift: 0, parent: 0, first: 0, addon: 0, back: 0 };

      if (caseType === 'new') {
        if (k % 3 === 0 && k < 12) r.grant = perQuarter;
        r.basic = basicCash;
        r.gift = basicGift;
        if (home && k < 24) r.addon = ADDON;
      } else if (caseType === 'retro') {
        if (idx < cutIdx) {
          if (k === 0) r.first = firstMeet;
          r.parent = PARENT[0];
          r.basic = CHILD_NOW;
        } else {
          if (idx === cutIdx) {
            r.grant = grantLeft;
            r.back = basicBack;
          }
          r.basic = basicCash;
          r.gift = basicGift;
          if (home && k < 24) r.addon = ADDON;
        }
      } else {
        if (k === 0) r.first = firstMeet;
        if (k < 12) r.parent = PARENT[0];
        else if (k < 24) r.parent = PARENT[1];
        r.basic = CHILD_NOW;
      }

      if (r.addon) addonMonths++;
      months.push(r);
    }

    var sum = { grant: 0, basic: 0, gift: 0, parent: 0, first: 0, addon: 0, back: 0 };
    var y2027cash = 0, y2027gift = 0, first24 = 0;
    months.forEach(function (r) {
      ['grant', 'basic', 'gift', 'parent', 'first', 'addon', 'back'].forEach(function (key) {
        sum[key] += r[key];
      });
      if (at(r.idx).y === 2027) {
        y2027cash += r.grant + r.basic + r.parent + r.first + r.addon + r.back;
        y2027gift += r.gift;
      }
      if (r.k < 24) first24 += r.grant + r.basic + r.gift + r.parent + r.first + r.addon + r.back;
    });

    var total13 = sum.grant + sum.basic + sum.gift + sum.parent + sum.first + sum.addon + sum.back;
    var oldTotal = FIRST_MEET[rank] + PARENT[0] * 12 + PARENT[1] * 12 + CHILD_NOW * TOTAL_MONTHS;

    /* 2026년 이전 출생아: 2027년 1월 이후 태어났다면 받게 될 금액 */
    var prospect = (pref ? GRANT[rank].pref : GRANT[rank].basic)
      + basicMonthly * TOTAL_MONTHS + (home ? ADDON * 24 : 0);

    return {
      input: { year: input.year, month: input.month, rank: rank, pref: pref, care: home ? 'home' : 'daycare' },
      birthIdx: birthIdx,
      cutIdx: cutIdx,
      caseType: caseType,
      eligible: eligible,
      rankName: RANK_NAME[rank],
      regionName: pref ? '우대지역(예상)' : '기본지역',
      home: home,
      grant: {
        total: grantTotal,
        perQuarter: perQuarter,
        quarters: QUARTERS,
        firstMeet: firstMeet,
        maxPref: GRANT[rank].pref,
        extra: pref ? 5000000 : 0
      },
      basic: {
        monthly: basicMonthly,
        cash: basicCash,
        gift: basicGift,
        months: TOTAL_MONTHS,
        total: basicMonthly * TOTAL_MONTHS,
        monthlyWithAddon: basicMonthly + (home ? ADDON : 0),
        cashWithAddon: basicCash + (home ? ADDON : 0)
      },
      addon: { monthly: ADDON, months: addonMonths, total: ADDON * addonMonths },
      retro: {
        h1Months: h1Months,
        paidOld: paidOldH1,
        firstMeet: firstMeet,
        parent: PARENT[0] * h1Months,
        grantLeft: grantLeft,
        basicBack: basicBack,
        childAllowance: CHILD_NOW * h1Months,
        julyLump: grantLeft + basicBack
      },
      sums: sum,
      total13: total13,
      oldTotal: oldTotal,
      diff: total13 - oldTotal,
      prospect: prospect,
      y2027: y2027cash + y2027gift,
      y2027cash: y2027cash,
      y2027gift: y2027gift,
      first24: first24,
      months: months
    };
  }

  /* ── 시기별 흐름 ──────────────────────────────────────── */
  function timeline(res) {
    var rows = [];
    var b = res.birthIdx;
    var last = b + TOTAL_MONTHS - 1;

    function push(when, what, amount, note) {
      rows.push({ when: when, what: what, amount: amount, note: note || '' });
    }

    if (res.caseType === 'new') {
      var monthly = res.basic.monthlyWithAddon;
      push(ymText(b) + ' (출생월)',
        '아이맞이지원금 1회차 + 아동기본수당' + (res.home ? ' + 가정양육 가산' : ''),
        res.grant.perQuarter + monthly,
        '아이맞이지원금은 3개월마다 1회, 모두 4회');
      push(ymText(b + 3) + ' (3개월 뒤)', '아이맞이지원금 2회차', res.grant.perQuarter, '');
      push(ymText(b + 6) + ' (6개월 뒤)', '아이맞이지원금 3회차', res.grant.perQuarter, '');
      push(ymText(b + 9) + ' (9개월 뒤)', '아이맞이지원금 4회차', res.grant.perQuarter, '출생 후 1년 안에 4회 완료');
      push(ymText(b) + ' ~ ' + ymText(b + 23) + ' 매월',
        '아동기본수당 현금 ' + won(res.basic.cash) + (res.home ? ' + 가산 30만 원' : '')
          + ' + 상품권 ' + won(res.basic.gift),
        monthly, '0~1세 ' + (res.home ? '가정양육' : '어린이집 이용'));
      push(ymText(b + 24) + ' ~ ' + ymText(last) + ' 매월',
        '아동기본수당 현금 ' + won(res.basic.cash) + ' + 상품권 ' + won(res.basic.gift),
        res.basic.monthly, '13세 생일이 있는 달의 전달까지');
    } else if (res.caseType === 'retro') {
      push(ymText(b) + ' (출생월)', '첫만남이용권', res.retro.firstMeet, '현행 제도 — 국민행복카드 상품권');
      push(ymText(b) + ' ~ 2027년 6월 매월',
        '부모급여 100만 원 + 아동수당 10만 원', PARENT[0] + CHILD_NOW,
        '현행 제도로 먼저 지급 (' + res.retro.h1Months + '개월분)');
      push('2027년 7월',
        '아이맞이지원금 잔액 + 아동기본수당 1~6월 차액 + 7월분',
        res.retro.grantLeft + res.retro.basicBack + res.basic.monthlyWithAddon,
        '잔액 ' + won(res.retro.grantLeft) + ' + 차액 ' + won(res.retro.basicBack));
      push(ymText(res.cutIdx + 1) + ' ~ ' + ymText(b + 23) + ' 매월',
        '아동기본수당' + (res.home ? ' + 가정양육 가산 30만 원' : ''),
        res.basic.monthlyWithAddon, '');
      push(ymText(b + 24) + ' ~ ' + ymText(last) + ' 매월',
        '아동기본수당' + (res.home ? ' (가산 종료)' : ''), res.basic.monthly, '13세 생일이 있는 달의 전달까지');
    } else {
      push(ymText(b) + ' (출생월)', '첫만남이용권', res.grant.firstMeet, '현행 제도 유지');
      push(ymText(b) + ' ~ ' + ymText(b + 11) + ' 매월', '부모급여 0세 100만 원 + 아동수당 10만 원', PARENT[0] + CHILD_NOW, '');
      push(ymText(b + 12) + ' ~ ' + ymText(b + 23) + ' 매월', '부모급여 1세 50만 원 + 아동수당 10만 원', PARENT[1] + CHILD_NOW, '');
      push(ymText(b + 24) + ' ~ ' + ymText(last) + ' 매월', '아동수당 10만 원', CHILD_NOW,
        '지급 연령이 해마다 한 살씩 늘어 만 13세 미만까지');
    }
    return rows;
  }

  /* ── 숫자 표기 ────────────────────────────────────────── */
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

  root.Aimaji = {
    calc: calc,
    timeline: timeline,
    won: won,
    manwon: manwon,
    ymText: ymText,
    TOTAL_MONTHS: TOTAL_MONTHS,
    GRANT: GRANT,
    BASIC: BASIC,
    ADDON: ADDON,
    FIRST_MEET: FIRST_MEET,
    PARENT: PARENT,
    CHILD_NOW: CHILD_NOW,
    CUT: CUT,
    APPLY: APPLY,
    mi: mi
  };
})(window);

/* ============================================================
   화면 렌더링
   ============================================================ */
(function () {
  'use strict';
  var A = window.Aimaji;
  var KEY = 'yuka-aimaji:v1';
  var NOW = new Date();
  var NOW_IDX = NOW.getFullYear() * 12 + NOW.getMonth();

  function $(id) { return document.getElementById(id); }
  var won = A.won;
  var manwon = A.manwon;

  var F = {
    form: $('calc'),
    year: $('birthY'),
    month: $('birthM'),
    region: $('region'),
    care: $('care'),
    condSummary: $('condSummary'),
    picked: $('pickedAge'),
    hint: $('emptyHint'),
    demo: $('demoBtn'),
    results: $('results'),
    grantBig: $('grantBig'),
    grantChip: $('grantChip'),
    grantSub: $('grantSub'),
    grantList: $('grantList'),
    basicBig: $('basicBig'),
    basicChip: $('basicChip'),
    basicSub: $('basicSub'),
    basicList: $('basicList'),
    totalBig: $('totalBig'),
    totalChip: $('totalChip'),
    totalSub: $('totalSub'),
    totalList: $('totalList'),
    cmpNewName: $('cmpNewName'),
    cmpOldName: $('cmpOldName'),
    cmpNewSum: $('cmpNewSum'),
    cmpOldSum: $('cmpOldSum'),
    cmpNewBar: $('cmpNewBar'),
    cmpOldBar: $('cmpOldBar'),
    cmpNote: $('cmpNote'),
    retroCard: $('retroCard'),
    retroBig: $('retroBig'),
    retroSub: $('retroSub'),
    retroList: $('retroList'),
    flowBody: $('flowBody'),
    flowNote: $('flowNote'),
    reset: $('reset'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  function clampInt(v, min, max) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function readInputs() {
    var rank = 1;
    var r = document.querySelector('input[name="rank"]:checked');
    if (r) rank = parseInt(r.value, 10) || 1;
    return {
      year: clampInt(F.year.value, 2022, 2028),
      month: clampInt(F.month.value, 1, 12),
      rank: rank,
      pref: F.region.value === 'pref',
      care: F.care.value === 'daycare' ? 'daycare' : 'home',
      picked: !!(F.year.value && F.month.value)
    };
  }

  function pickedText(inp, res) {
    var name = inp.year + '년 ' + inp.month + '월생 · ' + res.rankName + ' · ' + res.regionName;
    var age = NOW_IDX - res.birthIdx;
    if (age < 0) return name + ' (출생 예정 · 태어난 달 기준)';
    if (age < 24) return name + ' (생후 ' + age + '개월)';
    return name + ' (생후 ' + age + '개월 · ' + Math.floor(age / 12) + '세 ' + (age % 12) + '개월)';
  }

  function syncSummary() {
    var inp = readInputs();
    F.condSummary.textContent = (inp.pref ? '우대지역 예상 (+500만)' : '기본지역 기준')
      + ' · ' + (inp.care === 'daycare' ? '어린이집 이용' : '가정양육');
  }

  function addRow(ul, name, sub, value, dim) {
    var li = document.createElement('li');
    if (dim) li.className = 'extra';
    var span = document.createElement('span');
    span.textContent = name;
    if (sub) {
      var small = document.createElement('small');
      small.textContent = sub;
      span.appendChild(small);
    }
    li.appendChild(span);
    var b = document.createElement('b');
    b.textContent = value;
    li.appendChild(b);
    ul.appendChild(li);
  }

  function syncToggles() {
    Array.prototype.forEach.call(document.querySelectorAll('.toggle-card'), function (card) {
      var input = card.querySelector('input');
      if (input) card.classList.toggle('is-on', input.checked);
    });
  }

  function render() {
    var inp = readInputs();
    syncSummary();

    if (!inp.picked) {
      F.results.hidden = true;
      F.hint.hidden = false;
      F.picked.hidden = true;
      window.YH_SHARE_TEXT = '';
      return;
    }

    var res = A.calc(inp);
    F.hint.hidden = true;
    F.picked.hidden = false;
    F.picked.textContent = pickedText(inp, res);
    F.results.hidden = false;

    /* 1) 아이맞이지원금 */
    F.grantList.innerHTML = '';
    if (res.eligible) {
      F.grantBig.textContent = manwon(res.grant.total);
      F.grantChip.hidden = false;
      F.grantChip.textContent = res.rankName + ' · ' + (inp.pref ? '우대' : '기본');
      F.grantSub.textContent = res.caseType === 'retro'
        ? '출생 후 1년간 4회로 나눠 받습니다. 상반기에 받은 첫만남이용권·부모급여를 빼고 7월 이후 차액을 받습니다.'
        : '출생 후 1년간 분기마다 ' + won(res.grant.perQuarter) + '씩, 모두 4회 현금으로 받습니다. 사용처·사용기한 제한이 없습니다.';
      addRow(F.grantList, res.rankName + ' · ' + (inp.pref ? '우대지역' : '기본지역'), '아이맞이지원금 총액', won(res.grant.total));
      if (!inp.pref) {
        addRow(F.grantList, '우대지역이라면', '500만 원 추가', '+' + manwon(5000000));
      } else {
        addRow(F.grantList, '우대지역 가산 500만 원', '포함된 금액', manwon(5000000));
      }
      addRow(F.grantList, '분기 지급액', '3개월마다 · 4회', won(res.grant.perQuarter));
      if (res.caseType === 'retro') {
        addRow(F.grantList, '상반기에 이미 받는 몫', '첫만남이용권+부모급여', '−' + manwon(res.retro.paidOld), true);
        addRow(F.grantList, '7월 이후 차액으로 받는 몫', '', manwon(res.retro.grantLeft));
      }
    } else {
      F.grantBig.textContent = '대상 아님';
      F.grantChip.hidden = true;
      F.grantSub.textContent = '2026년 12월 31일 이전 출생아는 아이맞이지원금 대상이 아닙니다. 지금 제도(첫만남이용권·부모급여·아동수당)를 그대로 받습니다.';
      addRow(F.grantList, '지금 제도로 받는 첫만남이용권', '', won(res.grant.firstMeet));
      addRow(F.grantList, '2027년 1월 1일 이후 출생이면', '같은 순위·지역 기준', manwon(res.prospect - res.basic.total - (res.home ? A.ADDON * 24 : 0)) + ' (아이맞이지원금)');
      addRow(F.grantList, '현행 아동수당 지급 연령', '', '2027년 만 10세 미만');
    }

    /* 2) 아동기본수당 */
    F.basicList.innerHTML = '';
    if (res.eligible) {
      F.basicBig.textContent = '월 ' + manwon(res.basic.monthly);
      F.basicChip.hidden = false;
      F.basicChip.textContent = inp.pref ? '우대지역' : '기본지역';
      F.basicSub.textContent = res.home
        ? '0~1세를 가정에서 키우면 가산 30만 원이 붙어 월 ' + manwon(res.basic.monthlyWithAddon) + ' (현금 ' + manwon(res.basic.cashWithAddon) + ')입니다.'
        : '어린이집을 이용하면 가산 30만 원은 빠지고, 보육료는 별도로 지원됩니다.';
      addRow(F.basicList, '현금', '월', won(res.basic.cash));
      addRow(F.basicList, '지역사랑상품권 등', '월', won(res.basic.gift));
      if (res.home) addRow(F.basicList, '0~1세 가정양육 가산', res.addon.months + '개월', '+ ' + won(A.ADDON) + '/월');
      addRow(F.basicList, '0~1세 월 합계', res.home ? '현금 ' + won(res.basic.cashWithAddon) : '현금 기준', won(res.basic.monthlyWithAddon));
      addRow(F.basicList, '받는 기간', '13세 생일이 있는 달의 전달까지', res.basic.months + '개월', true);
    } else {
      F.basicBig.textContent = '월 ' + manwon(A.CHILD_NOW);
      F.basicChip.hidden = false;
      F.basicChip.textContent = '현행 아동수당';
      F.basicSub.textContent = '아동기본수당(월 20만 원)은 2027년 1월 1일 이후 출생아부터입니다. 2026년 이전 출생아는 아동수당을 계속 받고, 지급 연령만 해마다 한 살씩 늘어납니다.';
      addRow(F.basicList, '지금 아동수당', '수도권 기준 월', won(A.CHILD_NOW));
      addRow(F.basicList, '2027년 지급 연령', '', '만 10세 미만');
      addRow(F.basicList, '2030년부터', '', '만 13세 미만');
      addRow(F.basicList, '지역 가산', '비수도권·인구감소지역', '월 10만 5천~12만 원', true);
    }

    /* 3) 13세까지 총액 */
    F.totalBig.textContent = manwon(res.total13);
    F.totalChip.hidden = false;
    F.totalChip.textContent = res.eligible ? '개편 후 기준' : '현행 제도 기준';
    F.totalSub.textContent = res.eligible
      ? '태어난 달부터 13세 생일이 있는 달의 전달까지, 아이맞이지원금과 아동기본수당을 더한 금액입니다.'
      : '현행 제도로 13세까지 받는 금액입니다. 아동수당 지급 연령 단계 상향(2027년 만 10세 → 2030년 만 13세)을 반영했습니다.';
    F.totalList.innerHTML = '';
    if (res.eligible) {
      addRow(F.totalList, '아이맞이지원금', '현금 · 4회', won(res.grant.total));
      addRow(F.totalList, '아동기본수당', res.basic.months + '개월 (현금+상품권)', won(res.basic.total));
      if (res.home) addRow(F.totalList, '0~1세 가정양육 가산', res.addon.months + '개월', won(res.addon.total));
    } else {
      addRow(F.totalList, '첫만남이용권', '1회 · 상품권', won(res.grant.firstMeet));
      addRow(F.totalList, '부모급여', '24개월', won(A.PARENT[0] * 12 + A.PARENT[1] * 12));
      addRow(F.totalList, '아동수당', res.basic.months + '개월', won(A.CHILD_NOW * A.TOTAL_MONTHS));
    }
    addRow(F.totalList, '2027년 한 해 받는 돈', '현금 ' + won(res.y2027cash), won(res.y2027) + (res.y2027gift ? ' (+상품권)' : ''), true);
    addRow(F.totalList, '태어나서 24개월까지', '', won(res.first24));

    /* 비교 막대 */
    var newSide = res.eligible ? res.total13 : res.prospect;
    var oldSide = res.eligible ? res.oldTotal : res.total13;
    var maxv = Math.max(newSide, oldSide, 1);
    F.cmpNewName.textContent = res.eligible ? '개편 후(2027년 출생)' : '2027년 이후 출생이면';
    F.cmpOldName.textContent = res.eligible ? '지금 제도 그대로' : '지금 제도(현행)';
    F.cmpNewSum.textContent = won(newSide);
    F.cmpOldSum.textContent = won(oldSide);
    F.cmpNewBar.style.width = Math.round((newSide / maxv) * 100) + '%';
    F.cmpOldBar.style.width = Math.round((oldSide / maxv) * 100) + '%';
    F.cmpNote.textContent = res.eligible
      ? '같은 아이를 지금 제도로 키웠다면 13세까지 ' + manwon(res.oldTotal) + '이었습니다. 개편으로 ' + manwon(res.diff) + '이 늘어납니다.'
      : '2027년 1월 1일 이후에 태어나면 같은 조건에서 13세까지 ' + manwon(res.prospect) + '으로 ' + manwon(res.prospect - res.total13) + '이 늘어납니다.';

    /* 4) 소급 정산 */
    if (res.caseType === 'retro') {
      F.retroCard.hidden = false;
      F.retroBig.textContent = manwon(res.retro.julyLump);
      F.retroSub.textContent = '2027년 1~6월에 태어났기 때문에, 상반기에 받은 돈을 빼고 7월 이후 차액을 한꺼번에 받습니다.';
      F.retroList.innerHTML = '';
      addRow(F.retroList, '아이맞이지원금 총액', '', won(res.grant.total));
      addRow(F.retroList, '이미 받은 첫만남이용권', '', '−' + won(res.retro.firstMeet), true);
      addRow(F.retroList, '이미 받은 부모급여', res.retro.h1Months + '개월', '−' + won(res.retro.parent), true);
      addRow(F.retroList, '7월 이후 받는 아이맞이 잔액', '', won(res.retro.grantLeft));
      addRow(F.retroList, '아동기본수당 1~6월 차액', res.retro.h1Months + '개월 × 10만 원', won(res.retro.basicBack));
      addRow(F.retroList, '7월분 아동기본수당' + (res.home ? ' + 가산' : ''), '별도 지급', won(res.basic.monthlyWithAddon), true);
    } else {
      F.retroCard.hidden = true;
    }

    /* 5) 시기별 흐름 표 */
    F.flowBody.innerHTML = '';
    A.timeline(res).forEach(function (row) {
      var tr = document.createElement('tr');
      var c1 = document.createElement('td');
      c1.setAttribute('data-l', '시기');
      var b1 = document.createElement('b');
      b1.textContent = row.when;
      c1.appendChild(b1);
      if (row.note) {
        var small = document.createElement('span');
        small.className = 'm-date';
        small.textContent = row.note;
        c1.appendChild(small);
      }
      tr.appendChild(c1);
      var c2 = document.createElement('td');
      c2.setAttribute('data-l', '받는 돈');
      c2.className = 'flow-what';
      c2.textContent = row.what;
      tr.appendChild(c2);
      var c3 = document.createElement('td');
      c3.setAttribute('data-l', '금액');
      var b3 = document.createElement('b');
      b3.textContent = won(row.amount);
      c3.appendChild(b3);
      tr.appendChild(c3);
      F.flowBody.appendChild(tr);
    });
    F.flowNote.textContent = res.caseType === 'retro'
      ? '아이맞이지원금 잔액과 아동기본수당 차액의 정산 시점·방법은 아직 확정되어 발표되지 않았습니다. 7월 이후 일괄 지급으로 예정되어 있습니다.'
      : '금액은 2027년 예산과 정부 개편방안 기준의 예상치입니다. 실제 지급일·신청 방법은 시행령에서 정해질 예정입니다.';

    /* 다음 단계 카드 문구 */
    if (window.YHNextStep) {
      var t = document.getElementById('nsTitle');
      if (t) {
        t.textContent = res.eligible
          ? res.rankName + ' 기준으로 정리했습니다 — 신청 전에 확인할 것'
          : '지금 받는 금액과 다음 아이의 지원금을 함께 보세요';
      }
      window.YHNextStep.set('tool', res.eligible
        ? { kicker: '이어서 계산', title: '어린이집 보내면 현금은 얼마 남나요', sub: '아동기본수당과 보육료 바우처를 나란히 비교합니다.', go: '보육료 계산 →' }
        : { kicker: '지금 제도', title: '부모급여·아동수당 이번 달 얼마', sub: '생년월일 하나로 이번 달 수당과 다음 접종·검진을 확인합니다.', go: '월령 계산기 →' });
      window.YHNextStep.note('계산 결과는 2027년 예산 기준 예상치입니다. 실제 지급 전 복지로 공지를 확인하세요.');
    }

    window.YH_SHARE_TEXT = res.eligible
      ? inp.year + '년 ' + inp.month + '월생 ' + res.rankName + ' · 아이맞이지원금 ' + manwon(res.grant.total)
        + ' + 아동기본수당 월 ' + manwon(res.basic.monthly) + ' → 13세까지 ' + manwon(res.total13)
      : inp.year + '년 ' + inp.month + '월생은 현행 제도 유지 · 아동수당 월 ' + manwon(A.CHILD_NOW) + ' (13세까지 ' + manwon(res.total13) + ')';

    save(inp);
  }

  /* ── 저장/복원 ──────────────────────────────────────── */
  function save(inp) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        y: inp.year, m: inp.month, rank: inp.rank, pref: inp.pref, care: inp.care
      }));
    } catch (e) { /* 저장 실패는 무시 */ }
  }

  function restore() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return;
    try {
      var d = JSON.parse(raw);
      if (!d || !d.y) return;
      if (!F.year.querySelector('option[value="' + d.y + '"]')) return;
      F.year.value = String(d.y);
      F.month.value = String(d.m);
      var radio = document.querySelector('input[name="rank"][value="' + d.rank + '"]');
      if (radio) radio.checked = true;
      F.region.value = d.pref ? 'pref' : 'basic';
      F.care.value = d.care === 'daycare' ? 'daycare' : 'home';
      syncToggles();
    } catch (e) { /* 무시 */ }
  }

  /* ── 옵션 채우기 ────────────────────────────────────── */
  function fillOptions() {
    F.year.innerHTML = '<option value="">연도</option>';
    for (var y = 2028; y >= 2022; y--) {
      var o = document.createElement('option');
      o.value = String(y);
      o.textContent = y + '년';
      F.year.appendChild(o);
    }
    F.month.innerHTML = '<option value="">월</option>';
    for (var m = 1; m <= 12; m++) {
      var om = document.createElement('option');
      om.value = String(m);
      om.textContent = m + '월';
      F.month.appendChild(om);
    }
  }

  /* ── 이벤트 ─────────────────────────────────────────── */
  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    render();
    F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  F.year.addEventListener('change', render);
  F.month.addEventListener('change', render);
  F.region.addEventListener('change', render);
  F.care.addEventListener('change', render);
  Array.prototype.forEach.call(document.querySelectorAll('input[name="rank"]'), function (el) {
    el.addEventListener('change', function () {
      syncToggles();
      render();
    });
  });

  F.demo.addEventListener('click', function () {
    F.year.value = '2027';
    F.month.value = '3';
    var r = document.querySelector('input[name="rank"][value="1"]');
    if (r) r.checked = true;
    F.region.value = 'basic';
    F.care.value = 'home';
    syncToggles();
    render();
    F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  F.reset.addEventListener('click', function () {
    F.year.value = '';
    F.month.value = '';
    var r = document.querySelector('input[name="rank"][value="1"]');
    if (r) r.checked = true;
    F.region.value = 'basic';
    F.care.value = 'home';
    syncToggles();
    try { localStorage.removeItem(KEY); } catch (e) { }
    render();
    F.copyDone.textContent = '';
  });

  function copyText(text) {
    return new Promise(function (resolve, reject) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(resolve, reject);
        return;
      }
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  function summaryText() {
    var inp = readInputs();
    if (!inp.picked) return '';
    var res = A.calc(inp);
    var lines = [
      '2027 아이맞이지원금·아동기본수당 계산 결과',
      inp.year + '년 ' + inp.month + '월생 · ' + res.rankName + ' · ' + res.regionName
    ];
    if (res.eligible) {
      lines.push('아이맞이지원금: ' + won(res.grant.total) + ' (분기 ' + won(res.grant.perQuarter) + ' × 4회)');
      lines.push('아동기본수당: 월 ' + won(res.basic.monthly) + ' (현금 ' + won(res.basic.cash) + ' + 상품권 ' + won(res.basic.gift) + ')');
      if (res.home) lines.push('0~1세 가정양육 가산: 월 ' + won(A.ADDON));
      if (res.caseType === 'retro') lines.push('7월 정산 차액: ' + won(res.retro.julyLump));
    } else {
      lines.push('아이맞이지원금: 대상 아님 (2026년 12월 31일 이전 출생)');
      lines.push('현행 아동수당: 월 ' + won(A.CHILD_NOW));
    }
    lines.push('13세까지 합계: ' + won(res.total13));
    lines.push('※ 2026년 12월 예산안 기준 예상치 · 국회 본회의 최종 통과 전');
    return lines.join('\n');
  }

  F.copyBtn.addEventListener('click', function () {
    var text = summaryText();
    if (!text) return;
    copyText(text).then(function () {
      F.copyDone.textContent = '결과를 복사했어요';
      setTimeout(function () { F.copyDone.textContent = ''; }, 2200);
    }, function () {
      F.copyDone.textContent = '복사하지 못했어요';
    });
  });

  F.printBtn.addEventListener('click', function () { window.print(); });

  /* ── 시작 ───────────────────────────────────────────── */
  fillOptions();
  restore();
  syncToggles();
  render();
})();
