/* ============================================================
   육아한눈 — 준비물 체크리스트 (prep.js)
   - 체크 상태를 localStorage 에 저장하고 진행률을 계산합니다.
   - 탭(단계) · 필수만 보기 · 미구매만 보기 · 검색을 함께 적용합니다.
   - 저장되는 것은 체크한 품목 id 뿐이고 서버로 보내지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'yh-prep-v1';
  var root = document.getElementById('prepGroups');
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll('.pitem'));
  var groups = Array.prototype.slice.call(root.querySelectorAll('.pgroup'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.ptab'));
  var fEss = document.getElementById('fEss');
  var fUnbought = document.getElementById('fUnbought');
  var fQ = document.getElementById('fQ');
  var elDone = document.getElementById('pDone');
  var elTotal = document.getElementById('pTotal');
  var elBar = document.getElementById('pBar');
  var elSub = document.getElementById('pSub');
  var elVisible = document.getElementById('pVisible');
  var elEmpty = document.getElementById('pEmpty');

  var state = { tab: 'all', ess: false, unbought: false, q: '' };
  var done = {};
  var elMini = document.getElementById('pMini');
  var miniRows = [];

  function buildMini() {
    if (!elMini) return;
    elMini.innerHTML = '';
    miniRows = [];
    groups.forEach(function (g) {
      var h = g.querySelector('h3');
      var li = document.createElement('li');
      li.innerHTML = '<span class="pm-name"></span><span class="pm-bar"><span></span></span><span class="pm-n"></span>';
      li.querySelector('.pm-name').textContent = h ? h.textContent.trim() : '';
      elMini.appendChild(li);
      miniRows.push({ cat: g.getAttribute('data-cat'), li: li, bar: li.querySelector('.pm-bar span'), n: li.querySelector('.pm-n') });
    });
  }

  /* ── 저장 ─────────────────────────────────────────── */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1,
        done: Object.keys(done),
        tab: state.tab,
        ess: state.ess,
        unbought: state.unbought
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 이번 방문에서만 동작합니다. */ }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return;
    try {
      var o = JSON.parse(raw);
      if (!o) return;
      if (o.done && o.done.length) {
        o.done.forEach(function (id) { done[id] = true; });
      }
      if (o.tab && document.getElementById('g-' + o.tab)) state.tab = o.tab;
      state.ess = !!o.ess;
      state.unbought = !!o.unbought;
    } catch (e) { /* 깨진 값은 무시 */ }
  }

  /* ── 토스트 ───────────────────────────────────────── */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.querySelector('.share-toast');
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'share-toast';
        toastEl.setAttribute('role', 'status');
        document.body.appendChild(toastEl);
      }
    }
    toastEl.textContent = msg;
    requestAnimationFrame(function () { toastEl.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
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

  /* ── 필터 ─────────────────────────────────────────── */
  function passesItem(el) {
    if (state.tab !== 'all' && el.getAttribute('data-cat') !== state.tab) return false;
    if (state.ess && el.getAttribute('data-ess') !== '1') return false;
    if (state.unbought && el.classList.contains('is-done')) return false;
    if (state.q) {
      var hay = (el.getAttribute('data-name') || '') + ' ' + (el.textContent || '');
      if (hay.toLowerCase().indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function applyFilter() {
    var shown = 0;
    groups.forEach(function (g) {
      var n = 0;
      Array.prototype.forEach.call(g.querySelectorAll('.pitem'), function (el) {
        var ok = passesItem(el);
        el.hidden = !ok;
        if (ok) { n++; shown++; }
      });
      g.hidden = n === 0;
    });
    elEmpty.hidden = shown !== 0;
    elVisible.textContent = shown + '개 표시' + (shown !== items.length ? ' / ' + items.length : '');
  }

  /* ── 진행률 ───────────────────────────────────────── */
  function updateProgress() {
    var total = items.length;
    var n = items.filter(function (el) { return el.classList.contains('is-done'); }).length;
    var essTotal = 0, essDone = 0;
    items.forEach(function (el) {
      if (el.getAttribute('data-ess') === '1') {
        essTotal++;
        if (el.classList.contains('is-done')) essDone++;
      }
    });
    if (elDone) elDone.textContent = n;
    if (elTotal) elTotal.textContent = total;
    if (elBar) elBar.style.width = (total ? (n / total) * 100 : 0).toFixed(1) + '%';
    if (elSub) {
      elSub.textContent = n === total
        ? '필수 ' + essTotal + '개 포함, ' + total + '개를 모두 준비했어요'
        : '필수 ' + essTotal + '개 중 ' + essDone + '개 완료';
    }

    // 탭·그룹별 완료 수
    var byCat = {};
    items.forEach(function (el) {
      var c = el.getAttribute('data-cat');
      byCat[c] = byCat[c] || { t: 0, d: 0 };
      byCat[c].t++;
      if (el.classList.contains('is-done')) byCat[c].d++;
    });
    tabs.forEach(function (b) {
      var c = b.getAttribute('data-cat');
      var s = c === 'all'
        ? { t: total, d: n }
        : (byCat[c] || { t: 0, d: 0 });
      var num = b.querySelector('.ptab-n');
      if (num) num.textContent = s.d ? s.d + '/' + s.t : String(s.t);
    });
    groups.forEach(function (g) {
      var c = g.getAttribute('data-cat');
      var s = byCat[c] || { t: 0, d: 0 };
      var el = g.querySelector('.pgroup-done');
      if (el) el.textContent = s.d + ' / ' + s.t + ' 완료';
    });
    miniRows.forEach(function (r) {
      var s = byCat[r.cat] || { t: 0, d: 0 };
      r.bar.style.width = (s.t ? (s.d / s.t) * 100 : 0).toFixed(1) + '%';
      r.n.textContent = s.d + '/' + s.t;
      r.li.classList.toggle('is-full', s.t > 0 && s.d === s.t);
    });

    window.YH_SHARE_TEXT = '출산·조리원 준비물 ' + total + '개 중 ' + n + '개 준비 완료 — 육아한눈 체크리스트';
  }

  /* ── 탭 ───────────────────────────────────────────── */
  function setTab(cat, scroll) {
    state.tab = cat;
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-cat') === cat;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    applyFilter();
    save();
    if (scroll) {
      var target = cat === 'all' ? document.getElementById('checklist') : document.getElementById('g-' + cat);
      if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    try {
      history.replaceState(null, '', cat === 'all' ? location.pathname + location.search : '#g-' + cat);
    } catch (e) { /* file:// 등에서 막히면 주소만 그대로 둡니다. */ }
  }

  /* ── 이벤트 ───────────────────────────────────────── */
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      setTab(b.getAttribute('data-cat'), b.getAttribute('data-cat') !== 'all');
    });
  });

  root.addEventListener('change', function (e) {
    var chk = e.target;
    if (!chk || !chk.classList || !chk.classList.contains('pchk')) return;
    var li = chk.closest('.pitem');
    if (!li) return;
    var id = li.getAttribute('data-id');
    if (chk.checked) {
      done[id] = true;
      li.classList.add('is-done');
    } else {
      delete done[id];
      li.classList.remove('is-done');
    }
    updateProgress();
    if (state.unbought) applyFilter();
    save();
  });

  if (fEss) {
    fEss.addEventListener('change', function () {
      state.ess = fEss.checked;
      applyFilter();
      save();
    });
  }
  if (fUnbought) {
    fUnbought.addEventListener('change', function () {
      state.unbought = fUnbought.checked;
      if (state.unbought) {
        // 이미 체크한 품목은 목록에서 빠지므로, 화면에 보이는 완료 수를 알려 줍니다.
        var d = items.filter(function (el) { return el.classList.contains('is-done'); }).length;
        if (d > 0) toast('이미 준비한 ' + d + '개는 숨겼어요');
      }
      applyFilter();
      save();
    });
  }
  if (fQ) {
    fQ.addEventListener('input', function () {
      state.q = (fQ.value || '').trim().toLowerCase();
      applyFilter();
    });
  }

  /* ── 초기화 ───────────────────────────────────────── */
  var btnReset = document.getElementById('pReset');
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      var n = items.filter(function (el) { return el.classList.contains('is-done'); }).length;
      if (!n) { toast('초기화할 체크가 없습니다'); return; }
      if (!window.confirm('체크한 ' + n + '개를 모두 지울까요? 되돌릴 수 없습니다.')) return;
      done = {};
      items.forEach(function (el) {
        el.classList.remove('is-done');
        var c = el.querySelector('.pchk');
        if (c) c.checked = false;
      });
      try { localStorage.removeItem(KEY); } catch (e) { }
      updateProgress();
      applyFilter();
      save();
      toast('체크리스트를 초기화했어요');
    });
  }

  /* ── 남은 필수 품목 복사 ──────────────────────────── */
  var btnCopyLeft = document.getElementById('pCopyLeft');
  if (btnCopyLeft) {
    btnCopyLeft.addEventListener('click', function () {
      var left = items.filter(function (el) {
        return el.getAttribute('data-ess') === '1' && !el.classList.contains('is-done');
      });
      if (!left.length) {
        toast('남은 필수 품목이 없습니다. 준비 끝이에요!');
        return;
      }
      var lines = left.map(function (el) {
        var name = el.getAttribute('data-name');
        var qty = el.querySelector('.pitem-qty');
        var when = el.querySelector('.pitem-when');
        var buy = el.querySelector('.pitem-buy');
        return '- ' + name + (qty ? ' (' + qty.textContent + ')' : '') + (when ? ' · ' + when.textContent : '') +
          (buy ? '\n  참고 ' + buy.getAttribute('href') : '');
      });
      var text = '[육아한눈] 남은 필수 준비물 ' + left.length + '개\n' + lines.join('\n') + '\n\n전체 체크리스트: https://yukahannun.com/prep.html';
      copyText(text).then(function () {
        toast('남은 필수 ' + left.length + '개를 복사했어요. 카톡에 붙여 넣으세요');
      }, function () {
        toast('복사하지 못했어요. 화면의 목록을 확인해 주세요');
      });
    });
  }

  /* ── 시작 ─────────────────────────────────────────── */
  buildMini();
  load();
  if (fEss) fEss.checked = state.ess;
  if (fUnbought) fUnbought.checked = state.unbought;
  items.forEach(function (el) {
    var id = el.getAttribute('data-id');
    if (done[id]) {
      el.classList.add('is-done');
      var c = el.querySelector('.pchk');
      if (c) c.checked = true;
    }
  });
  if (location.hash && location.hash.indexOf('#g-') === 0) {
    var hc = location.hash.slice(3);
    if (document.getElementById('g-' + hc)) state.tab = hc;
  }
  setTab(state.tab, false);
  updateProgress();
})();
