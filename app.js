/* ============================================================
   육아한눈 · app.js
   - 모든 계산은 브라우저 안에서만 수행합니다.
   - 기준: 2026년 12월 (부모급여·아동수당·첫만남이용권 / 질병관리청 표준예방접종일정표 2026 / NHIS 영유아 건강검진)
   ============================================================ */
(function () {
  'use strict';

  /* ── 상수 ─────────────────────────────────────────────── */
  var KEY = 'yuka-hannun:v1';
  var MS_DAY = 86400000;

  var REGION = {
    metro:     { label: '수도권',       amount: 100000 },
    nonmetro:  { label: '비수도권',     amount: 105000 },
    priority:  { label: '인구감소지역(우대)', amount: 110000 },
    special:   { label: '인구감소지역(특별)', amount: 120000 }
  };

  // 2026년 부모급여 / 영유아보육료 단가
  var PARENT_BENEFIT = { m0: 1000000, m1: 500000 };
  var DAYCARE_FEE    = { m0: 584000,  m1: 515000  };

  // 아동수당 지급 연령 상한(만 나이 미만) — 아동수당법 부칙
  function allowanceCap(year) {
    if (year <= 2025) return 8;
    if (year === 2026) return 9;
    if (year === 2027) return 10;
    if (year === 2028) return 11;
    if (year === 2029) return 12;
    return 13;
  }

  /* ── 날짜 도구 ────────────────────────────────────────── */
  function strip(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function ymd(d) {
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function ymdKo(d) {
    var w = '일월화수목금토'[d.getDay()];
    return ymd(d) + ' (' + w + ')';
  }
  function ymdInput(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function ymKo(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  }
  function firstOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function daysBetween(a, b) { return Math.round((strip(b) - strip(a)) / MS_DAY); }
  function monthsBetween(birth, ref) {
    if (ref < birth) return 0;
    var m = (ref.getFullYear() - birth.getFullYear()) * 12 + (ref.getMonth() - birth.getMonth());
    if (addMonths(birth, m) > ref) m--;
    return m;
  }
  // 달(월)만 비교하는 차이 — 음수도 그대로 돌려줍니다(태어나기 전 계산용)
  function monthDiff(a, b) {
    return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  }
  function won(n) {
    if (n === null || n === undefined) return '—';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function manwon(n) {
    var v = Math.round(n / 10000);
    return v.toLocaleString('ko-KR') + '만 원';
  }

  /* ── 예방접종 일정 (질병관리청 표준예방접종일정표 2026) ──
     from : {m: 개월} 또는 {d: 일}
     endM : 그 개월이 되기 전날까지 (기간의 끝, exclusive 월)
     endD : 그 일이 되기 전날까지 (exclusive 일)
  ───────────────────────────────────────────────────────── */
  var VACCINES = [
    { id: 'hepb1', name: 'B형간염', dose: '1차', time: '출생 시', from: { d: 0 }, note: '출생 직후 접종' },
    { id: 'bcg',   name: '결핵(BCG, 피내용)', dose: '1회', time: '생후 4주 이내', from: { d: 0 }, endD: 29 },
    { id: 'hepb2', name: 'B형간염', dose: '2차', time: '생후 1개월', from: { m: 1 } },

    { id: 'dtap1', name: 'DTaP (디프테리아·파상풍·백일해)', dose: '1차', time: '생후 2개월', from: { m: 2 }, group: 'm2' },
    { id: 'ipv1',  name: '폴리오 (IPV)', dose: '1차', time: '생후 2개월', from: { m: 2 }, group: 'm2' },
    { id: 'hib1',  name: 'b형 헤모필루스 인플루엔자 (Hib)', dose: '1차', time: '생후 2개월', from: { m: 2 }, group: 'm2' },
    { id: 'pcv1',  name: '폐렴구균 (PCV)', dose: '1차', time: '생후 2개월', from: { m: 2 }, group: 'm2' },
    { id: 'rv1',   name: '로타바이러스', dose: '1차', time: '생후 2개월', from: { m: 2 }, group: 'm2', note: '경구 투여' },

    { id: 'dtap2', name: 'DTaP', dose: '2차', time: '생후 4개월', from: { m: 4 }, group: 'm4' },
    { id: 'ipv2',  name: '폴리오 (IPV)', dose: '2차', time: '생후 4개월', from: { m: 4 }, group: 'm4' },
    { id: 'hib2',  name: 'b형 헤모필루스 인플루엔자 (Hib)', dose: '2차', time: '생후 4개월', from: { m: 4 }, group: 'm4' },
    { id: 'pcv2',  name: '폐렴구균 (PCV)', dose: '2차', time: '생후 4개월', from: { m: 4 }, group: 'm4' },
    { id: 'rv2',   name: '로타바이러스', dose: '2차', time: '생후 4개월', from: { m: 4 }, group: 'm4' },

    { id: 'dtap3', name: 'DTaP', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6' },
    { id: 'ipv3',  name: '폴리오 (IPV)', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6' },
    { id: 'hib3',  name: 'b형 헤모필루스 인플루엔자 (Hib)', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6' },
    { id: 'pcv3',  name: '폐렴구균 (PCV)', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6' },
    { id: 'hepb3', name: 'B형간염', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6' },
    { id: 'rv3',   name: '로타바이러스', dose: '3차', time: '생후 6개월', from: { m: 6 }, group: 'm6', onlyRota3: true },
    { id: 'flu',   name: '인플루엔자', dose: '매년', time: '생후 6개월부터', from: { m: 6 }, note: '첫해는 4주 간격 2회', recurring: true },

    { id: 'hib4',  name: 'b형 헤모필루스 인플루엔자 (Hib)', dose: '4차', time: '생후 12~15개월', from: { m: 12 }, endM: 16, group: 'm12' },
    { id: 'pcv4',  name: '폐렴구균 (PCV)', dose: '4차', time: '생후 12~15개월', from: { m: 12 }, endM: 16, group: 'm12' },
    { id: 'mmr1',  name: 'MMR (홍역·유행성이하선염·풍진)', dose: '1차', time: '생후 12~15개월', from: { m: 12 }, endM: 16, group: 'm12' },
    { id: 'var1',  name: '수두', dose: '1회', time: '생후 12~15개월', from: { m: 12 }, endM: 16, group: 'm12' },
    { id: 'hepa1', name: 'A형간염', dose: '1차', time: '생후 12~23개월', from: { m: 12 }, endM: 24, group: 'm12' },
    { id: 'jev1',  name: '일본뇌염', dose: '1차', time: '생후 12~23개월', from: { m: 12 }, endM: 24, group: 'm12' },

    { id: 'dtap4', name: 'DTaP', dose: '4차', time: '생후 15~18개월', from: { m: 15 }, endM: 19 },

    { id: 'hepa2', name: 'A형간염', dose: '2차', time: '생후 18~23개월', from: { m: 18 }, endM: 24, note: '1차 접종 6~18개월 후' },
    { id: 'jev2i', name: '일본뇌염 (불활성화)', dose: '2차', time: '1차 1개월 후', from: { m: 13 }, endM: 24, onlyJev: 'inact', note: '1차 접종일 기준' },

    { id: 'jev3i', name: '일본뇌염 (불활성화)', dose: '3차', time: '생후 24~35개월', from: { m: 24 }, endM: 36, onlyJev: 'inact', note: '2차 접종 11개월 후' },
    { id: 'jev2l', name: '일본뇌염 (생백신)', dose: '2차', time: '생후 24~35개월', from: { m: 24 }, endM: 36, onlyJev: 'live', note: '1차 접종 12개월 후' },

    { id: 'dtap5', name: 'DTaP', dose: '5차', time: '만 4~6세', from: { m: 48 }, endM: 84, group: 'y4' },
    { id: 'ipv4',  name: '폴리오 (IPV)', dose: '4차', time: '만 4~6세', from: { m: 48 }, endM: 84, group: 'y4' },
    { id: 'mmr2',  name: 'MMR', dose: '2차', time: '만 4~6세', from: { m: 48 }, endM: 84, group: 'y4' },

    { id: 'jev4i', name: '일본뇌염 (불활성화)', dose: '4차', time: '만 6세', from: { m: 72 }, endM: 84, onlyJev: 'inact' },

    { id: 'tdap',  name: 'Tdap (파상풍·디프테리아·백일해)', dose: '6차', time: '만 11~12세', from: { m: 132 }, endM: 156 },
    { id: 'jev5i', name: '일본뇌염 (불활성화)', dose: '5차', time: '만 12세', from: { m: 144 }, endM: 156, onlyJev: 'inact' },
    { id: 'hpv',   name: '사람유두종바이러스 (HPV)', dose: '1~2차', time: '만 11~12세 여아', from: { m: 132 }, endM: 156 }
  ];

  /* ── 영유아 건강검진 (국민건강보험공단) ───────────────── */
  var CHECKS = [
    { id: 'chk1', name: '영유아 건강검진 1차', time: '생후 14~35일', from: { d: 14 }, endD: 36 },
    { id: 'chk2', name: '영유아 건강검진 2차', time: '생후 4~6개월', from: { m: 4 }, endM: 7 },
    { id: 'chk3', name: '영유아 건강검진 3차', time: '생후 9~12개월', from: { m: 9 }, endM: 13 },
    { id: 'chk4', name: '영유아 건강검진 4차', time: '생후 18~24개월', from: { m: 18 }, endM: 25 },
    { id: 'chk5', name: '영유아 건강검진 5차', time: '생후 30~36개월', from: { m: 30 }, endM: 37 },
    { id: 'chk6', name: '영유아 건강검진 6차', time: '생후 42~48개월', from: { m: 42 }, endM: 49 },
    { id: 'chk7', name: '영유아 건강검진 7차', time: '생후 54~60개월', from: { m: 54 }, endM: 61 },
    { id: 'chk8', name: '영유아 건강검진 8차', time: '생후 66~71개월', from: { m: 66 }, endM: 72 },
    { id: 'den1', name: '구강검진 1차', time: '생후 18~29개월', from: { m: 18 }, endM: 30, dental: true },
    { id: 'den2', name: '구강검진 2차', time: '생후 30~41개월', from: { m: 30 }, endM: 42, dental: true },
    { id: 'den3', name: '구강검진 3차', time: '생후 42~53개월', from: { m: 42 }, endM: 54, dental: true },
    { id: 'den4', name: '구강검진 4차', time: '생후 54~65개월', from: { m: 54 }, endM: 66, dental: true }
  ];

  /* ── 상태 ─────────────────────────────────────────────── */
  var state = {
    birth: '',
    region: 'metro',
    order: 'first',
    care: 'home',
    rota: '3',
    jev: 'inact',
    hidePast: false,
    done: {}
  };
  var today = strip(new Date());

  /* ── DOM ──────────────────────────────────────────────── */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var el = {
    form: $('#calc'),
    birth: $('#birth'),
    region: $('#region'),
    order: $('#order'),
    care: $('#care'),
    rota: $('#rota'),
    jev: $('#jev'),
    reset: $('#reset'),
    results: $('#results'),
    emptyHint: $('#emptyHint'),
    ageMain: $('#ageMain'),
    ageSub: $('#ageSub'),
    ageMarks: $('#ageMarks'),
    monthTotal: $('#monthTotal'),
    monthSub: $('#monthSub'),
    monthBreakdown: $('#monthBreakdown'),
    moduleBar: $('#moduleBar'),
    nextTodo: $('#nextTodo'),
    totalCash: $('#totalCash'),
    totalHeading: $('#totalHeading'),
    totalBreakdown: $('#totalBreakdown'),
    vacBody: $('#vacBody'),
    chkBody: $('#chkBody'),
    progBar: $('#progBar'),
    progText: $('#progText'),
    cntVac: $('#cntVac'),
    cntChk: $('#cntChk'),
    moneyKv: $('#moneyKv'),
    copyBtn: $('#copyBtn'),
    printBtn: $('#printBtn'),
    copyDone: $('#copyDone'),
    tabVac: $('#tab-vac'),
    tabChk: $('#tab-chk'),
    panelVac: $('#panel-vac'),
    panelChk: $('#panel-chk'),
    condSummary: $('#condSummary'),
    vacSummary: $('#vacSummary'),
    hidePast: $('#hidePast'),
    pickedDate: $('#pickedDate'),
    birthHelp: $('#birth-help')
  };

  /* ── 저장 ─────────────────────────────────────────────── */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        birth: state.birth, region: state.region, order: state.order,
        care: state.care, rota: state.rota, jev: state.jev, hidePast: state.hidePast, done: state.done
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 그냥 넘어갑니다 */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(s.birth || '')) state.birth = s.birth;
        if (REGION[s.region]) state.region = s.region;
        if (s.order === 'first' || s.order === 'second' || s.order === 'third') state.order = s.order;
        if (['home', 'daycare0', 'daycare12'].indexOf(s.care) >= 0) state.care = s.care;
        if (s.rota === '2' || s.rota === '3') state.rota = s.rota;
        if (s.jev === 'inact' || s.jev === 'live') state.jev = s.jev;
        state.hidePast = !!s.hidePast;
        if (s.done && typeof s.done === 'object') state.done = s.done;
      }
    } catch (e) { /* 무시 */ }
  }

  /* ── 계산 ─────────────────────────────────────────────── */
  function parseBirth() {
    if (!state.birth) return null;
    var p = state.birth.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }

  function ageOf(birth) {
    var totalDays = daysBetween(birth, today);
    var months = monthsBetween(birth, today);
    var anchor = addMonths(birth, months);
    var days = totalDays >= 0 ? daysBetween(anchor, today) : 0;
    return {
      totalDays: totalDays,
      months: months,
      days: days,
      weeks: Math.floor(totalDays / 7),
      remDays: totalDays % 7
    };
  }

  // 부모급여: 출생월부터 24개월
  function parentBenefit(birth) {
    var bm = firstOfMonth(birth);
    var rows = [], cash = 0, voucher = 0;
    for (var i = 0; i < 24; i++) {
      var base = i < 12 ? PARENT_BENEFIT.m0 : PARENT_BENEFIT.m1;
      var fee = i < 12 ? DAYCARE_FEE.m0 : DAYCARE_FEE.m1;
      var inDaycare = state.care === 'daycare0' || (state.care === 'daycare12' && i >= 12);
      var v = inDaycare ? Math.min(fee, base) : 0;
      var c = base - v;
      cash += c; voucher += v;
      rows.push({ i: i, month: addMonths(bm, i), cash: c, voucher: v, base: base });
    }
    var curIdx = monthDiff(bm, firstOfMonth(today));
    var cur = (curIdx >= 0 && curIdx < 24) ? rows[curIdx] : null;
    var remaining = 0, remainingVoucher = 0;
    for (var j = Math.max(curIdx, 0); j < 24; j++) {
      remaining += rows[j].cash;
      remainingVoucher += rows[j].voucher;
    }
    return {
      total: cash, voucher: voucher, rows: rows, cur: cur, curIdx: curIdx,
      remaining: remaining, remainingVoucher: remainingVoucher
    };
  }

  // 아동수당: 출생월부터 지급 연령 상한까지
  function childAllowance(birth) {
    var amt = REGION[state.region].amount;
    var bm = firstOfMonth(birth);
    var rows = [];
    for (var i = 0; i < 12 * 14; i++) {
      var d = addMonths(bm, i);
      var ageYears = Math.floor(i / 12);
      if (ageYears >= allowanceCap(d.getFullYear())) break;
      rows.push({ i: i, month: d });
    }
    var curIdx = monthDiff(bm, firstOfMonth(today));
    var remaining = 0;
    for (var j = 0; j < rows.length; j++) {
      if (rows[j].i >= curIdx) remaining += amt;
    }
    var last = rows.length ? rows[rows.length - 1].month : null;
    return {
      amount: amt, months: rows.length, total: rows.length * amt,
      rows: rows, last: last, remaining: remaining,
      first24: Math.min(24, rows.length) * amt
    };
  }

  function firstMeet(birth) {
    if (birth < new Date(2024, 0, 1)) return 0;
    if (birth >= new Date(2027, 0, 1)) return 0; // 개편 제도로 대체
    return state.order === 'first' ? 2000000 : 3000000; // 둘째·셋째 이상 300만 원
  }

  // 출생 순위 표기
  var ORDER_LABEL = { first: '첫째', second: '둘째', third: '셋째 이상' };

  // 2027년 1월 1일 이후 출생아: 아이맞이지원금 + 아동기본수당 (예정)
  // 아이맞이지원금 — 첫째 1,000만 · 둘째 1,200만 · 셋째 이상 1,500만 원, 우대지역 500만 원 추가
  function newPlan(birth) {
    if (birth < new Date(2027, 0, 1)) return null;
    var priority = state.region === 'priority' || state.region === 'special';
    var base = state.order === 'third' ? 15000000 : (state.order === 'second' ? 12000000 : 10000000);
    var grant = base + (priority ? 5000000 : 0);
    var baseMonthly = priority ? 300000 : 200000;
    var monthly01 = baseMonthly + (state.care === 'home' ? 300000 : 0);
    return {
      grant: grant, base: base, orderLabel: ORDER_LABEL[state.order] || '첫째',
      baseMonthly: baseMonthly, monthly01: monthly01, priority: priority
    };
  }

  // 일정 행 → 실제 날짜
  function expand(row, birth) {
    var start = row.from.m != null ? addMonths(birth, row.from.m) : addDays(birth, row.from.d);
    var end = null;
    if (row.endM != null) end = addDays(addMonths(birth, row.endM), -1);
    else if (row.endD != null) end = addDays(birth, row.endD - 1);
    // 끝이 정해지지 않은 접종은 '권장 시기'를 3개월로 보고 상태만 판단합니다.
    var softEnd = end || addMonths(start, 3);
    return { start: start, end: end, softEnd: softEnd };
  }

  function statusOf(start, softEnd, recurring) {
    if (recurring) {
      if (today < start) return { k: 'soon', label: 'D-' + daysBetween(today, start), dday: daysBetween(today, start) };
      return { k: 'now', label: '매년' };
    }
    if (today > softEnd) return { k: 'past', label: '시기 지남' };
    if (today >= start) {
      if (daysBetween(today, start) === 0) return { k: 'now', label: '오늘부터' };
      return { k: 'now', label: '지금 시기' };
    }
    return { k: 'soon', label: 'D-' + daysBetween(today, start), dday: daysBetween(today, start) };
  }

  function vaccineRows(birth) {
    var out = [];
    for (var i = 0; i < VACCINES.length; i++) {
      var v = VACCINES[i];
      if (v.onlyRota3 && state.rota !== '3') continue;
      if (v.onlyJev && v.onlyJev !== state.jev) continue;
      if (v.id === 'jev2i' && state.jev !== 'inact') continue;
      var ex = expand(v, birth);
      out.push({
        id: 'v:' + v.id, kind: '접종', name: v.name, dose: v.dose, time: v.time,
        note: v.note, start: ex.start, end: ex.end, group: v.group,
        st: statusOf(ex.start, ex.softEnd, v.recurring)
      });
    }
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  function checkRows(birth) {
    var out = [];
    for (var i = 0; i < CHECKS.length; i++) {
      var c = CHECKS[i];
      var ex = expand(c, birth);
      out.push({
        id: 'c:' + c.id, kind: '검진', name: c.name, dose: '', time: c.time,
        start: ex.start, end: ex.end, dental: !!c.dental,
        st: statusOf(ex.start, ex.softEnd)
      });
    }
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  /* ── 렌더 ─────────────────────────────────────────────── */
  function render() {
    var birth = parseBirth();
    if (el.pickedDate && el.birthHelp) {
      if (birth) {
        var age0 = ageOf(birth);
        el.pickedDate.textContent = birth.getFullYear() + '년 ' + (birth.getMonth() + 1) + '월 ' + birth.getDate() + '일' +
          (age0.totalDays < 0 ? ' 출산예정 · 태어나기까지 D-' + Math.abs(age0.totalDays) : '생 · 생후 ' + age0.totalDays + '일');
        el.pickedDate.hidden = false;
        el.birthHelp.hidden = true;
      } else {
        el.pickedDate.hidden = true;
        el.birthHelp.hidden = false;
      }
    }
    if (!birth) {
      el.results.hidden = true;
      el.emptyHint.hidden = false;
      renderTables([], []);
      renderProgress([], []);
      renderPicks(null);
      return;
    }
    el.results.hidden = false;
    el.emptyHint.hidden = true;

    var age = ageOf(birth);
    var pb = parentBenefit(birth);
    var ca = childAllowance(birth);
    var fm = firstMeet(birth);
    var np = newPlan(birth);
    var vacs = vaccineRows(birth);
    var chks = checkRows(birth);

    renderAge(birth, age);
    renderMoney(birth, age, pb, ca, fm, np);
    renderTodo(vacs, chks, birth);
    renderTotal(pb, ca, fm, np);
    renderTables(vacs, chks);
    renderProgress(vacs, chks);
    renderKv(birth, pb, ca, fm, np, age);
    renderPicks(age.months);
    renderNext(age);
  }

  /* 다음 단계 카드 — 아이 월령에 맞는 준비물·PDF·계산기로 잇습니다 */
  var NEXT_PRODUCTS = {
    baby: {
      href: 'https://smartstore.naver.com/whozlife/products/13957847639?utm_source=yukahannun&utm_medium=nextstep&utm_campaign=index',
      title: '수유·수면·예방접종 올인원 기록지',
      sub: '신생아 때부터 하루 기록이 가장 오래 남습니다.'
    },
    food: {
      href: 'https://smartstore.naver.com/whozlife/products/13957851917?utm_source=yukahannun&utm_medium=nextstep&utm_campaign=index',
      title: '6~18개월 이유식 식단표',
      sub: '초기·중기·후기 식단과 알레르기 반응을 함께 적는 표입니다.'
    },
    play: {
      href: 'https://smartstore.naver.com/whozlife/products/13957861601?utm_source=yukahannun&utm_medium=nextstep&utm_campaign=index',
      title: '12~24개월 오감놀이·언어발달 활동지',
      sub: '집에서 바로 쓰는 놀이 카드 40장과 주간 활동지입니다.'
    },
    care: {
      href: 'https://smartstore.naver.com/whozlife/products/13957854478?utm_source=yukahannun&utm_medium=nextstep&utm_campaign=index',
      title: '어린이집 입소 준비물 체크리스트',
      sub: '첫 등원 전 2주 루틴까지 정리한 체크리스트입니다.'
    }
  };

  function renderNext(age) {
    var m = age.totalDays < 0 ? 0 : age.months;
    var band = m <= 6 ? '0~6개월' : m <= 12 ? '7~12개월' : m <= 24 ? '13~24개월' : '24개월 이후';
    var key = m <= 6 ? 'baby' : m <= 12 ? 'food' : m <= 24 ? 'play' : 'care';
    var p = NEXT_PRODUCTS[key];
    if (window.YHNextStep) {
      YHNextStep.set('pick', { sub: '지금 ' + band + ' 단계 카드를 맨 위에 올려 두었습니다.' });
      YHNextStep.set('product', { href: p.href, title: p.title, sub: p.sub });
    }
    var money = el.monthTotal ? el.monthTotal.textContent : '';
    window.YH_SHARE_TEXT = age.totalDays < 0
      ? '출산예정 D-' + Math.abs(age.totalDays) + ' · 태어나면 받는 육아수당 미리 계산'
      : (m >= 24
        ? '우리 아이 ' + Math.floor(m / 12) + '세 ' + (m % 12) + '개월 · 이번 달 육아수당 ' + money
        : '우리 아이 ' + m + '개월 · 이번 달 육아수당 ' + money);
  }

  /* 월령별 준비물 — 지금 단계 카드 강조 */
  function renderPicks(months) {
    var bands = $$('.pick-band');
    if (!bands.length) return;
    var key = null;
    if (typeof months === 'number') {
      if (months <= 6) key = '0';
      else if (months <= 12) key = '7';
      else if (months <= 24) key = '13';
    }
    bands.forEach(function (band) {
      var on = key !== null && band.getAttribute('data-band') === key;
      band.classList.toggle('is-now', on);
      var chip = band.querySelector('.pick-now');
      if (chip) chip.hidden = !on;
    });
  }

  function renderAge(birth, age) {
    if (age.totalDays < 0) {
      el.ageMain.textContent = '태어나기까지 D-' + Math.abs(age.totalDays);
      el.ageSub.textContent = '출산예정일 ' + ymdKo(birth) + ' 기준으로 일정을 계산했습니다.';
    } else {
      var ageTxt;
      if (age.months >= 24) {
        ageTxt = Math.floor(age.months / 12) + '세 ' + (age.months % 12) + '개월' + (age.days ? ' ' + age.days + '일' : '');
      } else {
        ageTxt = age.months + '개월' + (age.days ? ' ' + age.days + '일' : '');
      }
      el.ageMain.textContent = ageTxt;
      el.ageSub.textContent = '생후 ' + age.totalDays.toLocaleString('ko-KR') + '일 · ' + age.weeks + '주 ' + age.remDays + '일 · 태어난 날 ' + ymd(birth);
    }

    var marks = [];
    var d100 = addDays(birth, 99);
    var d200 = addDays(birth, 199);
    var first = addMonths(birth, 12);
    var second = addMonths(birth, 24);
    function mark(label, date) {
      var d = daysBetween(today, date);
      var txt = d === 0 ? '오늘' : (d > 0 ? 'D-' + d : '지남');
      return { label: label, value: ymd(date), txt: txt, soon: d >= 0 && d <= 30 };
    }
    // 앞으로 오는 기념일만 (이미 지난 100일·첫돌은 다시 보여주지 않습니다)
    var all = [
      mark('100일', d100), mark('200일', d200),
      mark('첫돌', first), mark('두돌', second)
    ].filter(function (m) { return m.txt !== '지남'; });
    if (all.length < 2) {
      // 돌이 지난 아이는 다음 생일을 대신 보여줍니다
      var nextBday = addMonths(birth, 12 * (Math.floor(age.months / 12) + 1));
      if (!all.some(function (m) { return m.value === ymd(nextBday); })) {
        all.push(mark((Math.floor(age.months / 12) + 1) + '번째 생일', nextBday));
      }
    }
    marks = all.slice(0, 3);
    el.ageMarks.innerHTML = marks.map(function (m) {
      return '<li class="' + (m.soon ? 'soon' : '') + '"><span>' + m.label + ' · ' + m.value + '</span><b>' + m.txt + '</b></li>';
    }).join('');
  }

  function renderMoney(birth, age, pb, ca, fm, np) {
    var cur = pb.cur;
    var unborn = age.totalDays < 0;
    var curCash = cur && !unborn ? cur.cash : 0;
    var curVoucher = cur && !unborn ? cur.voucher : 0;
    var monthTotal = curCash + (unborn ? 0 : ca.amount);

    el.monthTotal.textContent = won(monthTotal);
    var sub = [];
    if (age.totalDays < 0) {
      sub.push('아직 태어나기 전이라 이번 달 지급액은 없습니다.');
    } else if (cur) {
      sub.push('부모급여 ' + manwon(curCash) + ' + 아동수당 ' + manwon(ca.amount));
      if (curVoucher) sub.push('보육료 바우처 ' + manwon(curVoucher) + '은 어린이집으로 갑니다');
    } else {
      sub.push('부모급여는 만 2세(24개월)까지라 지금은 아동수당만 들어옵니다');
    }
    el.monthSub.textContent = sub.join(' · ');

    var allowance = unborn ? 0 : ca.amount;
    var total = (curCash + curVoucher) + allowance;
    el.moduleBar.innerHTML = '';
    var a = document.createElement('span'), b = document.createElement('span');
    a.style.width = total ? (curCash / total * 100) + '%' : '0%';
    b.style.width = total ? (allowance / total * 100) + '%' : '0%';
    el.moduleBar.appendChild(a); el.moduleBar.appendChild(b);

    el.monthBreakdown.innerHTML =
      '<li><span><i style="background:var(--sage)"></i>부모급여</span><b>' + won(curCash) + '</b></li>' +
      '<li><span><i style="background:var(--sage-mid)"></i>아동수당</span><b>' + won(allowance) + '</b></li>' +
      (curVoucher ? '<li><span><i style="background:var(--line-strong)"></i>보육료 바우처(현금 아님)</span><b>' + won(curVoucher) + '</b></li>' : '');
  }

  function pickNext(vacs, chks, n) {
    var all = vacs.concat(chks).filter(function (r) {
      return !state.done[r.id] && !/인플루엔자/.test(r.name) && r.st.k !== 'past';
    });
    all.forEach(function (r) {
      r._dist = r.st.k === 'now' ? daysBetween(r.start, today) : (r.st.dday || 0);
    });
    all.sort(function (a, b) { return a._dist - b._dist; });
    return all.slice(0, n);
  }

  function renderTodo(vacs, chks, birth) {
    var picks = pickNext(vacs, chks, 2);

    if (!picks.length) {
      el.nextTodo.innerHTML = '<p class="todo-empty">지금 챙길 접종·검진이 없습니다. 다음 일정은 아래 표에서 확인하세요.</p>';
      return;
    }
    el.nextTodo.innerHTML = picks.map(function (r) {
      var dd = r.st.k === 'now' ? 'NOW' : 'D-' + r.st.dday;
      var when = r.end
        ? ymd(r.start) + ' ~ ' + ymd(r.end)
        : ymd(r.start);
      return '<div class="todo ' + (r.st.k === 'now' ? 'now' : '') + '">' +
        '<span class="t-dday">' + dd + '</span>' +
        '<span class="t-body">' +
          '<span class="t-kind">' + r.kind + '</span>' +
          '<span class="t-name">' + r.name + (r.dose ? ' ' + r.dose : '') + '</span>' +
          '<span class="t-when">' + when + ' · ' + r.time + '</span>' +
        '</span></div>';
    }).join('');
  }

  function renderTotal(pb, ca, fm, np) {
    if (np) {
      el.totalHeading.textContent = '태어나면 받게 되는 지원금 (예정)';
      el.totalCash.textContent = won(np.grant);
      el.totalBreakdown.innerHTML =
        '<li><span>아이맞이지원금 · ' + np.orderLabel + (np.priority ? ' · 우대지역 가산 포함' : '') +
          ' (1년간 분기 지급)</span><b>' + won(np.grant) + '</b></li>' +
        '<li><span>아동기본수당 (0~1세 월)</span><b>' + won(np.monthly01) + '</b></li>' +
        '<li><span>아동기본수당 (2세 이후 월)</span><b>' + won(np.baseMonthly) + '</b></li>' +
        '<li class="soon"><span>2027.1.1 이후 출생아 · 2027.7 시행 예정</span><b>예상</b></li>';
      return;
    }
    el.totalHeading.textContent = '태어나서 24개월까지';
    var cash = pb.total + ca.first24;
    el.totalCash.textContent = won(cash);
    el.totalBreakdown.innerHTML =
      '<li><span>부모급여 (0세 100만 + 1세 50만)</span><b>' + won(pb.total) + '</b></li>' +
      '<li><span>아동수당 (24개월)</span><b>' + won(ca.first24) + '</b></li>' +
      (fm ? '<li class="extra"><span>첫만남이용권 (바우처, 합계 제외)</span><b>' + won(fm) + '</b></li>' : '') +
      (state.care === 'home'
        ? '<li class="extra"><span>24개월 이후 가정양육수당 (월 10만)</span><b>별도</b></li>'
        : '<li class="extra"><span>보육료 바우처 (현금 아님)</span><b>' + won(pb.voucher) + '</b></li>');
  }

  function dateCell(r) {
    if (!r.end || daysBetween(r.start, r.end) === 0) return ymd(r.start);
    return ymd(r.start) + '<span class="v-range">~ ' + ymd(r.end) + '까지</span>';
  }

  function tableRow(r) {
    var done = !!state.done[r.id];
    var cls = [];
    if (done) cls.push('is-done');
    else if (r.st.k === 'now') cls.push('is-now');
    if (state.hidePast && r.st.k === 'past') cls.push('is-hidden');
    return '<tr class="' + cls.join(' ') + '">' +
      '<td class="c-chk"><input type="checkbox" class="chk" data-id="' + r.id + '"' + (done ? ' checked' : '') +
        ' aria-label="' + r.name + ' ' + (r.dose || '') + ' 완료 표시"></td>' +
      '<td><span class="v-name">' + r.name + '</span>' + (r.dose ? ' <span class="v-dose">' + r.dose + '</span>' : '') +
        (r.note ? '<span class="v-range">' + r.note + '</span>' : '') + '</td>' +
      '<td class="v-time">' + r.time + '</td>' +
      '<td class="v-date">' + dateCell(r) + '</td>' +
      '<td><span class="chip ' + (done ? 'past' : r.st.k) + '">' + (done ? '완료' : r.st.label) + '</span></td>' +
      '</tr>';
  }

  function renderTables(vacs, chks) {
    if (!vacs.length) {
      el.vacBody.innerHTML = '<tr class="row-empty"><td colspan="5">생년월일을 넣어 주세요.</td></tr>';
      el.chkBody.innerHTML = '<tr class="row-empty"><td colspan="5">생년월일을 넣어 주세요.</td></tr>';
      return;
    }
    el.vacBody.innerHTML = vacs.map(tableRow).join('');
    el.chkBody.innerHTML = chks.map(tableRow).join('');
    $$('.chk').forEach(function (box) {
      box.addEventListener('change', function () {
        var id = box.getAttribute('data-id');
        if (box.checked) state.done[id] = true; else delete state.done[id];
        save();
        render();
      });
    });
  }

  function renderProgress(vacs, chks) {
    var all = vacs.concat(chks);
    if (!all.length) {
      el.progBar.style.width = '0%';
      el.progText.textContent = '생년월일을 넣으면 진행률이 표시됩니다.';
      el.cntVac.textContent = '';
      el.cntChk.textContent = '';
      return;
    }
    var doneAll = all.filter(function (r) { return state.done[r.id]; }).length;
    el.progBar.style.width = (all.length ? doneAll / all.length * 100 : 0) + '%';
    el.progText.textContent = '전체 ' + all.length + '항목 중 ' + doneAll + '개 완료';

    var vDone = vacs.filter(function (r) { return state.done[r.id]; }).length;
    var cDone = chks.filter(function (r) { return state.done[r.id]; }).length;
    el.cntVac.textContent = vDone + '/' + vacs.length;
    el.cntChk.textContent = cDone + '/' + chks.length;
  }

  function renderKv(birth, pb, ca, fm, np, age) {
    var unborn = age.totalDays < 0;
    if (np) {
      el.moneyKv.innerHTML = kvRow('아이맞이지원금 (예정)', won(np.grant), true,
          np.orderLabel + (np.priority ? ' · 우대지역 500만 원 추가' : '') + ' · 1년간 분기 4회') +
        kvRow('아동기본수당 0~1세 (월, 예정)', won(np.monthly01), true, '가정양육 가산 포함') +
        kvRow('아동기본수당 2세 이후 (월, 예정)', won(np.baseMonthly), false, '현금 50% + 상품권 50%') +
        kvRow('적용 시점', '2027.1.1 이후 출생아 소급 적용', false, '2027.7 시행 · 세부 법개정 심사 중');
      return;
    }
    var cur = pb.cur;
    var rows = '';
    rows += kvRow('부모급여 (이번 달)', unborn ? '출생 후 지급' : (cur ? won(cur.cash) : '지급 종료'), !unborn && !!cur && cur.cash > 0,
      unborn ? '태어난 달부터 매월 25일' : (cur ? (cur.i < 12 ? '0세 구간 · 월 100만 원' : '1세 구간 · 월 50만 원') : '만 2세까지 지급'));
    rows += kvRow('아동수당 (월)', won(ca.amount), true, REGION[state.region].label);
    rows += kvRow('부모급여 24개월 합계', won(pb.total), true,
      state.care === 'home' ? '가정양육 기준' : '보육료 차액 반영');
    rows += kvRow('아동수당 총 예상', won(ca.total), false,
      ca.last ? ca.months + '개월 · ' + ymKo(ca.last) + '까지' : '');
    rows += kvRow('첫만남이용권', fm ? won(fm) : '해당 없음', !!fm,
      fm ? '국민행복카드 포인트 · 출생 2년 내 사용' : '2024년 이후 출생아 대상');
    rows += kvRow('앞으로 남은 부모급여', won(pb.remaining), false,
      age.totalDays < 0 ? '태어난 달부터' : '이번 달 포함');
    el.moneyKv.innerHTML = rows;
  }

  function kvRow(label, value, hi, sub) {
    return '<div><dt>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</dt>' +
      '<dd class="' + (hi ? 'hi' : '') + '">' + value + '</dd></div>';
  }

  /* ── 공유 · 인쇄 ──────────────────────────────────────── */
  function summaryText() {
    var birth = parseBirth();
    if (!birth) return '';
    var age = ageOf(birth);
    var pb = parentBenefit(birth);
    var ca = childAllowance(birth);
    var fm = firstMeet(birth);
    var vacs = vaccineRows(birth);
    var chks = checkRows(birth);
    var next = pickNext(vacs, chks, 1)[0];
    var lines = [
      '[육아한눈] ' + ymd(birth) + '생',
      '· 생후 ' + age.totalDays + '일 (' + age.months + '개월 ' + age.days + '일)',
      '· 이번 달 육아수당 ' + won(((pb.cur && pb.cur.cash) || 0) + ca.amount),
      '· 24개월 현금 합계 ' + won(pb.total + ca.first24),
      next ? '· 다음 일정 ' + next.name + ' ' + (next.dose || '') + ' ' + ymd(next.start) : '',
      'https://yukahannun.com/'
    ];
    return lines.filter(Boolean).join('\n');
  }

  function flash(msg) {
    el.copyDone.textContent = msg;
    setTimeout(function () { el.copyDone.textContent = ''; }, 2200);
  }

  /* ── 이벤트 ───────────────────────────────────────────── */
  function syncState() {
    state.birth = el.birth.value;
    state.region = el.region.value;
    state.order = el.order.value;
    state.care = el.care.value;
    state.rota = el.rota.value;
    state.jev = el.jev.value;
    state.hidePast = el.hidePast.checked;
  }

  function fillForm() {
    el.birth.value = state.birth;
    el.region.value = state.region;
    el.order.value = state.order;
    el.care.value = state.care;
    el.rota.value = state.rota;
    el.jev.value = state.jev;
    el.hidePast.checked = state.hidePast;
  }

  function onChange() {
    syncState();
    save();
    render();
    updateSummaries();
  }

  function updateSummaries() {
    var regionTxt = { metro: '수도권', nonmetro: '비수도권', priority: '인구감소(우대)', special: '인구감소(특별)' };
    var careTxt = { home: '가정양육', daycare0: '어린이집', daycare12: '첫돌부터 어린이집' };
    var orderTxt = ORDER_LABEL[state.order] || '첫째';
    if (el.condSummary) {
      el.condSummary.textContent = regionTxt[state.region] + ' · ' + orderTxt + ' · ' + careTxt[state.care];
    }
    if (el.vacSummary) {
      el.vacSummary.textContent = '로타 ' + state.rota + '회 · 일본뇌염 ' + (state.jev === 'inact' ? '사백신' : '생백신');
    }
  }

  load();
  fillForm();
  render();
  updateSummaries();

  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    onChange();
    if (!state.birth) { el.birth.focus(); return; }
    el.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  ['change', 'input'].forEach(function (evt) {
    el.birth.addEventListener(evt, onChange);
    el.region.addEventListener(evt, onChange);
    el.order.addEventListener(evt, onChange);
    el.care.addEventListener(evt, onChange);
    el.rota.addEventListener(evt, onChange);
    el.jev.addEventListener(evt, onChange);
  });
  el.hidePast.addEventListener('change', onChange);

  el.reset.addEventListener('click', function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state.birth = ''; state.region = 'metro'; state.order = 'first';
    state.care = 'home'; state.rota = '3'; state.jev = 'inact';
    state.hidePast = false; state.done = {};
    fillForm();
    render();
    updateSummaries();
    flash('저장된 입력을 지웠습니다');
    el.birth.focus();
  });

  el.copyBtn.addEventListener('click', function () {
    var text = summaryText();
    if (!text) { flash('먼저 생년월일을 넣어 주세요'); return; }
    if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
      navigator.share({ title: '육아한눈 계산 결과', text: text }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash('복사했어요'); },
        function () { flash('복사할 수 없는 브라우저예요'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); flash('복사했어요'); } catch (e) { flash('복사 실패'); }
      document.body.removeChild(ta);
    }
  });

  el.printBtn.addEventListener('click', function () { window.print(); });

  function setTab(which) {
    var isVac = which === 'vac';
    el.tabVac.classList.toggle('is-on', isVac);
    el.tabChk.classList.toggle('is-on', !isVac);
    el.tabVac.setAttribute('aria-selected', isVac ? 'true' : 'false');
    el.tabChk.setAttribute('aria-selected', isVac ? 'false' : 'true');
    el.panelVac.hidden = !isVac;
    el.panelChk.hidden = isVac;
  }
  el.tabVac.addEventListener('click', function () { setTab('vac'); });
  el.tabChk.addEventListener('click', function () { setTab('chk'); });
})();
