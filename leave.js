/* ============================================================
   육아한눈 · leave.js — 육아휴직급여 · 6+6 부모육아휴직제 계산기
   기준 2026년
   근거: 고용보험법 제70조, 같은 법 시행령 제95조(육아휴직 급여)·
         제95조의3(출생 후 18개월 이내 자녀 특례·한부모 특례)
         [시행 2026. 9. 18.] — 상한·하한액과 6+6 상한은 2025. 1. 1. 이후
         사용한 기간부터 적용되는 금액입니다.
   모든 계산은 브라우저 안에서만 이루어지며, 입력값은 서버로 보내지 않습니다.
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 2026년 기준값 ─────────────────────────────────────── */
  var FLOOR = 700000;               // 월 하한액 — 모든 구간 공통
  var CAP_GENERAL_13 = 2500000;     // 일반 1~3개월
  var CAP_SINGLE_13 = 3000000;      // 한부모 1~3개월
  var CAP_46 = 2000000;             // 4~6개월
  var CAP_7PLUS = 1600000;          // 7개월째부터 종료일까지
  var SIXSIX_CAPS = [2500000, 2500000, 3000000, 3500000, 4000000, 4500000];
  var MAX_MONTHS = 18;              // 부모 각각 3개월 이상·한부모는 최대 1년 6개월

  /* ── 구간별 지급률·상한 ───────────────────────────────── */
  function ruleFor(month, mode) {
    if (month <= 3) return { rate: 1, cap: (mode === 'single' ? CAP_SINGLE_13 : CAP_GENERAL_13) };
    if (month <= 6) return { rate: 1, cap: CAP_46 };
    return { rate: 0.8, cap: CAP_7PLUS };
  }

  // 통상임금 × 지급률 → 상한 적용 → 하한(70만 원) 적용
  function amountFor(wage, rate, cap) {
    var gross = Math.round(wage * rate);
    var capped = gross > cap;
    var amount = capped ? cap : gross;
    var floored = false;
    if (amount < FLOOR) { amount = FLOOR; floored = true; }
    return { gross: gross, rate: rate, cap: cap, amount: amount, capped: capped, floored: floored };
  }

  /* ── 한 사람의 월별 급여 ───────────────────────────────
     mode: 'general' | 'sixsix' | 'single'
     commonMonths: 부모가 공통으로 사용한 기간(개월). 6+6 상한은 이 기간까지만.
  ─────────────────────────────────────────────────────── */
  function calcPerson(wage, months, mode, commonMonths) {
    var rows = [], total = 0, i, n, inSix, rule, a;
    for (i = 0; i < months; i++) {
      n = i + 1;
      inSix = (mode === 'sixsix' && i < 6 && i < commonMonths);
      rule = inSix ? { rate: 1, cap: SIXSIX_CAPS[i] } : ruleFor(n, mode);
      a = amountFor(wage, rule.rate, rule.cap);
      rows.push({
        n: n, rate: a.rate, cap: a.cap, gross: a.gross, amount: a.amount,
        capped: a.capped, floored: a.floored, sixsix: inSix
      });
      total += a.amount;
    }
    return { wage: wage, months: months, rows: rows, total: total };
  }

  function clampInt(v, min, max, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n) || n <= 0) n = fallback;
    return Math.min(max, Math.max(min, n));
  }

  /* ── 전체 계산 ─────────────────────────────────────────
     opts = { wage, months, mode, spouse: { wage, months } | null }
  ─────────────────────────────────────────────────────── */
  function calc(opts) {
    var mode = opts.mode || 'general';
    var wage = Math.max(0, Number(opts.wage) || 0);
    var months = clampInt(opts.months, 1, MAX_MONTHS, 12);
    var spouse = null;

    if (mode === 'sixsix' && opts.spouse && Number(opts.spouse.wage) > 0) {
      spouse = {
        wage: Math.max(0, Number(opts.spouse.wage) || 0),
        months: clampInt(opts.spouse.months, 1, MAX_MONTHS, 6)
      };
    }
    if (mode === 'single') spouse = null;      // 한부모 특례와 6+6은 함께 적용되지 않습니다

    var common = spouse ? Math.min(months, spouse.months) : 0;
    var self = calcPerson(wage, months, mode, common);
    var sp = spouse ? calcPerson(spouse.wage, spouse.months, 'sixsix', common) : null;

    return {
      mode: mode,
      self: self,
      spouse: sp,
      commonMonths: common,
      combinedTotal: self.total + (sp ? sp.total : 0)
    };
  }

  // 같은 지급률·상한이 이어지는 구간끼리 묶어 줍니다 (요약 카드용)
  function groupsOf(rows) {
    var out = [], cur = null;
    rows.forEach(function (r) {
      var key = r.rate + '|' + r.cap;
      if (!cur || cur.key !== key) {
        cur = {
          key: key, rate: r.rate, cap: r.cap, from: r.n, to: r.n, count: 1,
          amount: r.amount, capped: r.capped, floored: r.floored, sixsix: r.sixsix
        };
        out.push(cur);
      } else {
        cur.to = r.n;
        cur.count++;
      }
    });
    return out;
  }

  var API = {
    FLOOR: FLOOR,
    CAPS: { general13: CAP_GENERAL_13, single13: CAP_SINGLE_13, m46: CAP_46, m7: CAP_7PLUS },
    SIXSIX: SIXSIX_CAPS,
    MAX_MONTHS: MAX_MONTHS,
    ruleFor: ruleFor,
    amountFor: amountFor,
    calcPerson: calcPerson,
    calc: calc,
    groupsOf: groupsOf
  };

  root.ParentalLeave = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  if (typeof document === 'undefined') return;   // 노드 등 DOM 없는 환경에서는 계산 모듈만

  /* ============================================================
     화면
     ============================================================ */
  var KEY = 'yuka-leave:v1';
  var $ = function (id) { return document.getElementById(id); };

  var F = {
    form: $('calc'),
    wage: $('wage'),
    months: $('months'),
    start: $('startDate'),
    six: $('sixsixOk'),
    sixCard: $('sixsixCard'),
    spouseWage: $('spouseWage'),
    spouseMonths: $('spouseMonths'),
    single: $('single'),
    hint: $('emptyHint'),
    demo: $('demoBtn'),
    results: $('results'),
    dash: $('dash'),
    selfTotal: $('selfTotal'),
    selfSub: $('selfSub'),
    selfGroups: $('selfGroups'),
    splitCard: $('splitCard'),
    splitTotal: $('splitTotal'),
    splitSub: $('splitSub'),
    splitBar: $('splitBar'),
    splitLegend: $('splitLegend'),
    splitGroups: $('splitGroups'),
    mbarBox: $('mbarBox'),
    mbarNote: $('mbarNote'),
    monthTable: $('monthTable'),
    monthBody: $('monthBody'),
    tableNote: $('tableNote'),
    reset: $('reset'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function manwon(n) {
    var v = Math.round(n / 10000);
    return v.toLocaleString('ko-KR') + '만 원';
  }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function parseWage(s) {
    var d = digits(s);
    return d ? parseInt(d, 10) : 0;
  }
  function comma(n) {
    return n ? Number(n).toLocaleString('ko-KR') : '';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function addMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  }
  function dmy(d) { return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); }
  function md(d) { return pad(d.getMonth() + 1) + '.' + pad(d.getDate()); }

  function monthRange(start, i) {
    if (!start) return '';
    var a = addMonths(start, i);
    var b = new Date(addMonths(start, i + 1).getTime() - 86400000);
    var head = (a.getFullYear() !== b.getFullYear()) ? dmy(a) : md(a);
    return head + '~' + md(b);
  }

  function parseDate(v) {
    if (!v) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }

  /* ── 입력값 읽기 ──────────────────────────────────────── */
  function readInputs() {
    var six = !!F.six.checked && !F.single.checked;
    return {
      wage: parseWage(F.wage.value),
      months: clampInt(F.months.value, 1, MAX_MONTHS, 12),
      start: parseDate(F.start.value),
      single: !!F.single.checked,
      six: six,
      spouseWage: parseWage(F.spouseWage.value),
      spouseMonths: clampInt(F.spouseMonths.value, 1, MAX_MONTHS, 6)
    };
  }

  function modeOf(inp) {
    if (inp.single) return 'single';
    if (inp.six) return 'sixsix';
    return 'general';
  }

  /* ── 그리기 ───────────────────────────────────────────── */
  function render(inp) {
    var mode = modeOf(inp);
    var data = calc({
      wage: inp.wage,
      months: inp.months,
      mode: mode,
      spouse: inp.six ? { wage: inp.spouseWage, months: inp.spouseMonths } : null
    });

    F.results.hidden = false;
    F.hint.hidden = true;

    /* 1) 본인 총액 */
    F.selfTotal.textContent = won(data.self.total);
    var avg = Math.round(data.self.total / data.self.months);
    F.selfSub.textContent = inp.months + '개월 · 세전 금액(비과세) · 월평균 ' + manwon(avg);
    F.selfGroups.innerHTML = groupsOf(data.self.rows).map(function (g) {
      var label = (g.from === g.to) ? g.from + '개월차' : g.from + '~' + g.to + '개월';
      var tag = g.sixsix ? ' · 6+6' : '';
      var mark = g.capped ? '상한 적용' : (g.floored ? '하한 70만 원' : '통상임금 기준');
      return '<li><span>' + label + ' (' + Math.round(g.rate * 100) + '%' + tag + ')' +
        '<small>' + mark + '</small></span><b>' + manwon(g.amount) + '</b></li>';
    }).join('');

    /* 2) 6+6 합산 */
    if (data.spouse) {
      F.splitCard.hidden = false;
      F.dash.classList.remove('solo');
      F.splitTotal.textContent = won(data.combinedTotal);
      F.splitSub.textContent = '본인 ' + manwon(data.self.total) + ' + 배우자 ' + manwon(data.spouse.total) +
        ' · 공통 사용 ' + data.commonMonths + '개월';
      var wSelf = data.combinedTotal ? (data.self.total / data.combinedTotal * 100) : 0;
      F.splitBar.innerHTML = '<span style="width:' + wSelf.toFixed(1) + '%"></span>' +
        '<span style="width:' + (100 - wSelf).toFixed(1) + '%"></span>';
      F.splitLegend.innerHTML =
        '<li><i style="background:var(--sage)"></i>본인 <b>' + manwon(data.self.total) + '</b></li>' +
        '<li><i style="background:var(--sage-mid)"></i>배우자 <b>' + manwon(data.spouse.total) + '</b></li>';
      F.splitGroups.innerHTML = groupsOf(data.spouse.rows).map(function (g) {
        var label = (g.from === g.to) ? g.from + '개월차' : g.from + '~' + g.to + '개월';
        var mark = g.capped ? '상한 적용' : (g.floored ? '하한 70만 원' : '통상임금 기준');
        return '<li><span>배우자 ' + label + ' (' + Math.round(g.rate * 100) + '%)' +
          '<small>' + mark + '</small></span><b>' + manwon(g.amount) + '</b></li>';
      }).join('');
    } else {
      F.splitCard.hidden = true;
      F.dash.classList.add('solo');
    }

    /* 3) 월별 막대 */
    var max = 0;
    data.self.rows.concat(data.spouse ? data.spouse.rows : []).forEach(function (r) {
      if (r.amount > max) max = r.amount;
    });
    F.mbarBox.innerHTML = data.self.rows.map(function (r) {
      var h = max ? Math.max(6, r.amount / max * 100) : 0;
      var cls = r.sixsix ? ' is-six' : '';
      var title = r.n + '개월차 ' + won(r.amount);
      return '<div class="mbar' + cls + '" title="' + title + '">' +
        '<span style="height:' + h.toFixed(1) + '%"></span><em>' + r.n + '</em></div>';
    }).join('');
    F.mbarNote.textContent = '본인 월별 수령액' + (data.spouse ? ' · 두 사람 합계는 아래 표에서' : '') +
      ' · 최고 ' + manwon(max);

    /* 4) 월별 표 */
    renderTable(data, inp);

    /* 5) 다음 단계 카드 — 휴직 기간·금액에 맞춰 */
    if (window.YHNextStep) {
      var perMonth = Math.round(data.self.total / data.self.months);
      YHNextStep.set('ledger', {
        title: '휴직 ' + inp.months + '개월 — 달마다 ' + manwon(perMonth),
        sub: '월별 수령액과 양육비를 한 장에 적는 플래너(6,900원)입니다.'
      });
    }
    window.YH_SHARE_TEXT = '육아휴직 ' + inp.months + '개월 급여 ' + won(data.self.total) +
      ' (월평균 ' + manwon(Math.round(data.self.total / data.self.months)) + ')';

    F._data = data;
    F._mode = mode;
    F._inp = inp;
  }

  function renderTable(data, inp) {
    var hasSpouse = !!data.spouse;
    var rows = [];
    var len = Math.max(data.self.months, hasSpouse ? data.spouse.months : 0);

    for (var i = 0; i < len; i++) {
      var s = data.self.rows[i];
      var p = hasSpouse ? data.spouse.rows[i] : null;
      var cells = '';

      var range = monthRange(inp.start, i);
      cells += '<td data-l="">' + (i + 1) + '개월차' +
        (range ? '<span class="m-date">' + range + '</span>' : '') + '</td>';

      if (s) {
        cells += '<td data-l="본인 지급률">' + Math.round(s.rate * 100) + '%' +
          (s.sixsix ? ' <span class="chip six">6+6</span>' : '') + '</td>';
        cells += '<td data-l="상한액">' + manwon(s.cap) + '</td>';
        cells += '<td data-l="본인">' + '<b>' + won(s.amount) + '</b>' +
          (s.capped ? ' <span class="chip">상한</span>' : (s.floored ? ' <span class="chip today">하한</span>' : '')) +
          '</td>';
      } else {
        cells += '<td data-l="본인 지급률">—</td><td data-l="상한액">—</td><td data-l="본인">—</td>';
      }

      if (hasSpouse) {
        cells += '<td data-l="배우자">' + (p ? '<b>' + won(p.amount) + '</b>' +
          (p.capped ? ' <span class="chip">상한</span>' : (p.floored ? ' <span class="chip today">하한</span>' : '')) : '—') + '</td>';
        cells += '<td data-l="합계">' + (s && p ? '<b>' + won(s.amount + p.amount) + '</b>' : (s ? won(s.amount) : (p ? won(p.amount) : '—'))) + '</td>';
      }

      rows.push('<tr>' + cells + '</tr>');
    }

    F.monthBody.innerHTML = rows.join('');
    F.monthTable.classList.toggle('is-six', hasSpouse);

    var note;
    if (data.mode === 'single') {
      note = '한부모 특례: 첫 3개월 통상임금 100%(상한 300만 원), 4~6개월 100%(상한 200만 원), 7개월부터 80%(상한 160만 원).';
    } else if (data.mode === 'sixsix') {
      note = '6+6 부모육아휴직제: 두 사람이 공통으로 사용한 ' + data.commonMonths +
        '개월까지 위 상한(250·250·300·350·400·450만 원)을 적용하고, 그 뒤는 일반 구간 상한을 적용합니다.';
    } else {
      note = '일반 육아휴직급여: 1~3개월 100%(상한 250만 원), 4~6개월 100%(상한 200만 원), 7개월부터 80%(상한 160만 원).';
    }
    F.tableNote.textContent = note;
  }

  /* ── 결과 복사용 글 ───────────────────────────────────── */
  function summaryText() {
    var d = F._data, inp = F._inp;
    if (!d) return '';
    var modeName = d.mode === 'single' ? '한부모 특례' : (d.mode === 'sixsix' ? '6+6 부모육아휴직제' : '일반');
    var lines = [];
    lines.push('육아휴직급여 예상 (2026년 기준 · ' + modeName + ')');
    lines.push('· 월 통상임금 ' + won(inp.wage) + ' / ' + inp.months + '개월');
    if (inp.start) lines.push('· 휴직 시작일 ' + dmy(inp.start));
    lines.push('· 본인 총 수령액 ' + won(d.self.total) + ' (세전·비과세)');
    groupsOf(d.self.rows).forEach(function (g) {
      var label = (g.from === g.to) ? g.from + '개월차' : g.from + '~' + g.to + '개월';
      lines.push('  - ' + label + ' ' + won(g.amount) + ' (상한 ' + won(g.cap) + ')');
    });
    if (d.spouse) {
      lines.push('· 배우자 총 수령액 ' + won(d.spouse.total) + ' / ' + d.spouse.months + '개월');
      lines.push('· 두 사람 합산 ' + won(d.combinedTotal));
    }
    lines.push('※ 고용보험법 시행령 제95조·제95조의3 기준 참고값. 실제 지급액은 고용센터 결정에 따릅니다.');
    return lines.join('\n');
  }

  /* ── 저장 / 복원 ──────────────────────────────────────── */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        wage: F.wage.value, months: F.months.value, start: F.start.value,
        six: F.six.checked, spouseWage: F.spouseWage.value, spouseMonths: F.spouseMonths.value,
        single: F.single.checked
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 그냥 넘어갑니다 */ }
  }

  function restore() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return false;
    var v;
    try { v = JSON.parse(raw); } catch (e) { return false; }
    if (!v) return false;
    if (v.wage) F.wage.value = comma(parseWage(v.wage));
    if (v.months) F.months.value = clampInt(v.months, 1, MAX_MONTHS, 12);
    if (v.start) F.start.value = v.start;
    if (v.spouseWage) F.spouseWage.value = comma(parseWage(v.spouseWage));
    if (v.spouseMonths) F.spouseMonths.value = clampInt(v.spouseMonths, 1, MAX_MONTHS, 6);
    F.six.checked = !!v.six;
    F.single.checked = !!v.single;
    return true;
  }

  function syncToggles() {
    F.sixCard.hidden = !F.six.checked || F.single.checked;
    var sixLine = F.six.closest('.toggle-card');
    var singleLine = F.single.closest('.toggle-card');
    if (sixLine) sixLine.classList.toggle('is-on', F.six.checked && !F.single.checked);
    if (singleLine) singleLine.classList.toggle('is-on', F.single.checked);
    F.sixCard.classList.toggle('is-off', F.single.checked);
  }

  function update(options) {
    syncToggles();
    var inp = readInputs();
    if (!inp.wage) {
      F.results.hidden = true;
      F.hint.hidden = false;
      F._data = null;
      return;
    }
    render(inp);
    if (!options || !options.silent) save();
  }

  /* ── 이벤트 ───────────────────────────────────────────── */
  function fillMonths(sel, def) {
    var html = '';
    for (var i = 1; i <= MAX_MONTHS; i++) {
      html += '<option value="' + i + '"' + (i === def ? ' selected' : '') + '>' + i + '개월' +
        (i === 12 ? ' (기본)' : '') + '</option>';
    }
    sel.innerHTML = html;
  }

  fillMonths(F.months, 12);
  fillMonths(F.spouseMonths, 6);

  F.wage.addEventListener('input', function () {
    var n = parseWage(F.wage.value);
    F.wage.value = comma(n);
    update();
  });
  F.spouseWage.addEventListener('input', function () {
    var n = parseWage(F.spouseWage.value);
    F.spouseWage.value = comma(n);
    update();
  });
  ['change', 'input'].forEach(function (ev) {
    F.months.addEventListener(ev, function () { update(); });
    F.spouseMonths.addEventListener(ev, function () { update(); });
    F.start.addEventListener(ev, function () { update(); });
  });
  F.six.addEventListener('change', function () {
    if (F.six.checked && F.single.checked) F.single.checked = false;
    update();
  });
  F.single.addEventListener('change', function () {
    if (F.single.checked && F.six.checked) F.six.checked = false;
    update();
  });

  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    update();
    if (F.wage.value) F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  F.demo.addEventListener('click', function () {
    F.wage.value = comma(3000000);
    F.months.value = '12';
    F.start.value = '';
    F.six.checked = false;
    F.single.checked = false;
    update();
  });

  F.reset.addEventListener('click', function () {
    F.wage.value = '';
    F.spouseWage.value = '';
    F.start.value = '';
    F.months.value = '12';
    F.spouseMonths.value = '6';
    F.six.checked = false;
    F.single.checked = false;
    try { localStorage.removeItem(KEY); } catch (e) { }
    update({ silent: true });
    F.wage.focus();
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
  var restored = restore();
  if (!F.months.value) F.months.value = '12';
  if (!F.spouseMonths.value) F.spouseMonths.value = '6';
  if (restored && F.wage.value) update({ silent: true });
  else syncToggles();
})(typeof window !== 'undefined' ? window : this);
