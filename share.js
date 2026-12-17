/* ============================================================
   육아한눈 — 공유 / 링크 복사 (share.js)
   - [data-share="native"] : 모바일이면 OS 공유 시트(카카오톡·문자·스레드) 열기
                             지원하지 않으면 링크 복사로 대체
   - [data-share="copy"]   : 링크 복사
   - 결과 요약 문구는 각 페이지 스크립트가 window.YH_SHARE_TEXT 에 넣어 둡니다.
   ============================================================ */
(function () {
  'use strict';

  var toastEl = null;
  var toastTimer = null;

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'share-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    // 다음 프레임에 켜야 transition 이 먹습니다.
    requestAnimationFrame(function () { toastEl.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  function pageUrl() {
    return location.origin + location.pathname;
  }

  function cleanTitle() {
    return (document.title || '육아한눈').split('|')[0].trim();
  }

  function shareData() {
    var title = cleanTitle();
    var extra = window.YH_SHARE_TEXT || '';
    return {
      title: title,
      text: extra ? extra + '\n' + title : title,
      url: pageUrl()
    };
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
      } catch (e) {
        reject(e);
      }
      document.body.removeChild(ta);
    });
  }

  function doShare() {
    var d = shareData();
    if (navigator.share) {
      navigator.share(d).catch(function () { /* 사용자가 닫은 경우 */ });
      return;
    }
    copyText(d.url).then(function () {
      toast('공유 창을 열 수 없는 브라우저예요. 링크를 복사했어요');
    }, function () {
      toast('링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요');
    });
  }

  function doCopy() {
    copyText(pageUrl()).then(function () {
      toast('링크를 복사했어요. 카톡·맘카페에 붙여 넣으세요');
    }, function () {
      toast('링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요');
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-share]') : null;
    if (!btn) return;
    e.preventDefault();
    if (btn.getAttribute('data-share') === 'copy') doCopy();
    else doShare();
  });
})();
