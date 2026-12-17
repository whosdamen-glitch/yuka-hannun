/* ============================================================
   육아한눈 · medical.js — 2026 실손보험 청구액 · 연말정산 의료비 공제 계산기
   (2026년 귀속 연말정산 = 2027년 1~2월 회사 정산 기준)

   근거
   - 「소득세법」 제59조의4 제2항(의료비 세액공제), 같은 법 시행령 제118조의5
     → 총급여 3% 초과분, 일반 부양가족 연 700만 원 한도,
       본인·6세 이하·65세 이상·장애인·중증질환자 등 한도 없음,
       미숙아·선천성이상아 20%, 난임시술비 30%
     → 문턱(3%)은 공제율이 낮은 1호(일반) → 2호(본인 등) → 3호(미숙아) → 4호(난임) 순서로 차감
   - 「소득세법」 제59조의4, 국세청 「연말정산 종합 안내」(의료비),
     국세청 보도참고자료 「자주 하는 연말정산 실수! 오답노트」(2026. 1. 23.)
     → 실손보험금·본인부담상한제 사후환급금은 의료비 지출액에서 제외
   - 4세대 실손의료보험 표준약관(금융위원회 보도자료 2021. 6. 29.)
     → 급여 20% · 비급여 30% 자기부담,
       통원 최소공제 병·의원 1만 원 / 종합·상급종합 2만 원, 비급여 3만 원
   - 금융위원회 보도자료(2026. 5. 6.) 5세대 실손 출시, (2026. 11. 19.) 실손24 연계 현황
   - 금융감독원 통원의료비 간편청구 기준(2015. 1. 시행)
   - 「상법」 제658조(보험금 지급기한 10일), 제662조(보험금청구권 3년 소멸시효)

   ※ 계산은 브라우저 안에서만 이루어지며 입력값은 서버로 보내지 않습니다.
   ※ 4세대 실손 가입자를 기준으로 한 참고 계산기입니다(1~3세대·5세대는 FAQ 참고).
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 기준값 ───────────────────────────────────────────── */
  var C = {
    /* 4세대 실손의료보험 (2021.7.1 ~ 2026.5.5 판매) */
    RATE_COVERED: 0.20,          // 급여 자기부담률
    RATE_NON: 0.30,              // 비급여 자기부담률
    MIN_CLINIC: 10000,           // 통원 급여 최소공제: 병·의원·약국
    MIN_TERTIARY: 20000,         // 통원 급여 최소공제: 종합·상급종합
    MIN_NON: 30000,              // 통원 비급여 최소공제
    NON_VISIT_CAP: 200000,       // 비급여 통원 회당 보상한도
    ANNUAL_CAP: 50000000,        // 급여·비급여 각 연간 보상한도

    /* 2026년 귀속 의료비 세액공제 */
    THRESHOLD: 0.03,             // 총급여의 3% 초과분
    GENERAL_LIMIT: 7000000,      // 일반 부양가족 합산 한도
    RATE_MED: 0.15,
    RATE_PREMATURE: 0.20,        // 미숙아·선천성이상아
    RATE_INFERTILITY: 0.30,      // 난임시술비
    LOCAL_RATE: 0.10             // 지방소득세
  };

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function clampInt(v, min, max, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }
  function r0(v) { return Math.round(num(v)); }

  /* ── 입력 정규화 ──────────────────────────────────────── */
  function normGroup(o) {
    var g = o || {};
    return {
      visits: clampInt(g.visits, 1, 200, 1),
      hospital: g.hospital === 'tertiary' ? 'tertiary'
        : (g.hospital === 'hospital' ? 'hospital' : 'clinic'),
      covered: num(g.covered),
      nonCovered: num(g.nonCovered),
      inpatient: !!g.inpatient,
      inCovered: num(g.inCovered),
      inNonCovered: num(g.inNonCovered),
      received: num(g.received),
      receivedEntered: !!g.receivedEntered || num(g.received) > 0,
      noLimit: !!g.noLimit
    };
  }

  function normalize(input) {
    var i = input || {};
    var s = i.groups || i;   /* groups 없이 가족별 값을 바로 넘겨도 받습니다 */
    return {
      gross: num(i.gross),
      useEstimate: !!i.useEstimate,
      groups: {
        self: normGroup(s.self),
        child: normGroup(s.child),
        general: normGroup(s.general)
      },
      premature: num(i.premature),
      infertility: num(i.infertility)
    };
  }

  /* ── 4세대 실손: 한 사람의 연간 병원비 → 예상 보험금 ───── */
  function groupClaim(g) {
    var visits = g.visits;
    var minOut = g.hospital === 'tertiary' ? C.MIN_TERTIARY : C.MIN_CLINIC;

    var covPer = visits ? g.covered / visits : 0;
    var nonPer = visits ? g.nonCovered / visits : 0;

    /* 급여 통원: 20%와 최소공제액 중 큰 금액을 뺍니다 */
    var covSelfPer = Math.max(covPer * C.RATE_COVERED, minOut);
    var covPayPer = Math.max(0, covPer - covSelfPer);
    var covPay = r0(covPayPer * visits);
    var covSelf = Math.max(0, g.covered - covPay);

    /* 비급여 통원: 30%와 3만 원 중 큰 금액, 회당 20만 원 한도 */
    var nonSelfPer = Math.max(nonPer * C.RATE_NON, C.MIN_NON);
    var nonPayPerRaw = Math.max(0, nonPer - nonSelfPer);
    var nonPayPer = Math.min(nonPayPerRaw, C.NON_VISIT_CAP);
    var nonPay = r0(nonPayPer * visits);
    var nonSelf = Math.max(0, g.nonCovered - nonPay);

    /* 입원: 급여 20% · 비급여 30%, 최소공제 없음 */
    var inPay = g.inpatient ? Math.round(g.inCovered * (1 - C.RATE_COVERED) + g.inNonCovered * (1 - C.RATE_NON)) : 0;
    var inExpense = g.inpatient ? g.inCovered + g.inNonCovered : 0;

    var expense = g.covered + g.nonCovered + inExpense;
    var payableRaw = covPay + nonPay + inPay;
    var payable = Math.min(payableRaw, C.ANNUAL_CAP);

    return {
      visits: visits,
      hospital: g.hospital,
      minOut: minOut,
      expense: r0(expense),
      covered: r0(g.covered),
      nonCovered: r0(g.nonCovered),
      inCovered: r0(g.inpatient ? g.inCovered : 0),
      inNonCovered: r0(g.inpatient ? g.inNonCovered : 0),
      inExpense: r0(inExpense),
      covPer: r0(covPer),
      covSelfPer: r0(covSelfPer),
      covPayPer: r0(covPayPer),
      covPay: covPay,
      covSelf: r0(covSelf),
      nonPer: r0(nonPer),
      nonSelfPer: r0(nonSelfPer),
      nonPayPer: r0(nonPayPer),
      nonPay: nonPay,
      nonSelf: r0(nonSelf),
      nonCapped: nonPayPerRaw > C.NON_VISIT_CAP,
      inPay: inPay,
      payable: payable,
      payableRaw: payableRaw,
      annualCapped: payableRaw > C.ANNUAL_CAP,
      deductible: Math.max(0, r0(expense) - payable),
      covZero: g.covered > 0 && covPay === 0,
      nonZero: g.nonCovered > 0 && nonPay === 0
    };
  }

  /* ── 실손 예상 청구액 합계 ────────────────────────────── */
  function estimate(input) {
    var inp = normalize(input);
    var keys = ['self', 'child', 'general'];
    var out = { groups: {}, expense: 0, payable: 0, deductible: 0, visits: 0 };
    keys.forEach(function (k) {
      var c = groupClaim(inp.groups[k]);
      out.groups[k] = c;
      out.expense += c.expense;
      out.payable += c.payable;
      out.deductible += c.deductible;
      if (c.expense > 0) out.visits += inp.groups[k].visits;
    });
    return out;
  }

  /* ── 의료비 세액공제 ─────────────────────────────────────
     reimb: 가족별로 차감할 실손보험금(원). 없으면 4세대 예상 청구액을 씁니다.
  ─────────────────────────────────────────────────────── */
  function deduction(input, reimb) {
    var inp = normalize(input);
    var est = estimate(inp);
    var zero = !reimb;
    var r = reimb || {};

    function netOf(key) {
      var c = est.groups[key];
      var recv = zero ? 0 : num(r[key]);
      return Math.max(0, c.expense - recv);
    }

    var net = {
      self: netOf('self'),
      child: netOf('child'),
      general: netOf('general'),
      premature: inp.premature,
      infertility: inp.infertility
    };

    var noLimitGeneral = !!inp.groups.general.noLimit;
    var threshold = Math.round(inp.gross * C.THRESHOLD);
    var rem = threshold;
    var genBase = 0;
    var genApplied = 0;
    var genOver = 0;

    /* 1호: 그 밖의 기본공제 대상자 — 문턱을 뺀 뒤 연 700만 원 한도
       단, 65세 이상·장애인·중증질환자는 2호(한도 없음)로 계산합니다. */
    if (!noLimitGeneral) {
      genBase = Math.max(0, net.general - rem);
      genApplied = Math.min(genBase, C.GENERAL_LIMIT);
      genOver = Math.max(0, genBase - C.GENERAL_LIMIT);
      rem = Math.max(0, rem - net.general);
    }

    /* 2호: 본인·6세 이하 — 한도 없음, 1호가 못 채운 문턱만큼 차감 */
    var selfBase = Math.max(0, net.self - rem);
    var selfApplied = selfBase;
    rem = Math.max(0, rem - net.self);

    var childBase = Math.max(0, net.child - rem);
    var childApplied = childBase;
    rem = Math.max(0, rem - net.child);

    /* 2호: 65세 이상·장애인·중증질환자 — 한도 없음 */
    if (noLimitGeneral) {
      genBase = Math.max(0, net.general - rem);
      genApplied = genBase;
      rem = Math.max(0, rem - net.general);
    }

    /* 3호: 미숙아·선천성이상아 20% */
    var premBase = Math.max(0, net.premature - rem);
    var premApplied = premBase;
    rem = Math.max(0, rem - net.premature);

    /* 4호: 난임시술비 30% */
    var infBase = Math.max(0, net.infertility - rem);
    var infApplied = infBase;

    var genCredit = Math.round(genApplied * C.RATE_MED);
    var selfCredit = Math.round(selfApplied * C.RATE_MED);
    var childCredit = Math.round(childApplied * C.RATE_MED);
    var premCredit = Math.round(premApplied * C.RATE_PREMATURE);
    var infCredit = Math.round(infApplied * C.RATE_INFERTILITY);
    var credit = genCredit + selfCredit + childCredit + premCredit + infCredit;

    var totalExpense = est.expense + inp.premature + inp.infertility;
    var totalReimb = zero ? 0 : (num(r.self) + num(r.child) + num(r.general));
    var netTotal = net.self + net.child + net.general + net.premature + net.infertility;

    return {
      estimate: est,
      net: net,
      totalExpense: r0(totalExpense),
      totalReimb: r0(totalReimb),
      netTotal: r0(netTotal),
      threshold: threshold,
      applied: {
        general: genApplied,
        self: selfApplied,
        child: childApplied,
        premature: premApplied,
        infertility: infApplied
      },
      creditBy: {
        general: genCredit,
        self: selfCredit,
        child: childCredit,
        premature: premCredit,
        infertility: infCredit
      },
      credit: credit,
      creditLocal: Math.round(credit * (1 + C.LOCAL_RATE)),
      appliedTotal: genApplied + selfApplied + childApplied + premApplied + infApplied,
      generalOver: genOver,
      generalNoLimit: noLimitGeneral,
      thresholdShort: Math.max(0, threshold - netTotal),
      limited: !noLimitGeneral && genApplied < genBase,
      noTax: credit === 0
    };
  }

  /* ── 화면에서 쓰는 실손 수령액 결정 ────────────────────── */
  function reimbMap(inp) {
    var est = inp._est || estimate(inp);
    if (inp.useEstimate) {
      return {
        self: est.groups.self.payable,
        child: est.groups.child.payable,
        general: est.groups.general.payable,
        estimated: true
      };
    }
    return {
      self: inp.groups.self.received,
      child: inp.groups.child.received,
      general: inp.groups.general.received,
      estimated: false
    };
  }

  /* ── 종합 계산 ────────────────────────────────────────── */
  function calc(input) {
    var inp = normalize(input);
    var est = estimate(inp);
    inp._est = est;
    var reimb = reimbMap(inp);

    var ded = deduction(inp, reimb);
    var noReimb = deduction(inp, null);

    var reduction = Math.max(0, noReimb.credit - ded.credit);
    var reductionLocal = Math.round(reduction * (1 + C.LOCAL_RATE));
    var netGain = ded.totalReimb - reductionLocal;

    /* 예상 청구액과 실제 수령액의 차이 (본인·자녀·부양가족) */
    var diff = 0;
    ['self', 'child', 'general'].forEach(function (k) {
      if (!inp.useEstimate && inp.groups[k].receivedEntered) {
        diff += Math.max(0, est.groups[k].payable - inp.groups[k].received);
      }
    });

    var excess = 0;
    ['self', 'child', 'general'].forEach(function (k) {
      if (!inp.useEstimate) {
        excess = Math.max(excess, inp.groups[k].received - est.groups[k].expense);
      }
    });
    var blankRecv = false;
    ['self', 'child', 'general'].forEach(function (k) {
      if (!inp.useEstimate && !inp.groups[k].receivedEntered && est.groups[k].expense > 0) blankRecv = true;
    });

    return {
      inp: inp,
      est: est,
      reimb: reimb,
      ded: ded,
      noReimb: noReimb,
      reduction: reduction,
      reductionLocal: reductionLocal,
      netGain: netGain,
      underClaimed: diff,
      excessReimb: excess,
      blankRecv: blankRecv,
      tips: buildTips(inp, est, ded, reimb, diff)
    };
  }

  /* ── 실손24 · 서류 체크 팁 ────────────────────────────── */
  function buildTips(inp, est, ded, reimb, diff) {
    var tips = [];
    var anyExpense = est.expense > 0 || inp.premature > 0 || inp.infertility > 0;
    var hasNon = inp.groups.self.nonCovered + inp.groups.child.nonCovered + inp.groups.general.nonCovered
      + inp.groups.self.inNonCovered + inp.groups.child.inNonCovered + inp.groups.general.inNonCovered > 0;
    var visits = inp.groups.self.visits + inp.groups.child.visits + inp.groups.general.visits;

    if (!anyExpense) {
      tips.push({ kind: 'info', text: '<b>병원비를 넣으면</b> 예상 청구액과 지금 챙겨야 할 서류를 알려 드립니다.' });
      return tips;
    }

    if (est.payable > 0) {
      tips.push({
        kind: 'info',
        text: '<b>실손24</b>에서 진료일과 병원을 고르면 진료비 계산서·영수증, 진료비 세부산정내역서, 처방전이 보험사로 바로 전송됩니다. 2026년 11월 기준 연계 병원은 전체의 <b>54.2%</b>라, 가기 전에 실손24 참여 병원인지 확인하세요.'
      });
    }

    if (diff > 0) {
      tips.push({
        kind: 'alert',
        text: '<b>예상보다 적게 받은 금액이 ' + won(diff) + '</b> 있습니다. 청구하지 않은 진료가 있는지 보험사 앱의 청구 내역과 영수증을 맞춰 보세요.'
      });
    }

    if (hasNon) {
      tips.push({
        kind: 'info',
        text: '<b>비급여 진료비가 있습니다.</b> 항목별 금액이 적힌 <b>진료비 세부산정내역서</b>를 꼭 챙기세요. 이 서류가 없으면 비급여 보장 여부를 확인하기 어렵습니다.'
      });
    }

    if (est.groups.self.covZero || est.groups.child.covZero || est.groups.general.covZero) {
      tips.push({
        kind: 'info',
        text: '급여 통원은 병·의원 <b>최소 1만 원</b>(종합·상급 2만 원)이 먼저 공제됩니다. 진료비가 그보다 적으면 청구해도 받을 금액이 0원일 수 있습니다.'
      });
    }

    if (est.groups.self.nonZero || est.groups.child.nonZero || est.groups.general.nonZero) {
      tips.push({
        kind: 'info',
        text: '비급여 통원은 <b>최소 3만 원</b>이 공제되고, 회당 보상한도는 20만 원입니다. 소액 비급여는 다음 진료와 합산되지 않으니 영수증을 모아 두세요.'
      });
    }

    if (visits >= 6) {
      tips.push({
        kind: 'info',
        text: '통원이 잦은 해입니다. <b>3만 원 이하</b> 통원은 청구서와 진료비 계산서·영수증만으로 간편 청구되고, 3만 원 초과~10만 원은 처방전(질병분류기호)까지 필요합니다.'
      });
    }

    if (reimb.estimated) {
      tips.push({
        kind: 'info',
        text: '아직 청구 전이라 <b>예상 청구액</b>으로 연말정산 공제를 계산했습니다. 실제 수령액이 다르면 ‘실손 청구 전’을 끄고 받은 금액을 넣어 다시 계산하세요.'
      });
    } else if (ded.totalReimb > 0) {
      tips.push({
        kind: 'info',
        text: '홈택스 <b>연말정산 간소화 자료에는 실손보험금이 자동으로 차감되지 않습니다.</b> 간소화 자료의 의료비에서 받은 보험금을 직접 빼야 합니다(2027년 1월 15일 개통 예정).'
      });
    }

    if (ded.noTax && ded.thresholdShort > 0) {
      tips.push({
        kind: 'info',
        text: '실손보험금을 뺀 의료비가 총급여 3%(' + won(ded.threshold) + ')에 ' + won(ded.thresholdShort) + ' 못 미쳐 <b>세액공제는 0원</b>입니다. 병원비가 더 있다면 12월 31일까지 낸 금액을 확인해 보세요.'
      });
    }

    if (inp.groups.general.noLimit) {
      tips.push({
        kind: 'info',
        text: '65세 이상·장애인·중증질환자 의료비는 700만 원 한도가 없습니다. 다만 총급여 3% 문턱은 똑같이 적용됩니다.'
      });
    }

    if (inp.premature > 0 || inp.infertility > 0) {
      tips.push({
        kind: 'info',
        text: '미숙아·선천성이상아 의료비(20%)와 난임시술비(30%)는 한도가 없지만, <b>총급여 3% 문턱은 똑같이</b> 적용됩니다.'
      });
    }

    if (!tips.length || tips.length < 2) {
      tips.push({ kind: 'info', text: '보험금청구권은 진료일부터 <b>3년</b>(상법 제662조)입니다. 기한이 가까운 영수증부터 청구하세요.' });
    }

    return tips.slice(0, 6);
  }

  /* ── 내보내기 ────────────────────────────────────────── */
  var API = {
    C: C,
    normalize: normalize,
    groupClaim: groupClaim,
    estimate: estimate,
    deduction: deduction,
    calc: calc,
    buildTips: buildTips
  };

  root.MedicalClaim = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;   // 노드 등 DOM 없는 환경

  /* ============================================================
     화면
     ============================================================ */
  var KEY = 'yuka-medical:v1';
  var $ = function (id) { return document.getElementById(id); };

  var F = {
    form: $('calc'),
    gross: $('gross'),
    useEstimate: $('useEstimate'),
    generalNoLimit: $('generalNoLimit'),
    premature: $('premature'),
    infertility: $('infertility'),
    selfSum: $('selfSum'),
    childSum: $('childSum'),
    genSum: $('genSum'),
    extraSum: $('extraSum'),
    hint: $('emptyHint'),
    demo: $('demoBtn'),
    results: $('results'),
    claimTotal: $('claimTotal'),
    claimSub: $('claimSub'),
    claimNote: $('claimNote'),
    dedTotal: $('dedTotal'),
    dedSub: $('dedSub'),
    dedBar: $('dedBar'),
    dedLegend: $('dedLegend'),
    medList: $('medList'),
    gainList: $('gainList'),
    gainNote: $('gainNote'),
    famBody: $('famBody'),
    famNote: $('famNote'),
    tipsList: $('tipsList'),
    stepsList: $('stepsList'),
    excessNote: $('excessNote'),
    blankNote: $('blankNote'),
    reset: $('reset'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  var GROUPS = ['self', 'child', 'general'];
  var GROUP_LABEL = { self: '본인', child: '6세 이하 자녀', general: '그 밖의 부양가족' };

  function F_(k, suffix) { return $(k + suffix); }

  var EL = {};
  GROUPS.forEach(function (k) {
    EL[k] = {
      visits: F_(k, 'Visits'),
      hosp: F_(k, 'Hosp'),
      cov: F_(k, 'Cov'),
      non: F_(k, 'Non'),
      inp: F_(k, 'Inp'),
      inCov: F_(k, 'InCov'),
      inNon: F_(k, 'InNon'),
      recv: F_(k, 'Recv'),
      inRow: F_(k, 'InpRow'),
      sum: k === 'general' ? $('genSum') : F_(k, 'Sum')
    };
  });

  function won(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('ko-KR') + '원';
  }
  function shortWon(n) {
    var v = Math.round(Number(n) || 0);
    if (v >= 100000000) return (v / 100000000).toFixed(v % 100000000 === 0 ? 0 : 2).replace(/\.?0+$/, '') + '억 원';
    if (v >= 10000) return Math.round(v / 10000).toLocaleString('ko-KR') + '만 원';
    return v.toLocaleString('ko-KR') + '원';
  }
  function pct(v, digits) {
    var d = digits == null ? 1 : digits;
    return (Number(v) * 100).toFixed(d).replace(/\.0$/, '') + '%';
  }
  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function parseMoney(s) {
    var d = digitsOf(s);
    return d ? parseInt(d, 10) : 0;
  }
  function comma(n) { return n ? Number(n).toLocaleString('ko-KR') : ''; }

  /* ── 입력 읽기 / 저장 ─────────────────────────────────── */
  function readGroup(k) {
    var e = EL[k];
    return {
      visits: parseMoney(e.visits.value) || 1,
      hospital: e.hosp.value,
      covered: parseMoney(e.cov.value),
      nonCovered: parseMoney(e.non.value),
      inpatient: e.inp.checked,
      inCovered: parseMoney(e.inCov.value),
      inNonCovered: parseMoney(e.inNon.value),
      received: parseMoney(e.recv.value),
      receivedEntered: String(e.recv.value).trim() !== ''
    };
  }

  function readInputs() {
    return normalize({
      gross: parseMoney(F.gross.value),
      useEstimate: F.useEstimate.checked,
      self: readGroup('self'),
      child: readGroup('child'),
      general: (function () {
        var g = readGroup('general');
        g.noLimit = F.generalNoLimit.checked;
        return g;
      })(),
      premature: parseMoney(F.premature.value),
      infertility: parseMoney(F.infertility.value)
    });
  }

  function save() {
    try {
      var o = {
        gross: F.gross.value,
        useEstimate: F.useEstimate.checked,
        premature: F.premature.value,
        infertility: F.infertility.value,
        generalNoLimit: F.generalNoLimit.checked,
        groups: {}
      };
      GROUPS.forEach(function (k) {
        var e = EL[k];
        o.groups[k] = {
          visits: e.visits.value, hospital: e.hosp.value,
          cov: e.cov.value, non: e.non.value,
          inp: e.inp.checked, inCov: e.inCov.value, inNon: e.inNon.value,
          recv: e.recv.value
        };
      });
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (err) { /* 저장이 막힌 브라우저는 넘어갑니다 */ }
  }

  function restore() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (err) { raw = null; }
    if (!raw) return false;
    var v;
    try { v = JSON.parse(raw); } catch (err) { return false; }
    if (!v) return false;
    if (v.gross) F.gross.value = comma(parseMoney(v.gross));
    if (v.premature) F.premature.value = comma(parseMoney(v.premature));
    if (v.infertility) F.infertility.value = comma(parseMoney(v.infertility));
    F.useEstimate.checked = !!v.useEstimate;
    F.generalNoLimit.checked = !!v.generalNoLimit;
    GROUPS.forEach(function (k) {
      var src = (v.groups || {})[k] || {};
      var e = EL[k];
      if (src.visits) e.visits.value = String(clampInt(parseMoney(src.visits), 1, 200, 1));
      if (src.hospital) e.hosp.value = src.hospital;
      if (src.cov) e.cov.value = comma(parseMoney(src.cov));
      if (src.non) e.non.value = comma(parseMoney(src.non));
      if (src.inCov) e.inCov.value = comma(parseMoney(src.inCov));
      if (src.inNon) e.inNon.value = comma(parseMoney(src.inNon));
      if (src.recv) e.recv.value = comma(parseMoney(src.recv));
      e.recv.dataset.entered = src.recv ? '1' : '';
      e.inp.checked = !!src.inp;
    });
    return true;
  }

  /* ── 접힌 항목 요약 ───────────────────────────────────── */
  function syncSummaries(inp) {
    GROUPS.forEach(function (k) {
      var g = inp.groups[k];
      var total = g.covered + g.nonCovered + (g.inpatient ? g.inCovered + g.inNonCovered : 0);
      var bits = [];
      if (total) {
        bits.push(g.visits + '회');
        bits.push(shortWon(total));
        if (g.inpatient) bits.push('입원 포함');
      if (k === 'general' && g.noLimit) bits.push('한도 없음');
      }
      EL[k].sum.textContent = bits.length ? bits.join(' · ') : '입력 없음';
      EL[k].inRow.hidden = !g.inpatient;
      EL[k].inp.closest('.toggle-card').classList.toggle('is-on', g.inpatient);
      EL[k].recv.disabled = inp.useEstimate;
      EL[k].recv.closest('.field').classList.toggle('is-dimmed', inp.useEstimate);
    });
    var extra = inp.premature + inp.infertility;
    F.extraSum.textContent = extra ? shortWon(extra) : '입력 없음';
    F.useEstimate.closest('.toggle-card').classList.toggle('is-on', inp.useEstimate);
    F.generalNoLimit.closest('.toggle-card').classList.toggle('is-on', !!inp.groups.general.noLimit);
  }

  /* ── 결과 그리기 ──────────────────────────────────────── */
  function render(inp) {
    var data = calc(inp);
    var est = data.est;
    var ded = data.ded;

    F.results.hidden = false;
    F.hint.hidden = true;

    /* 1) 실손 예상 청구액 */
    F.claimTotal.textContent = won(est.payable);
    F.claimSub.innerHTML = '병원비 <b>' + won(est.expense) + '</b> 중 내 부담 <b>' + won(est.deductible) + '</b> · 통원 ' + est.visits + '회 기준';
    if (est.payable === 0 && est.expense > 0) {
      F.claimNote.hidden = false;
      F.claimNote.textContent = '병원비가 통원 최소공제액보다 적어, 청구해도 받을 금액이 없습니다. 영수증은 3년간 보관하세요.';
    } else if (est.annualCapped) {
      F.claimNote.hidden = false;
      F.claimNote.textContent = '연간 보상한도(5,000만 원)에 걸려 예상 청구액을 한도까지만 계산했습니다.';
    } else {
      F.claimNote.hidden = true;
    }

    /* 2) 의료비 세액공제 */
    F.dedTotal.textContent = won(ded.credit);
    F.dedSub.innerHTML = '지방소득세 포함 <b>' + won(ded.creditLocal) + '</b> · 공제대상 의료비 <b>' + won(ded.appliedTotal) +
      '</b> · 총급여 3% 문턱 ' + won(ded.threshold);

    var segs = [
      { key: 'general', label: ded.generalNoLimit ? '65세 이상·장애인' : '그 밖의 부양가족', color: 'var(--sage)' },
      { key: 'self', label: '본인', color: 'var(--sage-mid)' },
      { key: 'child', label: '6세 이하 자녀', color: '#A8CDB8' },
      { key: 'premature', label: '미숙아', color: 'var(--gold)' },
      { key: 'infertility', label: '난임', color: 'var(--peach)' }
    ];
    var totalApplied = Math.max(1, ded.appliedTotal);
    F.dedBar.innerHTML = segs.map(function (s) {
      var v = ded.applied[s.key];
      if (!v) return '';
      return '<span style="width:' + (v / totalApplied * 100).toFixed(1) + '%;background:' + s.color + '"></span>';
    }).join('');
    F.dedLegend.innerHTML = segs.filter(function (s) { return ded.applied[s.key]; }).map(function (s) {
      return '<li><i style="background:' + s.color + '"></i>' + s.label + ' <b>' + shortWon(ded.applied[s.key]) + '</b></li>';
    }).join('') || '<li>공제 대상 의료비가 없습니다</li>';

    /* 3) 의료비 정리 */
    var medRows = [
      ['병원비 합계', won(ded.totalExpense), '급여·비급여·입원·미숙아·난임'],
      [data.reimb.estimated ? '실손 예상 청구액(차감)' : '실손보험금 수령액(차감)', won(ded.totalReimb), data.reimb.estimated ? '아직 청구 전이라 예상액으로 계산' : '받은 금액을 의료비에서 뺍니다'],
      ['차감 후 의료비', won(ded.netTotal), '실제로 내가 부담한 금액'],
      ['총급여 3% 문턱', won(ded.threshold), '이 금액을 넘는 부분만 공제'],
      [ded.generalNoLimit ? '65세 이상·장애인 한도' : '일반 부양가족 700만 원 한도',
        ded.net.general <= 0 ? '해당 없음' : (ded.generalNoLimit ? '한도 없음' : (ded.limited ? '한도 적용' : '한도 이내')),
        ded.net.general <= 0 ? '해당 가족 병원비가 없습니다'
          : (ded.generalNoLimit ? '본인과 같이 한도 없이 공제' : (ded.limited ? '넘는 ' + won(ded.generalOver) + '은 공제되지 않습니다' : '700만 원까지 인정'))]
    ];
    F.medList.innerHTML = medRows.map(function (row) {
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 4) 실손을 받으면 세금은 */
    var gainRows = [
      ['실손을 차감하지 않았다면', won(data.noReimb.credit)],
      ['실손을 차감한 실제 공제', won(ded.credit)],
      ['줄어든 공제 (지방세 포함)', won(data.reductionLocal)]
    ];
    F.gainList.innerHTML = gainRows.map(function (row, i) {
      return '<li' + (i === 2 ? ' class="soon"' : '') + '><span>' + row[0] + '</span><b>' + row[1] + '</b></li>';
    }).join('');
    if (ded.totalReimb > 0 && data.netGain >= 0) {
      F.gainNote.innerHTML = '실손보험금 <b>' + won(ded.totalReimb) + '</b>을 받으면 세액공제가 <b>' + won(data.reduction) +
        '</b>(지방세 포함 ' + won(data.reductionLocal) + ') 줄지만, 손에 남는 돈은 <b>' + won(data.netGain) +
        '</b>입니다. 청구를 미룰 이유가 없습니다.';
    } else if (!data.reimb.estimated && ded.totalReimb === 0 && est.payable > 0) {
      F.gainNote.innerHTML = '실손보험금을 아직 넣지 않았습니다. 실제로 받았다면 가족별 칸에 넣고, 청구 전이라면 위의 <b>‘아직 실손 청구 전’</b>을 켜 주세요.';
    } else {
      F.gainNote.textContent = '실손보험금을 차감하지 않으면 공제를 더 받는 것처럼 보이지만, 이는 잘못된 신고입니다. 간소화 자료의 의료비에서 받은 보험금을 직접 빼야 합니다.';
    }

    /* 5) 가족별 표 */
    var rows = GROUPS.map(function (k) {
      var c = est.groups[k];
      var recv = data.reimb[k];
      return {
        label: (k === 'general' && ded.generalNoLimit) ? '65세 이상·장애인' : GROUP_LABEL[k],
        expense: c.expense,
        payable: c.payable,
        recv: recv,
        entered: data.reimb.estimated || inp.groups[k].receivedEntered,
        applied: ded.applied[k],
        credit: ded.creditBy[k],
        zero: c.expense === 0
      };
    });
    if (inp.premature > 0 || inp.infertility > 0) {
      rows.push({
        label: '미숙아·선천성이상아', expense: inp.premature, payable: null, recv: null,
        applied: ded.applied.premature, credit: ded.creditBy.premature, zero: !inp.premature
      });
      rows.push({
        label: '난임시술비', expense: inp.infertility, payable: null, recv: null,
        applied: ded.applied.infertility, credit: ded.creditBy.infertility, zero: !inp.infertility
      });
    }
    F.famBody.innerHTML = rows.map(function (r) {
      var has = r.expense > 0;
      return '<tr' + (r.zero ? ' class="is-dim"' : '') + '>' +
        '<td data-l="구분"><b>' + r.label + '</b></td>' +
        '<td data-l="병원비">' + (has ? won(r.expense) : '—') + '</td>' +
        '<td data-l="예상 청구">' + (!has || r.payable == null ? '—' : (r.payable ? won(r.payable) : '0원')) + '</td>' +
        '<td data-l="실손 수령">' + (!has || r.recv == null ? '—' : (r.recv ? won(r.recv) : (r.entered ? '0원' : '미입력'))) + '</td>' +
        '<td data-l="공제대상">' + (!has ? '—' : (r.applied ? won(r.applied) : '0원')) + '</td>' +
        '<td data-l="세액공제">' + (!has ? '—' : (r.credit ? won(r.credit) : '0원')) + '</td></tr>';
    }).join('');
    F.famNote.innerHTML = '공제대상은 총급여 3% 문턱을 넘긴 뒤의 금액입니다. 표의 세액공제를 모두 더하면 위의 <b>' +
      won(ded.credit) + '</b>이 됩니다.';

    /* 6) 안내 */
    F.excessNote.hidden = !(data.excessReimb > 0);
    if (data.excessReimb > 0) {
      F.excessNote.innerHTML = '<b>실손보험금이 그 가족의 병원비보다 많습니다.</b> 받은 보험금의 원인이 된 의료비에서만 빼는 것이 원칙이라, 넘는 금액(' +
        won(data.excessReimb) + ')은 다른 가족 의료비에서 자동으로 빼지 않았습니다. 보험금 지급 내역을 확인해 주세요.';
    }
    F.blankNote.hidden = !data.blankRecv;
    if (!F.blankNote.hidden) {
      F.blankNote.innerHTML = '<b>실손보험금 수령액이 비어 있습니다.</b> 아직 청구 전이면 위의 <b>‘아직 실손 청구 전’</b>을 켜면 예상 청구액으로 공제를 계산합니다. 실손보험이 없다면 비워 두셔도 됩니다.';
    }

    /* 7) 팁 */
    F.tipsList.innerHTML = data.tips.map(function (t) {
      return '<li' + (t.kind === 'alert' ? ' class="is-alert"' : '') + '><span class="ti" aria-hidden="true">' +
        (t.kind === 'alert' ? '!' : '✓') + '</span><span>' + t.text + '</span></li>';
    }).join('');

    /* 8) 계산 과정 */
    var steps = [
      ['병원비 합계', won(ded.totalExpense), '급여·비급여·입원 + 미숙아·난임'],
      ['− 실손보험금', won(ded.totalReimb), data.reimb.estimated ? '4세대 예상 청구액으로 대신' : '받은 금액'],
      ['= 차감 후 의료비', won(ded.netTotal), '실제 부담액'],
      ['− 총급여 3%', won(Math.min(ded.threshold, ded.netTotal)), '문턱 ' + won(ded.threshold)],
      ['× 공제율', '15·20·30%', '일반·본인 15%, 미숙아 20%, 난임 30%'],
      ['= 의료비 세액공제', won(ded.credit), '지방소득세 포함 ' + won(ded.creditLocal)]
    ];
    F.stepsList.innerHTML = steps.map(function (row, i) {
      return '<li' + (i === steps.length - 1 ? ' class="is-total"' : '') + '><span>' + row[0] +
        (row[2] ? '<small>' + row[2] + '</small>' : '') + '</span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 9) 다음 단계 카드 — 실손을 뺀 공제액을 그대로 이어 줍니다 */
    if (window.YHNextStep) {
      YHNextStep.set('tool', {
        sub: '실손 ' + won(est.payable) + '을 빼면 의료비 공제는 ' + won(ded.credit) + '. 연말정산 전체로 계산해 보세요.'
      });
    }
    window.YH_SHARE_TEXT = '실손 예상 청구 ' + won(est.payable) + ' · 의료비 세액공제 ' + won(ded.credit) +
      ' (지방세 포함 ' + won(ded.creditLocal) + ')';

    F._data = data;
    F._inp = inp;
  }

  /* ── 결과 복사용 글 ───────────────────────────────────── */
  function summaryText() {
    var data = F._data;
    if (!data) return '';
    var est = data.est, ded = data.ded, inp = data.inp;
    var lines = [];
    lines.push('2026년 실손보험 청구·연말정산 의료비 공제 예상');
    lines.push('· 총급여 ' + won(inp.gross) + ' / 문턱(3%) ' + won(ded.threshold));
    lines.push('· 병원비 ' + won(ded.totalExpense) + ' → 4세대 실손 예상 청구액 ' + won(est.payable) + ' (내 부담 ' + won(est.deductible) + ')');
    lines.push('· ' + (data.reimb.estimated ? '실손 예상 청구액' : '실손 수령액') + ' ' + won(ded.totalReimb) + ' 차감 후 의료비 ' + won(ded.netTotal));
    lines.push('· 의료비 세액공제 ' + won(ded.credit) + ' (지방소득세 포함 ' + won(ded.creditLocal) + ')');
    if (data.underClaimed > 0) lines.push('· 예상보다 적게 받은 금액 ' + won(data.underClaimed));
    lines.push('※ 4세대 실손·2026년 귀속 기준을 단순화한 참고값입니다. 실제 지급액은 약관, 세액은 회사 정산으로 확인하세요.');
    return lines.join('\n');
  }

  /* ── 이벤트 ───────────────────────────────────────────── */
  function update(options) {
    var inp = readInputs();
    syncSummaries(inp);
    var expenseSum = inp.premature + inp.infertility;
    GROUPS.forEach(function (k) {
      var g = inp.groups[k];
      expenseSum += g.covered + g.nonCovered + (g.inpatient ? g.inCovered + g.inNonCovered : 0);
    });
    if (!inp.gross || expenseSum <= 0) {
      F.results.hidden = true;
      F.hint.hidden = false;
      F._data = null;
      return;
    }
    render(inp);
    if (!options || !options.silent) save();
  }

  var moneyFields = ['gross', 'premature', 'infertility'];
  GROUPS.forEach(function (k) {
    moneyFields.push(k + 'Cov', k + 'Non', k + 'InCov', k + 'InNon', k + 'Recv');
  });

  moneyFields.forEach(function (k) {
    var el = $(k);
    if (!el) return;
    el.addEventListener('input', function () {
      el.value = comma(parseMoney(el.value));
      update();
    });
    el.addEventListener('focus', function () { if (el.value === '0') el.value = ''; });
  });

  GROUPS.forEach(function (k) {
    var e = EL[k];
    e.visits.addEventListener('input', function () {
      var d = digitsOf(e.visits.value);
      e.visits.value = d ? String(Math.min(200, Math.max(1, parseInt(d, 10)))) : '';
      update();
    });
    e.visits.addEventListener('blur', function () {
      if (!e.visits.value) e.visits.value = '1';
      update();
    });
    e.hosp.addEventListener('change', function () { update(); });
    e.inp.addEventListener('change', function () { update(); });
  });

  F.useEstimate.addEventListener('change', function () { update(); });
  F.generalNoLimit.addEventListener('change', function () { update(); });

  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    update();
    if (F._data) F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (F.demo) {
    F.demo.addEventListener('click', function () {
      F.gross.value = comma(35000000);
      F.useEstimate.checked = false;
      var demo = {
        self: { visits: '6', hosp: 'clinic', cov: 900000, non: 600000, inp: false, inCov: '', inNon: '', recv: 1100000 },
        child: { visits: '10', hosp: 'clinic', cov: 500000, non: 400000, inp: true, inCov: 1800000, inNon: 200000, recv: 1600000 },
        general: { visits: '1', hosp: 'clinic', cov: '', non: '', inp: false, inCov: '', inNon: '', recv: '' }
      };
      GROUPS.forEach(function (k) {
        var e = EL[k], d = demo[k];
        e.visits.value = d.visits;
        e.hosp.value = d.hosp;
        e.cov.value = d.cov ? comma(d.cov) : '';
        e.non.value = d.non ? comma(d.non) : '';
        e.inp.checked = d.inp;
        e.inCov.value = d.inCov ? comma(d.inCov) : '';
        e.inNon.value = d.inNon ? comma(d.inNon) : '';
        e.recv.value = d.recv ? comma(d.recv) : '';
      });
      F.generalNoLimit.checked = false;
      F.premature.value = '';
      F.infertility.value = '';
      update();
    });
  }

  F.reset.addEventListener('click', function () {
    moneyFields.forEach(function (k) { var el = $(k); if (el) el.value = ''; });
    GROUPS.forEach(function (k) {
      var e = EL[k];
      e.visits.value = '1';
      e.hosp.value = 'clinic';
      e.inp.checked = false;
    });
    F.useEstimate.checked = false;
    F.generalNoLimit.checked = false;
    try { localStorage.removeItem(KEY); } catch (err) { }
    update({ silent: true });
    F.gross.focus();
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
    try { document.execCommand('copy'); done(); } catch (err) { }
    document.body.removeChild(ta);
  }

  F.printBtn.addEventListener('click', function () { window.print(); });

  /* 첫 화면 */
  var restored = restore();
  if (restored) update({ silent: true });
  else syncSummaries(readInputs());
})(typeof window !== 'undefined' ? window : this);
