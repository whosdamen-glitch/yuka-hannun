/* ============================================================
   육아한눈 — 무료 이름풀이 · 발음오행 (naming.js)
   - naming-core.js (window.YukaNaming) 의 계산 결과를 화면에 그립니다.
   - 입력한 이름은 이 브라우저 안에서만 계산하며 서버로 보내지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  var N = window.YukaNaming;
  if (!N) return;

  var OH_CLASS = { '목': 'mok', '화': 'hwa', '토': 'to', '금': 'geum', '수': 'su' };
  var FEEL_CLASS = { '부드러운': 't-soft', '또렷한': 't-clear', '세련된': 't-chic' };
  var G_LABEL = { m: '남아', f: '여아', u: '중성' };

  var $ = function (id) { return document.getElementById(id); };
  var state = {
    filters: { gender: '', element: '', feel: '' },
    result: null
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Number(n).toLocaleString('ko-KR'); }

  /* ── 토스트 ─────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = document.querySelector('.share-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'share-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(function () { el.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  /* ── 입력 검증 & 풀이 실행 ──────────────────────────── */
  var elSurname, elGiven, elError, elForm, elResult;

  function showError(msg) {
    if (!elError) return;
    if (!msg) { elError.hidden = true; elError.textContent = ''; return; }
    elError.textContent = msg;
    elError.hidden = false;
  }

  function runAnalysis(surname, given) {
    var res = N.analyze(surname, given);
    if (!res.ok) { showError(res.message); return null; }
    showError('');
    state.result = res;
    renderResult(res);
    renderRec();
    return res;
  }

  function onFormSubmit(e) {
    if (e) e.preventDefault();
    var res = runAnalysis(elSurname.value, elGiven.value);
    if (res && elResult) {
      elResult.hidden = false;
      var top = elResult.getBoundingClientRect().top + window.pageYOffset - 76;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  /* ── 결과 렌더 ──────────────────────────────────────── */
  function tileHtml(c, withRole) {
    return '<div class="nm-tile nm-tile--' + OH_CLASS[c.ohaeng] + '">' +
      (withRole ? '<span class="nm-tile-role">' + (c.role === 'surname' ? '성' : '이름') + '</span>' : '') +
      '<span class="nm-tile-ch">' + esc(c.ch) + '</span>' +
      '<span class="nm-tile-oh">' + esc(c.baseCho) + ' · ' + c.ohaeng + '(' + c.hanja + ')</span>' +
      '</div>';
  }

  function renderResult(res) {
    var i;

    /* 1) 이름 타일 + 2) 흐름 (타일·화살표를 한 줄로) */
    var flow = '';
    for (i = 0; i < res.chars.length; i++) {
      flow += tileHtml(res.chars[i], true);
      if (i < res.links.length) {
        var l = res.links[i];
        flow += '<div class="nm-conn nm-conn--' + l.type + '" aria-label="' + esc(l.title) + '">' +
          '<span class="nm-conn-arrow" aria-hidden="true">' + l.arrow + '</span>' +
          '<span class="nm-conn-pill">' + esc(l.label) + '</span>' +
          '<span class="nm-conn-phrase">' + esc(l.phrase) + '</span>' +
          '</div>';
      }
    }
    $('nmFlow').innerHTML = flow;
    if ($('nmFlowHint')) $('nmFlowHint').hidden = res.chars.length < 4;

    /* 3) 한 줄 제목 */
    var headCls = 'is-mix';
    var geuk = res.links.filter(function (x) { return x.type === 'geuk'; }).length;
    if (geuk === 0) headCls = '';
    else if (geuk >= 2) headCls = 'is-geuk';
    $('nmHeadline').innerHTML =
      '<span class="nm-headline-chip ' + headCls + '">' + esc(res.headline) + '</span>' +
      '<span class="nm-headline-chip ' + headCls + '">' + esc(res.fullName) + ' · ' + res.chars.length + '글자</span>';

    $('nmResTitle').textContent = res.fullName + ' 이름 풀이';
    $('nmResSub').textContent = '발음오행(초성) 기준 · ' + res.chars.map(function (c) { return c.ch + '(' + c.ohaeng + ')'; }).join(' ');

    /* 4) 오행 비율 패널 */
    var stack = '';
    for (i = 0; i < N.OHAENG_KEYS.length; i++) {
      var k = N.OHAENG_KEYS[i];
      if (res.counts[k] > 0) {
        var w = (res.counts[k] / res.chars.length) * 100;
        stack += '<span class="s-' + OH_CLASS[k] + '" style="width:' + w.toFixed(2) + '%" title="' + k + ' ' + res.counts[k] + '"></span>';
      }
    }
    var legend = '';
    for (i = 0; i < N.OHAENG_KEYS.length; i++) {
      var kk = N.OHAENG_KEYS[i];
      legend += '<span class="nm-lg nm-lg--' + OH_CLASS[kk] + (res.counts[kk] === 0 ? ' is-zero' : '') + '"><i></i>' +
        kk + '(' + N.OHAENG_INFO[kk].hanja + ') ' + res.counts[kk] + '</span>';
    }
    var missHtml = '';
    if (res.missing.length) {
      missHtml = '<p class="nm-miss"><span>이름에 없는 기운: <b>' + res.missing.join(' · ') + '</b></span></p><p class="nm-miss">' +
        res.missing.map(function (m) {
          return '<button type="button" class="nm-miss-btn" data-rec-element="' + m + '">' + m + '(' + N.OHAENG_INFO[m].hanja + ') 기운 이름 보기 ↓</button>';
        }).join(' ') + '</p>';
    } else {
      missHtml = '<p>다섯 기운이 모두 이름에 들어 있어요.</p>';
    }
    $('nmOhPanel').innerHTML =
      '<h3>오행 비율</h3>' +
      '<div class="nm-stack" role="img" aria-label="오행 비율 ' + N.OHAENG_KEYS.map(function (k2) { return k2 + ' ' + res.counts[k2]; }).join(', ') + '">' + stack + '</div>' +
      '<div class="nm-legend">' + legend + '</div>' +
      missHtml +
      '<p class="nm-fine">성씨와 이름, 모든 글자의 첫소리(초성)를 셉니다. 가장 많은 기운은 ' + res.dominant + '(' + N.OHAENG_INFO[res.dominant].hanja + ')이에요.</p>';

    /* 5) 한 줄 풀이 패널 */
    var linkRows = '';
    for (i = 0; i < res.links.length; i++) {
      var lk = res.links[i];
      linkRows += '<div class="nm-linkrow t-' + lk.type + '">' +
        '<span class="tag">' + lk.arrow + ' ' + esc(lk.label) + '</span>' +
        '<span><b>' + esc(lk.from) + ' → ' + esc(lk.to) + '</b> · ' + esc(lk.title) + ' — ' + esc(lk.desc) + '</span>' +
        '</div>';
    }
    var rest = res.summary.slice(1, res.summary.length - 1).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    $('nmSumPanel').innerHTML =
      '<h3>소리 흐름 한 줄 풀이</h3>' +
      '<p class="nm-lead">' + esc(res.summary[0]) + '</p>' +
      '<div class="nm-links-detail">' + linkRows + '</div>' +
      rest +
      '<p class="nm-fine">' + esc(res.summary[res.summary.length - 1]) + '</p>';

    /* 6) 발음 리듬 패널 */
    var rseq = res.rhythm.pattern.map(function (p) {
      return '<span class="' + (p === '닫힘' ? 'q-close' : 'q-open') + '">' + p + '</span>';
    }).join('');
    $('nmRhythmPanel').innerHTML =
      '<h3>발음 리듬 · 받침</h3>' +
      '<div class="nm-seq" aria-label="받침 리듬">' + rseq + '</div>' +
      '<p class="nm-fact-t">' + esc(res.rhythm.title) + '</p>' +
      '<p>' + esc(res.rhythm.desc) + '</p>' +
      '<p class="nm-fine">받침이 있는 글자는 ‘닫힘’, 없는 글자는 ‘열림’으로 표시했어요. (열림 ' + res.rhythm.open + ' · 닫힘 ' + res.rhythm.closed + ')</p>';

    /* 7) 발음 음양 패널 */
    var eseq = res.eumyang.pattern.map(function (p) {
      var cls = p === '양' ? 'q-yang' : (p === '음' ? 'q-eum' : 'q-neu');
      return '<span class="' + cls + '">' + p + '</span>';
    }).join('');
    $('nmEumPanel').innerHTML =
      '<h3>발음 음양 · 모음</h3>' +
      '<div class="nm-seq" aria-label="모음 음양">' + eseq + '</div>' +
      '<p class="nm-fact-t">' + esc(res.eumyang.title) + '</p>' +
      '<p>' + esc(res.eumyang.desc) + '</p>' +
      '<p>글자 수는 ' + res.chars.length + '글자(' + esc(res.syllableParity) + ')이에요.</p>' +
      '<p class="nm-fine">양성 ㅏ·ㅑ·ㅗ·ㅛ, 음성 ㅓ·ㅕ·ㅜ·ㅠ, 나머지 모음은 중성으로 본 가벼운 참고예요. 한자 획수 음양은 한자를 입력하지 않아 보지 않습니다.</p>';
  }

  /* ── 결과 복사 · 공유 ──────────────────────────────── */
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
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }

  function copyResult() {
    if (!state.result) return;
    copyText(state.result.shareText).then(function () {
      toast('이름 풀이 결과를 복사했어요');
    }, function () {
      toast('복사하지 못했어요. 결과를 길게 눌러 복사해 주세요');
    });
  }

  function shareResult() {
    if (!state.result) return;
    var res = state.result;
    var payload = {
      title: '육아한눈 무료 이름풀이 — ' + res.fullName,
      text: res.shareText,
      url: 'https://yukahannun.com/naming.html'
    };
    if (navigator.share) {
      navigator.share(payload).catch(function () { /* 사용자가 닫은 경우 */ });
      return;
    }
    copyText(res.shareText).then(function () {
      toast('공유 창을 열 수 없는 브라우저예요. 결과를 복사했어요');
    }, function () {
      toast('공유하지 못했어요. 결과 복사 버튼을 눌러 주세요');
    });
  }

  /* ── 인기 이름 필터 ────────────────────────────────── */
  function currentSurname() {
    var s = N.cleanInput(elSurname ? elSurname.value : '');
    if (!s) return '';
    var v = N.validateName(s, '가');
    return v.ok ? s : '';
  }

  function chipCounts() {
    var groups = ['gender', 'element', 'feel'];
    var out = {};
    for (var g = 0; g < groups.length; g++) {
      var key = groups[g];
      out[key] = {};
      var chips = document.querySelectorAll('.nm-chip[data-group="' + key + '"]');
      for (var i = 0; i < chips.length; i++) {
        var val = chips[i].getAttribute('data-value') || '';
        var opts = { gender: state.filters.gender, element: state.filters.element, feel: state.filters.feel };
        opts[key] = val;
        out[key][val] = N.recommend(opts).length;
      }
    }
    return out;
  }

  function syncChipLabels() {
    var counts = chipCounts();
    var chips = document.querySelectorAll('.nm-chip[data-group]');
    for (var i = 0; i < chips.length; i++) {
      var grp = chips[i].getAttribute('data-group');
      var val = chips[i].getAttribute('data-value') || '';
      var on = (state.filters[grp] || '') === val;
      chips[i].classList.toggle('is-on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      var small = chips[i].querySelector('small');
      if (small && counts[grp] && typeof counts[grp][val] === 'number') {
        small.textContent = counts[grp][val];
      }
    }
  }

  function recFlow(name) {
    var parts = N.nameOhaeng(name);
    var out = [];
    for (var i = 0; i < parts.length - 1; i++) {
      var rel = N.relationOf(parts[i].ohaeng, parts[i + 1].ohaeng);
      out.push(rel.phrase + '(' + rel.label + ')');
    }
    return out;
  }

  function statLine(rec) {
    if (rec.latest) {
      var t = rec.latest.year + '년 ' + num(rec.latest.count) + '명(' + G_LABEL[rec.g] + ' ' + rec.latest.rank + '위)';
      if (rec.best && (rec.best.year !== rec.latest.year) && rec.best.count > rec.latest.count) {
        t += ' · 최고 ' + rec.best.year + '년 ' + rec.best.rank + '위 ' + num(rec.best.count) + '명';
      }
      if (rec.officialYears && rec.officialYears.length > 1) t += ' · 상위 20위 ' + rec.officialYears.length + '개년';
      return t;
    }
    if (rec.top100) {
      return rec.top100.year + '년 ' + rec.top100.rank + '위 ' + num(rec.top100.count) + '명 · 출생신고 100위권 집계';
    }
    return '';
  }

  function renderRec() {
    var grid = $('nmRecGrid');
    if (!grid) return;
    var surname = currentSurname();
    var list = N.recommend({
      gender: state.filters.gender,
      element: state.filters.element,
      feel: state.filters.feel,
      surname: surname
    });

    syncChipLabels();

    var cond = [];
    if (state.filters.gender) cond.push(G_LABEL[state.filters.gender]);
    if (state.filters.element) cond.push(state.filters.element + '(' + N.OHAENG_INFO[state.filters.element].hanja + ') 기운');
    if (state.filters.feel) cond.push("'" + state.filters.feel + "' 느낌");
    var condTxt = cond.length ? cond.join(' × ') : '전체';
    $('nmRecCount').innerHTML = '<b>' + list.length + '개</b>의 이름 · 조건: ' + esc(condTxt) + (surname ? ' · 성씨 <b>' + esc(surname) + '</b>와의 흐름 표시 중' : '');

    var empty = $('nmRecEmpty');
    if (!list.length) {
      grid.innerHTML = '';
      if (empty) {
        var why = '';
        if (state.filters.element === '목') {
          why = ' 최근(2024~2025년) 대법원 상위 20위 이름에는 ㄱ·ㅋ(목) 초성 이름이 없어서, 상위 20위 이력이 있는 이름에서 찾았어요.';
        } else if (state.filters.gender === 'u') {
          why = ' 중성(남녀 공용) 이름은 6개뿐이라 조건을 좁히면 후보가 금방 비어요.';
        }
        empty.innerHTML = '조건에 맞는 이름이 없어요.' + esc(why) + '<br>성별·오행·느낌 중 하나를 ‘전체’로 바꿔 보세요.' +
          '<div><button type="button" class="btn btn-ghost btn-sm" id="nmEmptyReset">필터 초기화</button></div>';
        empty.hidden = false;
      }
      return;
    }
    if (empty) empty.hidden = true;

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var r = list[i];

      var bg = [];
      if (r.latest) {
        if (r.latest.year >= 2024) bg.push('<span class="nm-badge">' + G_LABEL[r.g] + ' ' + r.latest.year + '년 ' + r.latest.rank + '위</span>');
        else bg.push('<span class="nm-badge is-old">' + r.latest.year + '년 상위 20위 이력</span>');
      } else if (r.top100) {
        bg.push('<span class="nm-badge is-old">출생신고 100위권</span>');
      }
      if (r.unisex) bg.push('<span class="nm-badge is-uni">남녀 공용</span>');

      var oh = '';
      for (var j = 0; j < r.ohaeng.length; j++) {
        var p = r.ohaeng[j];
        if (j) oh += '<span class="nm-rc-arrow" aria-hidden="true">→</span>';
        oh += '<span class="nm-ochip nm-ochip--' + OH_CLASS[p.ohaeng] + '">' + esc(p.ch) + '<small>' + esc(p.baseCho) + ' · ' + p.ohaeng + '(' + p.hanja + ')</small></span>';
      }

      var flows = recFlow(r.name);
      var flowTxt = flows.length ? flows.join(' · ') : '한 글자 이름';

      var tags = r.tags.map(function (t) {
        return '<span class="nm-tag ' + (FEEL_CLASS[t] || '') + '">' + esc(t) + '</span>';
      }).join('');

      var full = '';
      if (surname && r.links) {
        var fr = r.links.map(function (l) { return l.from + '(' + l.fromOhaeng + ')→' + l.to + '(' + l.toOhaeng + ') ' + l.phrase; }).join(' / ');
        full = '<p class="nm-rc-full"><b>' + esc(r.fullName) + '</b> · ' + esc(r.headline) +
          ' — ' + esc(fr) + ' <span>(상생 ' + r.saeng + ' · 비화 ' + r.bi + ' · 상극 ' + r.geuk + ')</span></p>';
      }

      html += '<article class="nm-rcard" data-name="' + esc(r.name) + '">' +
        '<div class="nm-rc-top"><h3 class="nm-rc-name">' + esc(r.name) + '</h3><div class="nm-rc-badges">' + bg.join('') + '</div></div>' +
        '<div class="nm-rc-oh">' + oh + '</div>' +
        '<p class="nm-rc-flow"><b>' + esc(flowTxt) + '</b></p>' +
        '<p class="nm-rc-stat">' + esc(statLine(r)) + '</p>' +
        '<div class="nm-rc-tags">' + tags + '</div>' +
        full +
        '<button type="button" class="nm-rc-btn" data-use-name="' + esc(r.name) + '">이 이름으로 풀어 보기 →</button>' +
        '</article>';
    }
    grid.innerHTML = html;
  }

  function useRecName(name) {
    if (!elGiven) return;
    elGiven.value = name;
    var surname = currentSurname();
    if (!surname) {
      if (elSurname) {
        elSurname.focus();
        var top = elSurname.getBoundingClientRect().top + window.pageYOffset - 120;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
      showError('성씨를 입력하면 ‘' + name + '’ 이름으로 바로 풀어 드려요.');
      toast('성씨를 먼저 입력해 주세요');
      return;
    }
    onFormSubmit();
  }

  /* ── 초기화 · 이벤트 ──────────────────────────────── */
  function init() {
    elSurname = $('nmSurname');
    elGiven = $('nmGiven');
    elError = $('nmError');
    elForm = $('nmForm');
    elResult = $('nmResult');

    if (elForm) elForm.addEventListener('submit', onFormSubmit);

    var resetBtn = $('nmReset');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      if (elSurname) elSurname.value = '';
      if (elGiven) elGiven.value = '';
      showError('');
      state.result = null;
      if (elResult) elResult.hidden = true;
      renderRec();
      if (elSurname) elSurname.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var exBtns = document.querySelectorAll('.nm-ex');
    for (var i = 0; i < exBtns.length; i++) {
      exBtns[i].addEventListener('click', function () {
        var s = this.getAttribute('data-surname') || '';
        var g = this.getAttribute('data-given') || '';
        if (elSurname) elSurname.value = s;
        if (elGiven) elGiven.value = g;
        onFormSubmit();
      });
    }

    if (elSurname) {
      var t = null;
      elSurname.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(renderRec, 160);
      });
    }

    var copyBtn = $('nmCopy');
    if (copyBtn) copyBtn.addEventListener('click', copyResult);
    var shareBtn = $('nmShare');
    if (shareBtn) shareBtn.addEventListener('click', shareResult);

    /* 필터 칩 */
    document.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.nm-chip[data-group]') : null;
      if (chip) {
        var grp = chip.getAttribute('data-group');
        state.filters[grp] = chip.getAttribute('data-value') || '';
        renderRec();
        return;
      }
      var use = e.target && e.target.closest ? e.target.closest('[data-use-name]') : null;
      if (use) { useRecName(use.getAttribute('data-use-name')); return; }
      var miss = e.target && e.target.closest ? e.target.closest('.nm-miss-btn') : null;
      if (miss) {
        state.filters.element = miss.getAttribute('data-rec-element') || '';
        renderRec();
        var rec = $('nmRec');
        if (rec) {
          var y = rec.getBoundingClientRect().top + window.pageYOffset - 70;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
        return;
      }
      if (e.target && e.target.id === 'nmEmptyReset') {
        state.filters = { gender: '', element: '', feel: '' };
        renderRec();
        return;
      }
      if (e.target && e.target.id === 'nmFilterReset') {
        state.filters = { gender: '', element: '', feel: '' };
        renderRec();
      }
    });

    renderRec();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
