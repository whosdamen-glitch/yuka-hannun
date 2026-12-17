/* ============================================================
   육아한눈 — 월령별 가이드 페이지 스크립트 (month/month.js)
   - 이번 달 백분위 즉석 판정 (성장도표 L·M·S 로 계산, 브라우저 안에서만)
   - 체크 상태를 localStorage 에 저장
   - 공유 문구 설정
   데이터(YH_GROWTH)는 month-data.js 에서 먼저 불러옵니다.
   ============================================================ */
(function () {
  'use strict';

  var body = document.body;
  var MONTH = parseInt(body.getAttribute('data-month'), 10);
  if (isNaN(MONTH)) return;

  var KEY_INPUT = 'yuka-month-input:v1';
  var KEY_CHECKS = 'yuka-month-checks:v1';

  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* 저장소를 못 쓰는 브라우저면 그냥 넘어갑니다 */ }
  }
  function load(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  /* ── 통계 도구 ─────────────────────────────────────────── */
  function normCdf(z) {
    // Abramowitz & Stegun 근사식(오차 7.5e-8)
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function zFromLMS(x, L, M, S) {
    if (Math.abs(L) < 1e-9) return Math.log(x / M) / S;
    return (Math.pow(x / M, L) - 1) / (L * S);
  }
  function pctFromLMS(x, L, M, S) {
    return normCdf(zFromLMS(x, L, M, S)) * 100;
  }

  function pctBand(p) {
    if (p >= 97) return '또래에서 큰 편 (상위 3% 안)';
    if (p >= 90) return '또래보다 조금 큰 편 (상위 10% 안)';
    if (p >= 75) return '평균보다 큰 편';
    if (p >= 25) return '또래 평균 근처';
    if (p >= 10) return '평균보다 작은 편';
    if (p >= 3) return '또래보다 조금 작은 편 (하위 10% 안)';
    return '성장도표 3백분위 미만';
  }
  function fmtPct(p) {
    if (p < 0.5) return '1';
    if (p > 99.5) return '99';
    return String(Math.round(p));
  }

  var PLACEHOLDER = '';

  var el = {
    form: document.getElementById('pctForm'),
    sexInputs: document.querySelectorAll('input[name="pctSex"]'),
    height: document.getElementById('pctHeight'),
    weight: document.getElementById('pctWeight'),
    out: document.getElementById('pctResult'),
    reset: document.getElementById('pctReset')
  };

  if (el.out) PLACEHOLDER = el.out.innerHTML;

  // month-data.js 는 [L, M, S, P3, P50, P97] 배열로 담겨 있습니다.
  function lms(row) {
    if (!row) return null;
    if (Array.isArray(row)) {
      return { L: row[0], M: row[1], S: row[2], P3: row[3], P50: row[4], P97: row[5] };
    }
    return row;
  }

  function growth(sex) {
    var g = window.YH_GROWTH;
    return g && g[sex] ? g[sex] : null;
  }

  function rowHtml(kind, sex, value) {
    var g = growth(sex);
    if (!g) return '';
    var row = lms(g[kind][String(MONTH)]);
    if (!row) return '';
    var p = pctFromLMS(value, row.L, row.M, row.S);
    var pct = fmtPct(p);
    var isLow = p < 3;
    var isHigh = p > 97;
    var label = pctBand(p);
    var unit = kind === 'height' ? 'cm' : 'kg';
    var ref = kind === 'height' ? row.P50 + 'cm' : row.P50 + 'kg';
    var range = kind === 'height' ? (row.P3 + '~' + row.P97 + 'cm') : (row.P3 + '~' + row.P97 + 'kg');
    var warn = '';
    if (isLow || isHigh) {
      warn = '<p class="pct-warn">' + (isLow ? '3백분위 미만' : '97백분위 초과') +
        '이라 성장도표의 흔한 범위를 벗어납니다. 한 번 잰 값만으로 판단하지 말고, 영유아 건강검진에서 성장 흐름을 함께 확인하세요.</p>';
    }
    return '' +
      '<div class="pct-row">' +
        '<div>' +
          '<p class="pct-big">' + pct + '백분위<small>' + (kind === 'height' ? ' 키' : ' 몸무게') + '</small></p>' +
          '<p class="pct-label">' + label + '</p>' +
        '</div>' +
        '<p class="pct-sub">또래 100명 중 ' + pct + '번째쯤 · 입력값 ' + value + unit + '</p>' +
      '</div>' +
      '<div class="pct-bar" aria-hidden="true">' +
        '<span class="fill" style="width:' + Math.max(1, Math.min(100, p)) + '%"></span>' +
        '<span class="mark" style="left:' + Math.max(0, Math.min(100, p)) + '%"></span>' +
      '</div>' +
      '<div class="pct-scale"><span>0</span><span>3</span><span>50</span><span>97</span><span>100</span></div>' +
      '<p class="pct-ref">이번 달 ' + (sex === 'boys' ? '남아' : '여아') + ' ' + (kind === 'height' ? '키' : '몸무게') +
        ' 50백분위는 <b>' + ref + '</b>, 흔한 범위(3~97백분위)는 <b>' + range + '</b>입니다.</p>' +
      warn;
  }

  function render() {
    if (!el.out) return;
    var sex = 'boys';
    for (var i = 0; i < el.sexInputs.length; i++) {
      if (el.sexInputs[i].checked) { sex = el.sexInputs[i].value; break; }
    }
    var h = parseFloat((el.height && el.height.value || '').replace(',', '.'));
    var w = parseFloat((el.weight && el.weight.value || '').replace(',', '.'));
    var msgs = [];
    if (isNaN(h) && isNaN(w)) {
      msgs.push('<p class="pct-note">키나 몸무게 중 하나만 넣어도 결과가 나옵니다.</p>');
    }
    if (!isNaN(h) && (h < 30 || h > 120)) { msgs.push('<p class="pct-warn">키는 30~120cm 사이로 넣어 주세요.</p>'); h = NaN; }
    if (!isNaN(w) && (w < 1 || w > 30)) { msgs.push('<p class="pct-warn">몸무게는 1~30kg 사이로 넣어 주세요.</p>'); w = NaN; }

    var html = '<h2>우리 아이 ' + MONTH + '개월 백분위</h2>';
    if (!isNaN(h)) html += rowHtml('height', sex, h);
    if (!isNaN(w)) html += rowHtml('weight', sex, w);
    if (!isNaN(h) && !isNaN(w)) {
      var g = growth(sex);
      if (g) {
        var hr = lms(g.height[String(MONTH)]);
        var wr = lms(g.weight[String(MONTH)]);
        var ph = pctFromLMS(h, hr.L, hr.M, hr.S);
        var pw = pctFromLMS(w, wr.L, wr.M, wr.S);
        var diff = ph - pw;
        var shape;
        if (diff >= 25) shape = '키에 비해 몸무게가 적은 편입니다. 잘 먹고 활동량이 많은 아이에게 흔합니다.';
        else if (diff <= -25) shape = '키에 비해 몸무게가 많은 편입니다. 성장 흐름과 식사량을 함께 살펴보세요.';
        else shape = '키와 몸무게가 균형을 이루는 편입니다.';
        html += '<p class="pct-note"><b>체형</b> · ' + shape + '</p>';
      }
    }
    html += msgs.join('');
    if (MONTH === 24) {
      html += '<p class="pct-note">24개월부터는 서서 잰 키를 기준으로 합니다. 누워서 잰 키보다 1cm 안팎 작게 나오는 것이 정상입니다.</p>';
    }
    html += '<p class="pct-note">백분위는 같은 성별·같은 월령 아이 100명 중 몇 번째쯤인지를 뜻합니다. 50백분위가 목표는 아니며, 한 번의 측정보다 검진 때마다 이어지는 성장 흐름이 더 중요합니다.</p>';

    el.out.innerHTML = html;
    el.out.hidden = false;
    store(KEY_INPUT, { sex: sex, height: isNaN(h) ? '' : h, weight: isNaN(w) ? '' : w });
  }

  if (el.form) {
    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      render();
      if (el.out && !el.out.hidden) {
        el.out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    if (el.reset) {
      el.reset.addEventListener('click', function () {
        if (el.height) el.height.value = '';
        if (el.weight) el.weight.value = '';
        if (el.out) { el.out.innerHTML = PLACEHOLDER; el.out.hidden = false; }
        store(KEY_INPUT, null);
        if (el.height) el.height.focus();
      });
    }
  }

  // 이전에 넣은 값을 그대로 채워 둡니다(같은 기기에서만).
  var saved = load(KEY_INPUT);
  if (saved) {
    if (saved.sex) {
      for (var s = 0; s < el.sexInputs.length; s++) {
        el.sexInputs[s].checked = el.sexInputs[s].value === saved.sex;
      }
    }
    if (el.height && saved.height) el.height.value = saved.height;
    if (el.weight && saved.weight) el.weight.value = saved.weight;
  }

  /* ── 체크리스트 ────────────────────────────────────────── */
  var boxes = document.querySelectorAll('.todo-item input[type="checkbox"]');
  var bar = document.querySelector('.todo-progress .bar-t span');
  var countEl = document.getElementById('todoCount');
  var checks = load(KEY_CHECKS) || {};

  function syncProgress() {
    var total = boxes.length;
    var done = 0;
    for (var i = 0; i < total; i++) if (boxes[i].checked) done++;
    if (bar) bar.style.width = (total ? (done / total) * 100 : 0) + '%';
    if (countEl) countEl.textContent = done + ' / ' + total + ' 완료';
  }

  for (var b = 0; b < boxes.length; b++) {
    var id = boxes[b].getAttribute('data-check');
    if (id && checks[id]) boxes[b].checked = true;
    boxes[b].addEventListener('change', function () {
      var key = this.getAttribute('data-check');
      var map = load(KEY_CHECKS) || {};
      if (this.checked) map[key] = 1;
      else delete map[key];
      store(KEY_CHECKS, map);
      syncProgress();
    });
  }
  syncProgress();

  var clearBtn = document.getElementById('todoClear');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      for (var i = 0; i < boxes.length; i++) boxes[i].checked = false;
      store(KEY_CHECKS, null);
      syncProgress();
    });
  }

  /* ── 공유 문구 ─────────────────────────────────────────── */
  var h1 = document.querySelector('.m-hero h1');
  if (h1) {
    var bh = window.YH_GROWTH ? lms(window.YH_GROWTH.boys.height[String(MONTH)]) : null;
    var bw = window.YH_GROWTH ? lms(window.YH_GROWTH.boys.weight[String(MONTH)]) : null;
    var p50h = bh ? bh.P50 : null;
    var p50w = bw ? bw.P50 : null;
    window.YH_SHARE_TEXT = MONTH + '개월 아기 키·몸무게 백분위부터 접종·수당까지 한 화면에 정리했어요' +
      (p50h ? ' (남아 평균 키 ' + p50h + 'cm · 몸무게 ' + p50w + 'kg)' : '');
  }
})();
