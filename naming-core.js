/* ============================================================
   육아한눈 — 이름풀이 코어 (naming-core.js)
   - 한글 초성 발음오행 · 음양 · 발음 리듬 · 인기 이름 필터의 순수 계산만 모았습니다.
   - DOM / 네트워크 / 외부 API 없음. 브라우저에서는 window.YukaNaming,
     테스트(QuickJS·Node)에서는 module.exports 로 노출됩니다.
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.YukaNaming = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  /* ─────────────────────────────────────────────────────────
     1. 한글 분해 상수
     ───────────────────────────────────────────────────────── */
  var CHOSEONG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var JUNGSEONG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  var JONGSEONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  var OHAENG_KEYS = ['목', '화', '토', '금', '수'];

  // 전통 발음오행(작명 관행 · 훈민정음운해 계열): 목 ㄱ·ㅋ / 화 ㄴ·ㄷ·ㄹ·ㅌ / 토 ㅇ·ㅎ / 금 ㅅ·ㅈ·ㅊ / 수 ㅁ·ㅂ·ㅍ
  var OHAENG_INFO = {
    '목': { key: '목', hanja: '木', initials: ['ㄱ', 'ㅋ'], initialText: 'ㄱ · ㅋ', sound: '어금닛소리', nature: '쭉 뻗어 나가는 나무 기운' },
    '화': { key: '화', hanja: '火', initials: ['ㄴ', 'ㄷ', 'ㄹ', 'ㅌ'], initialText: 'ㄴ · ㄷ · ㄹ · ㅌ', sound: '혓소리', nature: '활활 번지는 불 기운' },
    '토': { key: '토', hanja: '土', initials: ['ㅇ', 'ㅎ'], initialText: 'ㅇ · ㅎ', sound: '목구멍소리', nature: '모두를 품는 흙 기운' },
    '금': { key: '금', hanja: '金', initials: ['ㅅ', 'ㅈ', 'ㅊ'], initialText: 'ㅅ · ㅈ · ㅊ', sound: '잇소리', nature: '단단하게 맺는 쇠 기운' },
    '수': { key: '수', hanja: '水', initials: ['ㅁ', 'ㅂ', 'ㅍ'], initialText: 'ㅁ · ㅂ · ㅍ', sound: '입술소리', nature: '고요히 흐르는 물 기운' }
  };

  // 쌍자음은 같은 발음 자리의 기본 자음과 같은 오행으로 봅니다. (ㄲ→ㄱ 목, ㄸ→ㄷ 화, ㅃ→ㅂ 수, ㅆ→ㅅ 금, ㅉ→ㅈ 금)
  var BASE_CHO = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
  var CHO_TO_OHAENG = {
    'ㄱ': '목', 'ㄲ': '목', 'ㅋ': '목',
    'ㄴ': '화', 'ㄷ': '화', 'ㄸ': '화', 'ㄹ': '화', 'ㅌ': '화',
    'ㅇ': '토', 'ㅎ': '토',
    'ㅅ': '금', 'ㅆ': '금', 'ㅈ': '금', 'ㅉ': '금', 'ㅊ': '금',
    'ㅁ': '수', 'ㅂ': '수', 'ㅃ': '수', 'ㅍ': '수'
  };

  // 상생: 목→화→토→금→수→목  /  상극: 목→토→수→화→금→목
  var SAENG_NEXT = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
  var KEUK_NEXT = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };

  // 발음 음양(발음성명학 참고): 양성 ㅏ·ㅑ·ㅗ·ㅛ(+ㅘ), 음성 ㅓ·ㅕ·ㅜ·ㅠ(+ㅝ), 나머지는 중성으로 봅니다.
  var VOWEL_CLASS = {
    'ㅏ': '양', 'ㅑ': '양', 'ㅗ': '양', 'ㅛ': '양', 'ㅘ': '양',
    'ㅓ': '음', 'ㅕ': '음', 'ㅜ': '음', 'ㅠ': '음', 'ㅝ': '음'
  };

  /* ─────────────────────────────────────────────────────────
     2. 한글 음절 분해 · 초성 · 오행
     ───────────────────────────────────────────────────────── */
  function isHangulSyllable(ch) {
    if (!ch || ch.length !== 1) return false;
    var c = ch.charCodeAt(0);
    return c >= 0xAC00 && c <= 0xD7A3;
  }

  function decompose(ch) {
    if (!isHangulSyllable(ch)) return null;
    var code = ch.charCodeAt(0) - 0xAC00;
    var choIdx = Math.floor(code / 588);
    var jungIdx = Math.floor((code % 588) / 28);
    var jongIdx = code % 28;
    return {
      ch: ch,
      cho: CHOSEONG[choIdx],
      choIdx: choIdx,
      jung: JUNGSEONG[jungIdx],
      jungIdx: jungIdx,
      jong: JONGSEONG[jongIdx],
      hasBatchim: jongIdx > 0
    };
  }

  function baseCho(cho) { return BASE_CHO[cho] || cho; }

  function ohaengOfCho(cho) {
    return CHO_TO_OHAENG[baseCho(cho)] || null;
  }

  function ohaengOfChar(ch) {
    var d = decompose(ch);
    if (!d) return null;
    return ohaengOfCho(d.cho);
  }

  function vowelClass(jung) { return VOWEL_CLASS[jung] || '중'; }

  function cleanInput(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '');
  }

  /* ─────────────────────────────────────────────────────────
     3. 입력 검증
     ───────────────────────────────────────────────────────── */
  var HANGUL_ONLY = /^[가-힣]+$/;

  function validateName(surnameRaw, givenRaw) {
    var surname = cleanInput(surnameRaw);
    var given = cleanInput(givenRaw);

    if (!surname) {
      return { ok: false, code: 'empty_surname', message: '성씨를 한글로 입력해 주세요. (예: 김, 남궁)' };
    }
    if (!given) {
      return { ok: false, code: 'empty_given', message: '이름을 한글로 입력해 주세요. (예: 하준, 서윤)' };
    }
    if (!HANGUL_ONLY.test(surname)) {
      return { ok: false, code: 'non_hangul', field: 'surname',
        message: '한글 이름만 풀이할 수 있어요. 성씨는 영문·숫자·이모지·낱자(ㄱ, ㅏ) 대신 한글 완성형 글자로 입력해 주세요. (예: 김, 남궁)' };
    }
    if (!HANGUL_ONLY.test(given)) {
      return { ok: false, code: 'non_hangul', field: 'given',
        message: '한글 이름만 풀이할 수 있어요. 이름은 영문·숫자·이모지·낱자(ㄱ, ㅏ) 대신 한글 완성형 글자로 입력해 주세요. (예: 하준, 서윤)' };
    }
    if (surname.length > 2) {
      return { ok: false, code: 'long_surname', message: '성씨는 1~2글자까지 입력할 수 있어요. (예: 김, 남궁)' };
    }
    if (given.length > 3) {
      return { ok: false, code: 'long_given', message: '이름은 1~3글자까지 입력할 수 있어요.' };
    }
    return { ok: true, surname: surname, given: given, fullName: surname + given };
  }

  /* ─────────────────────────────────────────────────────────
     4. 오행 관계
     ───────────────────────────────────────────────────────── */
  function relationOf(a, b) {
    if (a === b) {
      return {
        type: 'bi', dir: 'same', label: '비화', arrow: '=',
        phrase: a + '비화', title: '같은 기운(비화)',
        desc: '같은 ' + a + '(' + OHAENG_INFO[a].hanja + ') 기운끼리 만나 힘을 모읍니다.'
      };
    }
    if (SAENG_NEXT[a] === b) {
      return {
        type: 'saeng', dir: 'forward', label: '상생', arrow: '→',
        phrase: a + '생' + b, title: a + '생' + b + ' · 상생',
        desc: '앞 글자의 ' + a + ' 기운이 뒤 글자의 ' + b + ' 기운을 살려 주는 흐름이에요.'
      };
    }
    if (SAENG_NEXT[b] === a) {
      return {
        type: 'saeng', dir: 'reverse', label: '상생', arrow: '←',
        phrase: b + '생' + a, title: b + '생' + a + ' · 상생(뒤→앞)',
        desc: '뒤 글자의 ' + b + ' 기운이 앞 글자의 ' + a + ' 기운을 살려 주는 흐름이에요.'
      };
    }
    if (KEUK_NEXT[a] === b) {
      return {
        type: 'geuk', dir: 'forward', label: '상극', arrow: '→',
        phrase: a + '극' + b, title: a + '극' + b + ' · 상극',
        desc: '앞 글자의 ' + a + ' 기운이 뒤 글자의 ' + b + ' 기운을 누르는 자리예요.'
      };
    }
    if (KEUK_NEXT[b] === a) {
      return {
        type: 'geuk', dir: 'reverse', label: '상극', arrow: '←',
        phrase: b + '극' + a, title: b + '극' + a + ' · 상극(뒤→앞)',
        desc: '뒤 글자의 ' + b + ' 기운이 앞 글자의 ' + a + ' 기운을 누르는 자리예요.'
      };
    }
    return null;
  }

  /* ─────────────────────────────────────────────────────────
     5. 이름 풀이
     ───────────────────────────────────────────────────────── */
  function buildChars(surname, given) {
    var chars = [];
    var i, ch, d, oh;
    for (i = 0; i < surname.length; i++) {
      ch = surname.charAt(i); d = decompose(ch); oh = ohaengOfCho(d.cho);
      d.baseCho = baseCho(d.cho); d.ohaeng = oh; d.hanja = OHAENG_INFO[oh].hanja;
      d.vowel = vowelClass(d.jung); d.role = 'surname';
      chars.push(d);
    }
    for (i = 0; i < given.length; i++) {
      ch = given.charAt(i); d = decompose(ch); oh = ohaengOfCho(d.cho);
      d.baseCho = baseCho(d.cho); d.ohaeng = oh; d.hanja = OHAENG_INFO[oh].hanja;
      d.vowel = vowelClass(d.jung); d.role = 'given';
      chars.push(d);
    }
    return chars;
  }

  function buildLinks(chars) {
    var links = [];
    for (var i = 0; i < chars.length - 1; i++) {
      var rel = relationOf(chars[i].ohaeng, chars[i + 1].ohaeng);
      links.push({
        index: i,
        from: chars[i].ch, to: chars[i + 1].ch,
        fromOhaeng: chars[i].ohaeng, toOhaeng: chars[i + 1].ohaeng,
        type: rel.type, dir: rel.dir, label: rel.label, arrow: rel.arrow,
        phrase: rel.phrase, title: rel.title, desc: rel.desc
      });
    }
    return links;
  }

  function countOhaeng(chars) {
    var counts = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    for (var i = 0; i < chars.length; i++) counts[chars[i].ohaeng]++;
    return counts;
  }

  function buildRhythm(chars, givenLen) {
    var pattern = [], open = 0, closed = 0, i;
    for (i = 0; i < chars.length; i++) {
      if (chars[i].hasBatchim) { pattern.push('닫힘'); closed++; }
      else { pattern.push('열림'); open++; }
    }
    var alternations = 0;
    for (i = 0; i < chars.length - 1; i++) {
      if (chars[i].hasBatchim !== chars[i + 1].hasBatchim) alternations++;
    }
    var repeated = false;
    for (i = 0; i < chars.length - 1; i++) {
      if (chars[i].ch === chars[i + 1].ch) repeated = true;
    }

    var title, desc;
    if (givenLen === 1) {
      title = '한 음절, 또렷한 이름';
      desc = chars[chars.length - 1].hasBatchim
        ? '이름이 한 음절에 받침까지 있어 끝이 단단하게 맺히는 이름이에요.'
        : '이름이 한 음절로 열려 있어 짧고 산뜻하게 불리는 이름이에요.';
    } else if (open > 0 && closed === 0) {
      title = '말랑말랑 열린 소리';
      desc = '받침이 없어 끝이 부드럽게 열려요. 부를 때 숨이 술술 이어지는 말랑한 소리예요.';
    } else if (closed > 0 && open === 0) {
      title = '또박또박 닫힌 소리';
      desc = '글자마다 받침이 있어 끝이 단단하게 맺혀요. 또박또박 부르기 좋은 소리예요.';
    } else if (alternations >= 2) {
      title = '또박또박 물결 리듬';
      desc = '열림과 닫힘이 번갈아 나와(열림 ' + open + ' · 닫힘 ' + closed + ') 부를 때 리듬이 살아 있어요.';
    } else {
      title = '부드러운 물결 리듬';
      desc = '열림(' + open + ')과 닫힘(' + closed + ')이 한 번씩 맞물려 부드럽게 이어지는 소리예요.';
    }
    if (repeated) desc += ' 같은 글자가 이어져 부를 때 귀여운 반복감이 생겨요.';

    return {
      pattern: pattern,
      open: open, closed: closed,
      alternations: alternations,
      repeated: repeated,
      title: title, desc: desc
    };
  }

  function buildEumyang(chars) {
    var pattern = [], yang = 0, eum = 0, neutral = 0, i;
    for (i = 0; i < chars.length; i++) {
      pattern.push(chars[i].vowel);
      if (chars[i].vowel === '양') yang++;
      else if (chars[i].vowel === '음') eum++;
      else neutral++;
    }
    var title, desc;
    if (yang > 0 && eum > 0) {
      title = '양성·음성이 고루 섞인 소리';
      desc = '밝고 힘 있는 양성 모음(ㅏ·ㅑ·ㅗ·ㅛ)과 차분한 음성 모음(ㅓ·ㅕ·ㅜ·ㅠ)이 함께 있어 소리에 변화가 살아 있어요.';
    } else if (yang > 0 && neutral > 0) {
      title = '양성 모음과 중성이 어우러진 밝은 소리';
      desc = '양성 모음(ㅏ·ㅑ·ㅗ·ㅛ)에 중성 모음(ㅡ·ㅣ 등)이 섞여 밝으면서도 맑은 인상의 소리예요.';
    } else if (eum > 0 && neutral > 0) {
      title = '음성 모음과 중성이 어우러진 차분한 소리';
      desc = '음성 모음(ㅓ·ㅕ·ㅜ·ㅠ)에 중성 모음(ㅡ·ㅣ 등)이 섞여 차분하면서도 맑은 인상의 소리예요.';
    } else if (yang > 0) {
      title = '양성 모음 중심의 밝은 소리';
      desc = '양성 모음(ㅏ·ㅑ·ㅗ·ㅛ)이 중심이라 밝고 힘 있는 인상의 소리예요.';
    } else if (eum > 0) {
      title = '음성 모음 중심의 차분한 소리';
      desc = '음성 모음(ㅓ·ㅕ·ㅜ·ㅠ)이 중심이라 차분하고 단정한 인상의 소리예요.';
    } else {
      title = '중성 모음 중심의 맑은 소리';
      desc = '중성 모음(ㅡ·ㅣ 등)이 중심이라 맑고 간결한 인상의 소리예요.';
    }
    return {
      pattern: pattern,
      yang: yang, eum: eum, neutral: neutral,
      title: title, desc: desc
    };
  }

  function flowHeadline(links) {
    var saeng = 0, bi = 0, geuk = 0, i;
    for (i = 0; i < links.length; i++) {
      if (links[i].type === 'saeng') saeng++;
      else if (links[i].type === 'bi') bi++;
      else geuk++;
    }
    if (links.length === 0) return '한 글자 이름';
    if (geuk === 0 && bi === 0) return '상생으로 이어지는 흐름';
    if (geuk === 0) return '상생과 비화가 어우러진 흐름';
    if (geuk === 1) return '상극이 한 번 섞인 흐름';
    return '상극이 두 곳 이상 보이는 흐름';
  }

  function buildSummary(chars, links, counts, missing) {
    var lines = [];
    var saeng = 0, bi = 0, geuk = 0, reverseSaeng = 0, i;
    for (i = 0; i < links.length; i++) {
      if (links[i].type === 'saeng') { saeng++; if (links[i].dir === 'reverse') reverseSaeng++; }
      else if (links[i].type === 'bi') bi++;
      else geuk++;
    }
    var flowBits = [];
    for (i = 0; i < links.length; i++) flowBits.push(links[i].phrase + '(' + links[i].label + ')');
    var flowText = flowBits.join(' · ');

    if (geuk === 0 && bi === 0) {
      lines.push('성부터 이름 끝 글자까지 기운이 끊기지 않고 서로 살려 주는, 발음오행상 아주 매끄러운 배열이에요.');
    } else if (geuk === 0 && saeng > 0) {
      lines.push('서로 살려 주는 흐름 위에 같은 기운이 힘을 보태는, 안정감 있는 배열이에요.');
    } else if (geuk === 0) {
      lines.push('같은 기운끼리 만나 한 방향으로 힘을 모으는, 단단하고 안정감 있는 배열이에요.');
    } else if (geuk === 1) {
      lines.push('중간에 기운이 서로 누르는 자리(상극)가 한 번 있어요. 전통적으로는 이 자리를 조화가 필요한 곳으로 보지만, 기운이 한쪽으로 치우치지 않게 단단히 잡아 주는 역할로 읽기도 해요.');
    } else {
      lines.push('서로 누르는 자리(상극)가 두 곳 이상 보여요. 전통 성명학에서는 이런 배열을 조화가 필요한 이름으로 봤지만, 같은 이름도 유파에 따라 풀이가 크게 달라요.');
    }
    if (links.length > 0 && saeng === links.length && reverseSaeng === links.length) {
      lines.push('이름 끝 글자에서 성씨 쪽으로 거슬러 올라가며 상생하는 배열을 특히 좋게 보는 유파도 있어요.');
    }
    if (links.length > 0) {
      lines.push('소리 흐름은 ' + flowText + ' 순서예요.');
    }
    var missingText = missing.length ? missing.join('·') + ' 기운이 이름에 없어요.' : '다섯 기운이 모두 이름에 들어 있어요.';
    lines.push('오행 비율은 ' + OHAENG_KEYS.map(function (k) { return k + ' ' + counts[k]; }).join(' · ') + ' — ' + missingText);
    lines.push('부르기 좋은 소리와 이름에 담은 뜻이 가장 중요하다고 합니다. 이 풀이는 전통 소리 놀이로 가볍게 즐겨 주세요.');
    return lines;
  }

  function buildShareText(res) {
    var seq = [];
    for (var i = 0; i < res.chars.length; i++) {
      var c = res.chars[i];
      seq.push(c.ch + '(' + c.baseCho + '·' + c.ohaeng + ')');
    }
    var flows = [], links = res.links;
    for (var j = 0; j < links.length; j++) {
      flows.push(links[j].from + '→' + links[j].to + ' ' + links[j].label + '(' + links[j].phrase + ')');
    }
    var countsTxt = OHAENG_KEYS.map(function (k) { return k + ' ' + res.counts[k]; }).join(' · ');
    var lines = [
      '[육아한눈 무료 이름풀이 · 재미용]',
      res.fullName + ' — 발음오행: ' + seq.join(' → '),
      '· 소리 흐름: ' + (flows.length ? flows.join(' / ') : '한 글자 이름'),
      '· 오행 비율: ' + countsTxt + (res.missing.length ? ' (없는 기운: ' + res.missing.join(', ') + ')' : ''),
      '· 받침 리듬: ' + res.rhythm.pattern.join('-') + ' (' + res.rhythm.title + ')',
      '· 모음 음양: ' + res.eumyang.pattern.join('-') + ' (' + res.eumyang.title + ')',
      '· 한 줄: ' + res.summary[0],
      '전통 발음오행(초성 기준)으로 보는 참고·재미용 풀이입니다.',
      'https://yukahannun.com/naming.html'
    ];
    return lines.join('\n');
  }

  function analyze(surnameRaw, givenRaw) {
    var v = validateName(surnameRaw, givenRaw);
    if (!v.ok) return v;

    var chars = buildChars(v.surname, v.given);
    var links = buildLinks(chars);
    var counts = countOhaeng(chars);
    var missing = [];
    var ratios = {};
    for (var i = 0; i < OHAENG_KEYS.length; i++) {
      var k = OHAENG_KEYS[i];
      if (counts[k] === 0) missing.push(k);
      ratios[k] = Math.round((counts[k] / chars.length) * 100);
    }
    var dominant = OHAENG_KEYS.slice().sort(function (a, b) { return counts[b] - counts[a]; })[0];

    var res = {
      ok: true,
      surname: v.surname,
      given: v.given,
      fullName: v.fullName,
      chars: chars,
      links: links,
      counts: counts,
      ratios: ratios,
      missing: missing,
      dominant: dominant,
      rhythm: buildRhythm(chars, v.given.length),
      eumyang: buildEumyang(chars),
      syllableCount: chars.length,
      syllableParity: (chars.length % 2 === 1) ? '홀(양)' : '짝(음)'
    };
    res.headline = flowHeadline(links);
    res.summary = buildSummary(chars, links, counts, missing);
    res.shareText = buildShareText(res);
    return res;
  }

  /* ─────────────────────────────────────────────────────────
     6. 인기 이름 데이터 (대법원 전자가족관계등록시스템 공개 통계)
     - official: 「상위 출생신고 이름 현황」 전국 · 등록일 기준 잠정치, 연도별 상위 20위
     - top100  : 「상위 출생신고 이름 현황」을 가공한 공개 집계(2019·2021년 100위권) 중
                 상위 20위에 오르지 않은 목(ㄱ·ㅋ) 기운 이름 1개만 보충
     ───────────────────────────────────────────────────────── */
  var POPULAR = [
    /* ── 남아 2024·2025 상위 20위 ── */
    { name: '도윤', g: 'm', tags: ['세련된', '또렷한'], unisex: false,
      official: { 2025: { rank: 1, count: 2336 }, 2024: { rank: 3, count: 1759 } } },
    { name: '이준', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2025: { rank: 2, count: 1958 }, 2024: { rank: 1, count: 1872 } } },
    { name: '하준', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2025: { rank: 3, count: 1911 }, 2024: { rank: 2, count: 1780 } } },
    { name: '시우', g: 'm', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 4, count: 1797 }, 2024: { rank: 5, count: 1597 } } },
    { name: '이안', g: 'm', g2: 'f', tags: ['부드러운', '세련된'], unisex: true,
      official: { 2025: { rank: 6, count: 1653 }, 2024: { rank: 9, count: 1400 } } },
    { name: '태오', g: 'm', tags: ['세련된', '또렷한'], unisex: false,
      official: { 2025: { rank: 7, count: 1637 }, 2024: { rank: 10, count: 1392 } } },
    { name: '서준', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2025: { rank: 8, count: 1598 }, 2024: { rank: 6, count: 1541 } } },
    { name: '선우', g: 'm', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 9, count: 1541 }, 2024: { rank: 7, count: 1485 } } },
    { name: '은우', g: 'm', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 10, count: 1495 }, 2024: { rank: 4, count: 1614 } } },
    { name: '수호', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2025: { rank: 11, count: 1458 }, 2024: { rank: 11, count: 1383 } } },
    { name: '이현', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2025: { rank: 12, count: 1444 }, 2024: { rank: 13, count: 1327 } } },
    { name: '도하', g: 'm', tags: ['세련된', '부드러운'], unisex: false,
      official: { 2025: { rank: 13, count: 1442 }, 2024: { rank: 15, count: 1283 } } },
    { name: '지호', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2025: { rank: 14, count: 1387 }, 2024: { rank: 14, count: 1320 } } },
    { name: '우주', g: 'm', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 15, count: 1385 }, 2024: { rank: 16, count: 1257 } } },
    { name: '유준', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2025: { rank: 16, count: 1284 }, 2024: { rank: 8, count: 1412 } } },
    { name: '은호', g: 'm', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 17, count: 1278 } } },
    { name: '윤우', g: 'm', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 18, count: 1275 } } },
    { name: '주원', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2025: { rank: 19, count: 1154 }, 2024: { rank: 18, count: 1061 } } },
    { name: '시윤', g: 'm', g2: 'f', tags: ['부드러운', '세련된'], unisex: true,
      official: { 2025: { rank: 20, count: 1153 } } },
    { name: '예준', g: 'm', tags: ['또렷한'], unisex: false,
      official: { 2024: { rank: 17, count: 1153 } } },
    { name: '로운', g: 'm', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2024: { rank: 19, count: 1051 } } },
    { name: '지한', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2024: { rank: 20, count: 1050 } } },

    /* ── 여아 2024·2025 상위 20위 ── */
    { name: '서아', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 1, count: 2016 }, 2024: { rank: 1, count: 1927 } } },
    { name: '서윤', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 2, count: 1877 }, 2024: { rank: 11, count: 1255 } } },
    { name: '하린', g: 'f', g2: 'm', tags: ['부드러운', '또렷한', '세련된'], unisex: true,
      official: { 2025: { rank: 3, count: 1830 }, 2024: { rank: 3, count: 1493 } } },
    { name: '이서', g: 'f', tags: ['부드러운', '또렷한'], unisex: false,
      official: { 2025: { rank: 4, count: 1785 }, 2024: { rank: 2, count: 1925 } } },
    { name: '하윤', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 5, count: 1721 }, 2024: { rank: 5, count: 1398 } } },
    { name: '아린', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 6, count: 1611 }, 2024: { rank: 9, count: 1281 } } },
    { name: '지안', g: 'f', g2: 'm', tags: ['부드러운', '세련된'], unisex: true,
      official: { 2025: { rank: 7, count: 1594 }, 2024: { rank: 5, count: 1398 } } },
    { name: '지유', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 8, count: 1456 }, 2024: { rank: 4, count: 1423 } } },
    { name: '아윤', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 9, count: 1452 }, 2024: { rank: 7, count: 1397 } } },
    { name: '시아', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 10, count: 1435 }, 2024: { rank: 10, count: 1278 } } },
    { name: '윤서', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 11, count: 1249 }, 2024: { rank: 17, count: 971 } } },
    { name: '지아', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 12, count: 1237 }, 2024: { rank: 8, count: 1365 } } },
    { name: '지우', g: 'f', g2: 'm', tags: ['부드러운', '세련된'], unisex: true,
      official: { 2025: { rank: 13, count: 1208 }, 2024: { rank: 12, count: 1120 } } },
    { name: '유나', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 14, count: 1189 }, 2024: { rank: 13, count: 1037 } } },
    { name: '채이', g: 'f', tags: ['세련된', '부드러운'], unisex: false,
      official: { 2025: { rank: 15, count: 1161 } } },
    { name: '수아', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 16, count: 1102 }, 2024: { rank: 16, count: 974 } } },
    { name: '채아', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2025: { rank: 17, count: 1070 }, 2024: { rank: 15, count: 1003 } } },
    { name: '도아', g: 'f', tags: ['세련된', '부드러운'], unisex: false,
      official: { 2025: { rank: 18, count: 1046 } } },
    { name: '예린', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 19, count: 1031 } } },
    { name: '유하', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2025: { rank: 20, count: 1023 } } },
    { name: '유주', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2024: { rank: 14, count: 1027 } } },
    { name: '윤슬', g: 'f', tags: ['세련된', '또렷한'], unisex: false,
      official: { 2024: { rank: 18, count: 967 } } },
    { name: '서하', g: 'f', tags: ['부드러운'], unisex: false,
      official: { 2024: { rank: 19, count: 943 } } },
    { name: '리아', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2024: { rank: 20, count: 917 } } },

    /* ── 오행 보완 (목·수) : 대법원 상위 20위 이력이 있는 인기 이름 ── */
    { name: '건우', g: 'm', tags: ['또렷한', '부드러운', '세련된'], unisex: false,
      official: { 2013: { rank: 14, count: 1586 }, 2015: { rank: 20, count: 1480 }, 2016: { rank: 16, count: 1518 }, 2019: { rank: 13, count: 1376 }, 2020: { rank: 11, count: 1257 }, 2021: { rank: 16, count: 1119 } } },
    { name: '민준', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2013: { rank: 2, count: 2778 }, 2014: { rank: 2, count: 4133 }, 2015: { rank: 1, count: 3832 }, 2016: { rank: 1, count: 2952 }, 2019: { rank: 8, count: 1622 }, 2020: { rank: 14, count: 1245 }, 2021: { rank: 14, count: 1205 }, 2022: { rank: 20, count: 1023 } } },
    { name: '민재', g: 'm', tags: ['또렷한', '세련된'], unisex: false,
      official: { 2013: { rank: 16, count: 1446 } } },
    { name: '민서', g: 'f', tags: ['부드러운', '또렷한', '세련된'], unisex: false,
      official: { 2013: { rank: 5, count: 2409 }, 2014: { rank: 7, count: 2382 }, 2015: { rank: 7, count: 2280 }, 2016: { rank: 11, count: 1761 }, 2017: { rank: 18, count: 1276 }, 2018: { rank: 15, count: 1276 } } },
    { name: '지민', g: 'f', g2: 'm', tags: ['부드러운', '세련된', '또렷한'], unisex: true,
      official: { 2013: { rank: 15, count: 1818 }, 2014: { rank: 16, count: 1761 }, 2015: { rank: 15, count: 1804 } } },
    { name: '수빈', g: 'f', tags: ['부드러운', '세련된'], unisex: false,
      official: { 2014: { rank: 19, count: 1600 } } },
    { name: '가은', g: 'f', tags: ['부드러운', '또렷한', '세련된'], unisex: false,
      official: {}, top100: { 2019: { rank: 65, count: 543 }, 2021: { rank: 80, count: 359 } } }
  ];

  var NAMES_BY_NAME = {};
  (function () {
    for (var i = 0; i < POPULAR.length; i++) NAMES_BY_NAME[POPULAR[i].name] = POPULAR[i];
  })();

  function yearsOf(entry) {
    var ys = [];
    for (var y in entry.official) {
      if (Object.prototype.hasOwnProperty.call(entry.official, y)) ys.push(Number(y));
    }
    ys.sort(function (a, b) { return b - a; });
    return ys;
  }

  function latestOfficial(entry) {
    var ys = yearsOf(entry);
    if (!ys.length) return null;
    var y = ys[0];
    return { year: y, rank: entry.official[y].rank, count: entry.official[y].count };
  }

  function bestOfficial(entry) {
    var best = null, ys = yearsOf(entry);
    for (var i = 0; i < ys.length; i++) {
      var s = entry.official[ys[i]];
      if (!best || s.count > best.count) best = { year: ys[i], rank: s.rank, count: s.count };
    }
    return best;
  }

  function bestTop100(entry) {
    var best = null;
    if (!entry.top100) return null;
    for (var y in entry.top100) {
      if (Object.prototype.hasOwnProperty.call(entry.top100, y)) {
        var s = entry.top100[y];
        if (!best || Number(y) > best.year) best = { year: Number(y), rank: s.rank, count: s.count };
      }
    }
    return best;
  }

  function nameOhaeng(name) {
    var out = [];
    for (var i = 0; i < name.length; i++) {
      var d = decompose(name.charAt(i));
      if (!d) continue;
      var oh = ohaengOfCho(d.cho);
      out.push({ ch: d.ch, cho: d.cho, baseCho: baseCho(d.cho), ohaeng: oh, hanja: OHAENG_INFO[oh].hanja });
    }
    return out;
  }

  function elementPresence(name) {
    var parts = nameOhaeng(name);
    var has = { '목': false, '화': false, '토': false, '금': false, '수': false };
    for (var i = 0; i < parts.length; i++) has[parts[i].ohaeng] = true;
    return has;
  }

  /**
   * 인기 이름 필터
   * opts: { gender: '' | 'm' | 'f' | 'u', element: '' | '목'|'화'|'토'|'금'|'수', feel: '' | '부드러운'|'또렷한'|'세련된', surname: '' }
   */
  function recommend(opts) {
    opts = opts || {};
    var gender = opts.gender || '';
    var element = opts.element || '';
    var feel = opts.feel || '';
    var surname = cleanInput(opts.surname || '');
    var surnameValid = surname.length >= 1 && surname.length <= 2 && validateName(surname, '가').ok ? surname : '';
    if (surname && !surnameValid) surname = '';

    var list = [];
    for (var i = 0; i < POPULAR.length; i++) {
      var e = POPULAR[i];
      if (gender === 'm' && e.g !== 'm' && e.g2 !== 'm') continue;
      if (gender === 'f' && e.g !== 'f' && e.g2 !== 'f') continue;
      if (gender === 'u' && !e.unisex) continue;
      if (feel && e.tags.indexOf(feel) === -1) continue;
      if (element) {
        var has = elementPresence(e.name);
        if (!has[element]) continue;
      }
      list.push(e);
    }

    // 최신 공식 순위 → 오래된 공식 순위 → 100위권 순서
    list.sort(function (a, b) {
      var la = latestOfficial(a), lb = latestOfficial(b);
      var ya = la ? la.year : 0, yb = lb ? lb.year : 0;
      if (ya !== yb) return yb - ya;
      if (la && lb && la.rank !== lb.rank) return la.rank - lb.rank;
      return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });

    var out = [];
    for (var j = 0; j < list.length; j++) {
      var item = list[j];
      var oh = nameOhaeng(item.name);
      var rec = {
        name: item.name,
        g: item.g,
        unisex: !!item.unisex,
        tags: item.tags.slice(),
        ohaeng: oh,
        elements: oh.map(function (p) { return p.ohaeng; }),
        latest: latestOfficial(item),
        best: bestOfficial(item),
        top100: bestTop100(item),
        officialYears: yearsOf(item),
        allOfficial: item.official
      };
      if (surname) {
        var res = analyze(surname, item.name);
        if (res.ok) {
          rec.fullName = res.fullName;
          rec.links = res.links;
          rec.headline = res.headline;
          rec.saeng = res.links.filter(function (l) { return l.type === 'saeng'; }).length;
          rec.bi = res.links.filter(function (l) { return l.type === 'bi'; }).length;
          rec.geuk = res.links.filter(function (l) { return l.type === 'geuk'; }).length;
        }
      }
      out.push(rec);
    }
    return out;
  }

  return {
    CHOSEONG: CHOSEONG,
    OHAENG_KEYS: OHAENG_KEYS,
    OHAENG_INFO: OHAENG_INFO,
    SAENG_NEXT: SAENG_NEXT,
    KEUK_NEXT: KEUK_NEXT,
    POPULAR: POPULAR,
    isHangulSyllable: isHangulSyllable,
    decompose: decompose,
    baseCho: baseCho,
    ohaengOfCho: ohaengOfCho,
    ohaengOfChar: ohaengOfChar,
    vowelClass: vowelClass,
    cleanInput: cleanInput,
    validateName: validateName,
    relationOf: relationOf,
    analyze: analyze,
    nameOhaeng: nameOhaeng,
    elementPresence: elementPresence,
    latestOfficial: latestOfficial,
    bestOfficial: bestOfficial,
    recommend: recommend
  };
});
