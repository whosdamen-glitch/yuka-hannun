/* ============================================================
   육아한눈 — '다음 단계' 카드 내용 갱신 (nextstep.js)
   계산 결과(월령·금액·기간)에 맞춰 카드 문구·링크를 바꿔 줍니다.
   페이지 스크립트에서 window.YHNextStep.set('이름', {...}) 로 호출합니다.
   ============================================================ */
(function () {
  'use strict';

  function card(name) {
    return document.querySelector('.ns-card[data-ns="' + name + '"]');
  }

  function set(name, info) {
    var el = card(name);
    if (!el || !info) return;
    if (info.href) el.setAttribute('href', info.href);
    if (info.kicker) {
      var k = el.querySelector('.ns-k');
      if (k) k.textContent = info.kicker;
    }
    if (info.title) {
      var t = el.querySelector('b');
      if (t) t.textContent = info.title;
    }
    if (info.sub) {
      var s = el.querySelector('small');
      if (s) s.textContent = info.sub;
    }
    if (info.go) {
      var g = el.querySelector('.ns-go');
      if (g) g.textContent = info.go;
    }
    if (info.product === true) el.classList.add('ns-product');
  }

  function note(text) {
    var el = document.getElementById('nsNote');
    if (el && text) el.textContent = text;
  }

  function show(on) {
    var el = document.getElementById('nextstep');
    if (el) el.hidden = !on;
  }

  window.YHNextStep = { set: set, note: note, show: show };
})();
