/* ============================================================
   육아한눈 · tax.js — 2026년 귀속 연말정산 자녀·카드·의료비 공제 계산기
   (2027년 1~2월 회사 정산 기준)

   근거
   - 「소득세법」 제47조(근로소득공제), 제50조·제51조(기본공제),
     제55조(기본세율), 제59조(근로소득세액공제),
     제59조의2(자녀세액공제·출산입양세액공제), 제59조의3(연금계좌),
     제59조의4(특별세액공제: 보장성보험료·의료비·교육비), 제59조의4 제7항(표준세액공제)
   - 「조세특례제한법」 제126조의2(신용카드 등 사용금액 소득공제)
   - 소득세법 부칙(법률 제21548호, 2026. 4. 21.) 제2조
     → 2026년 귀속 자녀세액공제 연령은 만 9세 이상, 2017년생은 제외
   - 2026. 12. 16. 국세청 보도참고자료 「연말정산 꼼꼼하게 챙겨서 혜택으로
     돌려받으세요」 및 참고2(2026년 귀속분부터 적용되는 세법 개정사항)

   ※ 계산은 브라우저 안에서만 이루어지며 입력값은 서버로 보내지 않습니다.
   ※ 단순화한 참고 계산기입니다(아래 SIMPLIFY 안내 참고).
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 2026년 귀속 기준값 ─────────────────────────────── */
  var C = {
    PERSON: 1500000,              // 기본공제 1인당
    EARNED_DED_CAP: 20000000,     // 근로소득공제 한도
    PENSION_RATE: 0.045,          // 국민연금 근로자 부담(총급여 대비 단순 가정)
    CARD_RATE_CREDIT: 0.15,
    CARD_RATE_DEBIT: 0.30,
    CARD_RATE_MARKET: 0.40,
    CARD_RATE_TRANSIT: 0.40,
    CARD_THRESHOLD: 0.25,         // 총급여의 25% 초과분부터
    CARD_GROSS_LINE: 70000000,    // 7천만 원 기준 한도 분기
    CARD_BASE_NO_CHILD: [3000000, 2500000],
    CARD_BASE_ONE: [3500000, 2750000],
    CARD_BASE_TWO: [4000000, 3000000],
    CARD_EXTRA: [3000000, 2000000],
    INCOME_DED_TOTAL_CAP: 25000000, // 소득공제 종합한도(카드 등)
    MEDICAL_RATE: 0.15,
    MEDICAL_LIMIT: 7000000,       // 6세 이하·본인 외 부양가족 한도
    MEDICAL_THRESHOLD: 0.03,      // 총급여의 3% 초과분
    EDU_RATE: 0.15,
    EDU_LIMIT_PER_CHILD: 3000000, // 취학 전·초중고 1명당
    PENSION_LIMIT: 6000000,       // 연금저축
    PENSION_LIMIT_IRP: 9000000,   // 연금저축 + IRP 합산
    PENSION_RATE_HIGH: 0.15,      // 총급여 5,500만 원 이하
    PENSION_RATE_LOW: 0.12,
    INS_RATE: 0.12,
    INS_LIMIT: 1000000,
    STANDARD_CREDIT: 130000,      // 표준세액공제
    CHILD_CREDIT_1: 250000,
    CHILD_CREDIT_2: 550000,
    CHILD_CREDIT_EXTRA: 400000,   // 2명 초과 1명당
    BIRTH_CREDIT: [0, 300000, 500000, 700000], // 첫째·둘째·셋째 이상
    LOCAL_RATE: 0.10              // 지방소득세
  };

  /* 기본세율: 2026년 귀속 (소득세법 제55조) */
  var BRACKETS = [
    { up: 14000000, rate: 0.06, prog: 0 },
    { up: 50000000, rate: 0.15, prog: 1260000 },
    { up: 88000000, rate: 0.24, prog: 5760000 },
    { up: 150000000, rate: 0.35, prog: 15440000 },
    { up: 300000000, rate: 0.38, prog: 19940000 },
    { up: 500000000, rate: 0.40, prog: 25940000 },
    { up: 1000000000, rate: 0.42, prog: 35940000 },
    { up: Infinity, rate: 0.45, prog: 65940000 }
  ];

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function clampInt(v, min, max, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }

  /* ── 근로소득공제 (소득세법 제47조) ───────────────────── */
  function earnedDeduction(gross) {
    var g = num(gross), d;
    if (g <= 0) return 0;
    if (g <= 5000000) d = g * 0.70;
    else if (g <= 15000000) d = 3500000 + (g - 5000000) * 0.40;
    else if (g <= 45000000) d = 7500000 + (g - 15000000) * 0.15;
    else if (g <= 100000000) d = 12000000 + (g - 45000000) * 0.05;
    else d = 14750000 + (g - 100000000) * 0.02;
    d = Math.min(d, C.EARNED_DED_CAP);
    return Math.round(Math.min(d, g));
  }

  /* ── 종합소득 산출세액 (기본세율) ─────────────────────── */
  function progressiveTax(base) {
    var b = Math.max(0, num(base)), i, r;
    for (i = 0; i < BRACKETS.length; i++) {
      r = BRACKETS[i];
      if (b <= r.up) return Math.max(0, Math.round(b * r.rate - r.prog));
    }
    return 0;
  }

  function bracketRate(base) {
    var b = Math.max(0, num(base));
    for (var i = 0; i < BRACKETS.length; i++) if (b <= BRACKETS[i].up) return BRACKETS[i].rate;
    return 0.45;
  }

  /* ── 근로소득세액공제 (소득세법 제59조) ───────────────── */
  function earnedCreditCap(gross) {
    var g = num(gross);
    if (g <= 33000000) return 740000;
    if (g <= 70000000) return Math.max(660000, 740000 - (g - 33000000) * 0.008);
    if (g <= 120000000) return Math.max(500000, 660000 - (g - 70000000) * 0.5);
    return Math.max(200000, 500000 - (g - 120000000) * 0.5);
  }
  function earnedCreditRaw(tax) {
    var t = Math.max(0, num(tax));
    return t <= 1300000 ? t * 0.55 : 715000 + (t - 1300000) * 0.30;
  }

  /* ── 신용카드 등 사용금액 소득공제 (조특법 제126조의2) ── */
  function cardLimits(gross, children) {
    var idx = num(gross) <= C.CARD_GROSS_LINE ? 0 : 1;
    var base = children >= 2 ? C.CARD_BASE_TWO[idx]
      : (children === 1 ? C.CARD_BASE_ONE[idx] : C.CARD_BASE_NO_CHILD[idx]);
    return { base: base, extra: C.CARD_EXTRA[idx] };
  }

  function cardDeduction(gross, use, children) {
    var g = num(gross);
    var credit = num(use.credit), debit = num(use.debit);
    var market = num(use.market), transit = num(use.transit);
    var threshold = g * C.CARD_THRESHOLD;
    var totalUse = credit + debit + market + transit;
    var lim = cardLimits(g, children);

    var out = {
      threshold: Math.round(threshold),
      totalUse: totalUse,
      shortfall: Math.max(0, Math.round(threshold - totalUse)),
      rateSum: 0,
      usedDed: 0,
      deduction: 0,
      baseLimit: lim.base,
      extraLimit: lim.extra,
      basePart: 0,
      extraPart: 0,
      extraAvailable: 0,
      capped: false,
      isZero: true
    };

    if (!totalUse || totalUse <= threshold) return out;

    /* 최저사용금액(총급여 25%)은 공제율이 낮은 결제수단부터 차감합니다 */
    var remain = threshold;
    var c = credit, d = debit, m = market + transit, take;
    take = Math.min(remain, c); c -= take; remain -= take;
    take = Math.min(remain, d); d -= take; remain -= take;
    take = Math.min(remain, m); m -= take; remain -= take;

    var rateSum = Math.round(c * C.CARD_RATE_CREDIT + d * C.CARD_RATE_DEBIT + m * C.CARD_RATE_MARKET);
    if (rateSum <= 0) return out;

    var extraAvailable = Math.min(
      Math.round(market * C.CARD_RATE_MARKET + transit * C.CARD_RATE_TRANSIT),
      rateSum
    );

    var basePart = Math.min(rateSum, lim.base);
    var excess = rateSum - basePart;
    var extraPart = Math.min(excess, extraAvailable, lim.extra);
    var deduction = basePart + extraPart;

    out.rateSum = rateSum;
    out.usedDed = rateSum;
    out.basePart = basePart;
    out.extraPart = extraPart;
    out.extraAvailable = extraAvailable;
    out.deduction = Math.min(deduction, C.INCOME_DED_TOTAL_CAP);
    out.capped = rateSum >= lim.base + Math.min(lim.extra, extraAvailable);
    out.isZero = out.deduction <= 0;
    return out;
  }

  /* ── 자녀 관련 세액공제 ───────────────────────────────── */
  function childCreditOf(eligible) {
    var n = clampInt(eligible, 0, 10, 0);
    if (n <= 0) return 0;
    if (n === 1) return C.CHILD_CREDIT_1;
    if (n === 2) return C.CHILD_CREDIT_2;
    return C.CHILD_CREDIT_2 + (n - 2) * C.CHILD_CREDIT_EXTRA;
  }
  function birthCreditOf(order) {
    var o = clampInt(order, 0, 3, 0);
    return C.BIRTH_CREDIT[o] || 0;
  }

  /* ── 입력 정규화 ─────────────────────────────────────── */
  function normalize(input) {
    var i = input || {};
    var children = clampInt(i.children, 0, 10, 0);
    return {
      gross: num(i.gross),
      children: children,
      childEligible: Math.min(children, clampInt(i.childEligible, 0, 10, 0)),
      birth: clampInt(i.birth, 0, 3, 0),
      spouseNoIncome: !!i.spouseNoIncome,
      under6: !!i.under6,
      credit: num(i.credit),
      debit: num(i.debit),
      market: num(i.market),
      transit: num(i.transit),
      medical: num(i.medical),
      education: num(i.education),
      pension: num(i.pension),
      pensionIrp: !!i.pensionIrp,
      insurance: num(i.insurance)
    };
  }

  var ALL = {
    family: true, card: true, child: true, birth: true,
    medical: true, education: true, pension: true, insurance: true
  };
  var NONE = {
    family: false, card: false, child: false, birth: false,
    medical: false, education: false, pension: false, insurance: false
  };

  /* ── 한 조건의 세액 계산 ─────────────────────────────────
     flags 로 어떤 공제를 반영할지 정합니다(항목별 효과 계산용).
  ─────────────────────────────────────────────────────── */
  function evaluate(rawInput, flags) {
    var inp = normalize(rawInput);
    var f = flags || ALL;
    var gross = inp.gross;

    var earnedDed = earnedDeduction(gross);
    var laborIncome = Math.max(0, gross - earnedDed);

    var dependents = f.family ? (inp.children + (inp.spouseNoIncome ? 1 : 0)) : 0;
    var personalDed = (1 + dependents) * C.PERSON;
    var pensionDed = Math.round(gross * C.PENSION_RATE);

    var card = f.card
      ? cardDeduction(gross, { credit: inp.credit, debit: inp.debit, market: inp.market, transit: inp.transit }, inp.children)
      : cardDeduction(gross, { credit: 0, debit: 0, market: 0, transit: 0 }, inp.children);
    var cardDed = card.deduction;

    var incomeDedTotal = earnedDed + personalDed + pensionDed + cardDed;
    var taxBase = Math.max(0, laborIncome - personalDed - pensionDed - cardDed);
    var computedTax = progressiveTax(taxBase);
    var marginalRate = bracketRate(taxBase);

    var creditCap = Math.round(earnedCreditCap(gross));
    var earnedCreditCalc = Math.round(earnedCreditRaw(computedTax));
    var earnedCredit = Math.min(earnedCreditCalc, creditCap);

    /* 의료비 — 총급여 3% 초과분, 6세 이하·본인은 한도 없음 */
    var medBase = Math.max(0, inp.medical - gross * C.MEDICAL_THRESHOLD);
    var medTarget = (f.medical && inp.medical > 0)
      ? (inp.under6 ? medBase : Math.min(medBase, C.MEDICAL_LIMIT))
      : 0;
    var medCredit = Math.round(medTarget * C.MEDICAL_RATE);
    var medOver = f.medical && !inp.under6 ? Math.max(0, medBase - C.MEDICAL_LIMIT) : 0;

    /* 교육비 — 취학 전·초중고 1명당 300만 원 한도 */
    var eduCap = inp.children * C.EDU_LIMIT_PER_CHILD;
    var eduTarget = f.education ? Math.min(inp.education, eduCap) : 0;
    var eduCredit = Math.round(eduTarget * C.EDU_RATE);
    var eduOver = f.education ? Math.max(0, inp.education - eduCap) : 0;

    /* 연금계좌 — 연금저축 600만 원(IRP 합산 900만 원) */
    var penLimit = inp.pensionIrp ? C.PENSION_LIMIT_IRP : C.PENSION_LIMIT;
    var penRate = gross <= 55000000 ? C.PENSION_RATE_HIGH : C.PENSION_RATE_LOW;
    var penTarget = f.pension ? Math.min(inp.pension, penLimit) : 0;
    var penCredit = Math.round(penTarget * penRate);
    var penOver = f.pension ? Math.max(0, inp.pension - penLimit) : 0;

    /* 보장성보험료 — 100만 원 한도 12% */
    var insTarget = f.insurance ? Math.min(inp.insurance, C.INS_LIMIT) : 0;
    var insCredit = Math.round(insTarget * C.INS_RATE);
    var insOver = f.insurance ? Math.max(0, inp.insurance - C.INS_LIMIT) : 0;

    var specialTotal = medCredit + eduCredit + penCredit + insCredit;
    var standardUsed = specialTotal <= C.STANDARD_CREDIT;
    var specialApplied = standardUsed ? C.STANDARD_CREDIT : specialTotal;

    var childCredit = f.child ? childCreditOf(inp.childEligible) : 0;
    var birthCredit = f.birth ? birthCreditOf(inp.birth) : 0;

    var taxCreditTotal = childCredit + birthCredit + specialApplied;
    var available = Math.max(0, computedTax - earnedCredit);
    var decidedTax = Math.max(0, available - taxCreditTotal);
    var wasted = Math.max(0, taxCreditTotal - available);
    var localTax = Math.round(decidedTax * C.LOCAL_RATE);

    return {
      input: inp,
      gross: gross,
      earnedDeduction: earnedDed,
      laborIncome: laborIncome,
      dependents: dependents,
      personalDeduction: personalDed,
      pensionDeduction: pensionDed,
      card: card,
      cardDeduction: cardDed,
      incomeDeductionTotal: incomeDedTotal,
      taxBase: taxBase,
      marginalRate: marginalRate,
      computedTax: computedTax,
      earnedCreditCap: creditCap,
      earnedCreditCalc: earnedCreditCalc,
      earnedCredit: earnedCredit,
      medical: { base: Math.round(medBase), target: Math.round(medTarget), credit: medCredit, over: Math.round(medOver) },
      education: { target: eduTarget, credit: eduCredit, cap: eduCap, over: Math.round(eduOver) },
      pensionAcc: { target: penTarget, credit: penCredit, limit: penLimit, rate: penRate, over: Math.round(penOver) },
      insurance: { target: insTarget, credit: insCredit, over: Math.round(insOver) },
      specialTotal: specialTotal,
      standardUsed: standardUsed,
      specialApplied: specialApplied,
      childCredit: childCredit,
      birthCredit: birthCredit,
      taxCreditTotal: taxCreditTotal,
      decidedTax: decidedTax,
      localTax: localTax,
      totalTax: decidedTax + localTax,
      wasted: wasted,
      effectiveRate: gross ? (decidedTax + localTax) / gross : 0
    };
  }

  /* ── 항목별 절세 효과 ───────────────────────────────────
     소득공제(부양가족·카드) → 세액공제 순서로 차례로 적용해
     각 단계에서 줄어든 세금을 셉니다. 합계 = 총 절세 효과.
  ─────────────────────────────────────────────────────── */
  var ORDER = [
    { key: 'family', label: '부양가족 기본공제', type: 'income' },
    { key: 'card', label: '신용카드 등 소득공제', type: 'income' },
    { key: 'child', label: '자녀세액공제', type: 'tax' },
    { key: 'birth', label: '출산·입양 세액공제', type: 'tax' },
    { key: 'medical', label: '의료비 세액공제', type: 'tax' },
    { key: 'education', label: '교육비 세액공제', type: 'tax' },
    { key: 'pension', label: '연금계좌 세액공제', type: 'tax' },
    { key: 'insurance', label: '보장성보험료 세액공제', type: 'tax' }
  ];

  function amountOf(res, key) {
    switch (key) {
      case 'family': return Math.max(0, res.personalDeduction - C.PERSON);
      case 'card': return res.cardDeduction;
      case 'child': return res.childCredit;
      case 'birth': return res.birthCredit;
      case 'medical': return res.medical.credit;
      case 'education': return res.education.credit;
      case 'pension': return res.pensionAcc.credit;
      case 'insurance': return res.insurance.credit;
      default: return 0;
    }
  }

  function calc(input) {
    var full = evaluate(input, ALL);
    var baseline = evaluate(input, NONE);

    /* 항목별 효과: 그 항목만 빼고 계산해 늘어난 세금 = 그 항목의 절세액 */
    var items = ORDER.map(function (o) {
      var without = {}, k;
      for (k in ALL) without[k] = (k === o.key) ? false : true;
      var wo = evaluate(input, without);
      var saving = Math.max(0, wo.decidedTax - full.decidedTax);
      return {
        key: o.key,
        label: o.label,
        type: o.type,
        amount: amountOf(full, o.key),
        saving: saving,
        savingLocal: Math.round(saving * (1 + C.LOCAL_RATE)),
        rate: full.marginalRate
      };
    });

    /* 소득공제 묶음·세액공제 묶음을 각각 뺐을 때 */
    var noIncome = evaluate(input, {
      family: false, card: false, child: true, birth: true,
      medical: true, education: true, pension: true, insurance: true
    });
    var noTaxCredits = evaluate(input, {
      family: true, card: true, child: false, birth: false,
      medical: false, education: false, pension: false, insurance: false
    });
    var saving = Math.max(0, baseline.decidedTax - full.decidedTax);

    return {
      res: full,
      baseline: baseline,
      items: items,
      saving: saving,
      savingLocal: Math.round(saving * (1 + C.LOCAL_RATE)),
      savingIncome: Math.max(0, noIncome.decidedTax - full.decidedTax),
      savingTax: Math.max(0, noTaxCredits.decidedTax - full.decidedTax)
    };
  }

  /* ── 체크카드 전환 시뮬레이션 ────────────────────────── */
  function clone(o) {
    var r = {}, k;
    for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k];
    return r;
  }

  function switchToDebit(input, amount) {
    var inp = normalize(input);
    var moved = Math.min(num(amount), inp.credit);
    if (moved <= 0) return null;
    var before = evaluate(inp, ALL);
    var mod = clone(inp);
    mod.credit = inp.credit - moved;
    mod.debit = inp.debit + moved;
    var after = evaluate(mod, ALL);
    return {
      amount: moved,
      dedBefore: before.cardDeduction,
      dedAfter: after.cardDeduction,
      dedGain: Math.max(0, after.cardDeduction - before.cardDeduction),
      saving: Math.max(0, before.decidedTax - after.decidedTax),
      savingLocal: Math.max(0, before.totalTax - after.totalTax)
    };
  }

  /* 카드 공제를 최대로 받으려면 체크카드로 얼마를 옮겨야 하는지 */
  function switchingGuide(input) {
    var inp = normalize(input);
    var card = cardDeduction(inp.gross, inp, inp.children);

    function dedWith(x) {
      return cardDeduction(inp.gross, {
        credit: inp.credit - x,
        debit: inp.debit + x,
        market: inp.market,
        transit: inp.transit
      }, inp.children).deduction;
    }

    /* 옮길 수 있는 최대치에서의 공제액과, 한도(기본+추가) 중 작은 값이 실제 상한입니다 */
    var reachable = inp.credit > 0 ? dedWith(inp.credit) : card.deduction;
    var limitMax = card.baseLimit + Math.min(card.extraLimit, card.extraAvailable);
    var ceiling = Math.max(card.deduction, Math.min(reachable, limitMax));
    var room = ceiling - card.deduction;

    var needed = 0;
    if (room > 0 && inp.credit > 0) {
      var lo = 0, hi = inp.credit, mid;
      if (dedWith(hi) < ceiling) {
        needed = hi;
      } else {
        for (var i = 0; i < 40; i++) {
          mid = (lo + hi) / 2;
          if (dedWith(mid) >= ceiling) hi = mid; else lo = mid;
        }
        needed = Math.ceil(hi);
      }
    }

    /* 화면에는 만 원 단위로 반올림해 보여 줍니다 */
    if (needed > 0) needed = Math.min(inp.credit, Math.ceil(needed / 10000) * 10000);

    return {
      card: card,
      limitMax: limitMax,
      ceiling: ceiling,
      room: room,
      needed: needed,
      exhausted: room <= 0,
      underThreshold: card.totalUse <= card.threshold
    };
  }

  /* ── 내보내기 ────────────────────────────────────────── */
  var API = {
    C: C,
    BRACKETS: BRACKETS,
    earnedDeduction: earnedDeduction,
    progressiveTax: progressiveTax,
    bracketRate: bracketRate,
    earnedCreditCap: earnedCreditCap,
    earnedCreditRaw: earnedCreditRaw,
    cardLimits: cardLimits,
    cardDeduction: cardDeduction,
    childCreditOf: childCreditOf,
    birthCreditOf: birthCreditOf,
    evaluate: evaluate,
    calc: calc,
    switchToDebit: switchToDebit,
    switchingGuide: switchingGuide
  };

  root.YearEndTax = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;   // 노드 등 DOM 없는 환경

  /* ============================================================
     화면
     ============================================================ */
  var KEY = 'yuka-tax:v1';
  var $ = function (id) { return document.getElementById(id); };

  var F = {
    form: $('calc'),
    gross: $('gross'),
    children: $('children'),
    childEligible: $('childEligible'),
    birth: $('birth'),
    spouse: $('spouseNoIncome'),
    under6: $('under6'),
    credit: $('credit'),
    debit: $('debit'),
    market: $('market'),
    transit: $('transit'),
    medical: $('medical'),
    education: $('education'),
    pension: $('pension'),
    pensionIrp: $('pensionIrp'),
    insurance: $('insurance'),
    famSum: $('famSummary'),
    cardSum: $('cardSummary'),
    careSum: $('careSummary'),
    saveSum: $('saveSummary'),
    hint: $('emptyHint'),
    demo: $('demoBtn'),
    results: $('results'),
    decidedTax: $('decidedTax'),
    decidedSub: $('decidedSub'),
    saving: $('savingTotal'),
    savingSub: $('savingSub'),
    savingBar: $('savingBar'),
    savingLegend: $('savingLegend'),
    incomeTotal: $('incomeTotal'),
    incomeSub: $('incomeSub'),
    incomeList: $('incomeList'),
    taxCreditTotal: $('taxCreditTotal'),
    taxCreditSub: $('taxCreditSub'),
    taxCreditList: $('taxCreditList'),
    wastedLine: $('wastedLine'),
    itemBody: $('itemBody'),
    itemNote: $('itemNote'),
    meterFill: $('meterFill'),
    meterText: $('meterText'),
    meterNote: $('meterNote'),
    simBody: $('simBody'),
    simMsg: $('simMsg'),
    calcSteps: $('calcSteps'),
    reset: $('reset'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  function won(n) {
    var v = Math.round(num(n) || (n === 0 ? 0 : 0));
    return v.toLocaleString('ko-KR') + '원';
  }
  function manwon(n) {
    var v = Math.round((num(n) || n === 0 ? n : 0) / 10000);
    return v.toLocaleString('ko-KR') + '만 원';
  }
  function shortWon(n) {
    var v = Math.round(num(n));
    if (v >= 100000000) return (v / 100000000).toFixed(v % 100000000 === 0 ? 0 : 2).replace(/\.?0+$/, '') + '억 원';
    if (v >= 10000) return Math.round(v / 10000).toLocaleString('ko-KR') + '만 원';
    return v.toLocaleString('ko-KR') + '원';
  }
  function pct(v, digits) {
    var d = digits == null ? 1 : digits;
    return (v * 100).toFixed(d).replace(/\.0$/, '') + '%';
  }
  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function parseMoney(s) {
    var d = digitsOf(s);
    return d ? parseInt(d, 10) : 0;
  }
  function comma(n) { return n ? Number(n).toLocaleString('ko-KR') : ''; }

  /* ── 입력 읽기 / 저장 ─────────────────────────────────── */
  function readInputs() {
    return normalize({
      gross: parseMoney(F.gross.value),
      children: F.children.value,
      childEligible: F.childEligible.value,
      birth: F.birth.value,
      spouseNoIncome: F.spouse.checked,
      under6: F.under6.checked,
      credit: parseMoney(F.credit.value),
      debit: parseMoney(F.debit.value),
      market: parseMoney(F.market.value),
      transit: parseMoney(F.transit.value),
      medical: parseMoney(F.medical.value),
      education: parseMoney(F.education.value),
      pension: parseMoney(F.pension.value),
      pensionIrp: F.pensionIrp.checked,
      insurance: parseMoney(F.insurance.value)
    });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        gross: F.gross.value, children: F.children.value, childEligible: F.childEligible.value,
        birth: F.birth.value, spouse: F.spouse.checked, under6: F.under6.checked,
        credit: F.credit.value, debit: F.debit.value, market: F.market.value, transit: F.transit.value,
        medical: F.medical.value, education: F.education.value, pension: F.pension.value,
        pensionIrp: F.pensionIrp.checked, insurance: F.insurance.value
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 넘어갑니다 */ }
  }

  function restore() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return false;
    var v;
    try { v = JSON.parse(raw); } catch (e) { return false; }
    if (!v) return false;
    if (v.gross) F.gross.value = comma(parseMoney(v.gross));
    ['credit', 'debit', 'market', 'transit', 'medical', 'education', 'pension', 'insurance'].forEach(function (k) {
      if (v[k]) {
        var el = F[k];
        if (el) el.value = comma(parseMoney(v[k]));
      }
    });
    F.children.value = String(clampInt(v.children, 0, 10, 0));
    F.childEligible.value = String(clampInt(v.childEligible, 0, 10, 0));
    F.birth.value = String(clampInt(v.birth, 0, 3, 0));
    F.spouse.checked = !!v.spouse;
    F.under6.checked = !!v.under6;
    F.pensionIrp.checked = !!v.pensionIrp;
    return true;
  }

  /* ── 접힌 항목 요약 문구 ──────────────────────────────── */
  function syncSummaries(inp) {
    var fam = [];
    fam.push('자녀 ' + inp.children + '명');
    if (inp.childEligible) fam.push('공제대상 ' + inp.childEligible + '명');
    if (inp.birth) fam.push('출산 ' + ['', '첫째', '둘째', '셋째 이상'][inp.birth]);
    if (inp.spouseNoIncome) fam.push('배우자 공제');
    if (inp.under6) fam.push('6세 이하');
    F.famSum.textContent = fam.join(' · ');

    var cardTotal = inp.credit + inp.debit + inp.market + inp.transit;
    F.cardSum.textContent = cardTotal ? shortWon(cardTotal) : '입력 없음';

    var careTotal = inp.medical + inp.education;
    F.careSum.textContent = careTotal ? shortWon(careTotal) : '입력 없음';

    var saveTotal = inp.pension + inp.insurance;
    F.saveSum.textContent = saveTotal ? shortWon(saveTotal) : '입력 없음';

    /* 자녀 수에 맞춰 공제대상 선택지 갱신 */
    var cur = clampInt(F.childEligible.value, 0, 10, 0);
    var html = '';
    for (var i = 0; i <= inp.children; i++) {
      html += '<option value="' + i + '"' + (i === Math.min(cur, inp.children) ? ' selected' : '') + '>' + i + '명</option>';
    }
    if (F.childEligible.innerHTML !== html) F.childEligible.innerHTML = html;
    if (cur > inp.children) F.childEligible.value = String(inp.children);
  }

  /* ── 결과 그리기 ──────────────────────────────────────── */
  function render(inp) {
    var data = calc(inp);
    var r = data.res;

    F.results.hidden = false;
    F.hint.hidden = true;

    /* 1) 결정세액 */
    F.decidedTax.textContent = won(r.decidedTax);
    F.decidedSub.innerHTML = '지방소득세 포함 <b>' + won(r.totalTax) + '</b> · 실효세율 ' + pct(r.effectiveRate) +
      ' · 과세표준 ' + shortWon(r.taxBase) + ' (' + pct(r.marginalRate, 0) + ' 구간)';

    /* 2) 총 절세 효과 */
    F.saving.textContent = won(data.saving);
    var splitTxt = (data.savingIncome + data.savingTax) > 0
      ? '소득공제로 ' + won(data.savingIncome) + ', 세액공제로 ' + won(data.savingTax)
      : (data.saving > 0
        ? '낼 세금이 0원에 가까워 항목별 구분이 어렵습니다'
        : '카드·의료비·교육비를 넣으면 절세액이 계산됩니다');
    F.savingSub.textContent = '지방소득세까지 ' + won(data.savingLocal) + ' · ' + splitTxt;
    var si = data.savingIncome, st = data.savingTax, tot = Math.max(1, si + st);
    F.savingBar.innerHTML = '<span style="width:' + (si / tot * 100).toFixed(1) + '%;background:var(--sage)"></span>' +
      '<span style="width:' + (st / tot * 100).toFixed(1) + '%;background:var(--sage-mid)"></span>';
    F.savingLegend.innerHTML =
      '<li><i style="background:var(--sage)"></i>소득공제 <b>' + shortWon(si) + '</b></li>' +
      '<li><i style="background:var(--sage-mid)"></i>세액공제 <b>' + shortWon(st) + '</b></li>';

    /* 3) 소득공제 */
    F.incomeTotal.textContent = won(r.incomeDeductionTotal);
    F.incomeSub.textContent = '근로소득금액 ' + shortWon(r.laborIncome) + ' − 소득공제 = 과세표준 ' + shortWon(r.taxBase);
    var incomeRows = [
      ['근로소득공제', r.earnedDeduction, '총급여에서 자동으로 빠집니다'],
      ['부양가족 기본공제', r.personalDeduction, '본인 + ' + r.dependents + '명 × 150만 원'],
      ['국민연금(연금보험료)', r.pensionDeduction, '총급여의 4.5%로 단순 가정'],
      ['신용카드 등 소득공제', r.cardDeduction, r.card.isZero ? '문턱 미달 또는 사용액 없음' : '공제액 한도 적용 후']
    ];
    F.incomeList.innerHTML = incomeRows.map(function (row) {
      var v = row[1];
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + (v ? won(v) : '—') + '</b></li>';
    }).join('');

    /* 4) 세액공제 */
    F.taxCreditTotal.textContent = won(r.taxCreditTotal + r.earnedCredit);
    F.taxCreditSub.textContent = '산출세액 ' + shortWon(r.computedTax) + '에서 빼는 금액 (근로소득세액공제 포함)';
    var creditRows = [
      ['근로소득세액공제', r.earnedCredit, '한도 ' + shortWon(r.earnedCreditCap)],
      ['자녀세액공제', r.childCredit, r.childCredit ? '만 9세 이상 자녀 기준' : '해당 없음'],
      ['출산·입양 세액공제', r.birthCredit, r.birthCredit ? '2026년 출산·입양' : '해당 없음'],
      ['의료비', r.medical.credit, r.medical.credit ? '총급여 3% 초과분의 15%' : '3% 문턱 미달'],
      ['교육비', r.education.credit, r.education.credit ? '지출액의 15%' : '해당 없음'],
      ['연금계좌', r.pensionAcc.credit, r.pensionAcc.credit ? pct(r.pensionAcc.rate, 0) + ' 적용' : '해당 없음'],
      ['보장성보험료', r.insurance.credit, r.insurance.credit ? '100만 원 한도 12%' : '해당 없음'],
      [r.standardUsed ? '표준세액공제' : '특별세액공제 합계', r.specialApplied,
        r.standardUsed ? '특별세액공제가 13만 원보다 작아 표준 적용' : '의료비·교육비·연금·보험 합계']
    ];
    F.taxCreditList.innerHTML = creditRows.map(function (row) {
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + (row[1] ? won(row[1]) : '—') + '</b></li>';
    }).join('');

    if (r.wasted > 0) {
      F.wastedLine.hidden = false;
      F.wastedLine.innerHTML = '<b>세액공제 ' + won(r.wasted) + '은 받지 못했습니다.</b> ' +
        '낼 세금(' + won(Math.max(0, r.computedTax - r.earnedCredit)) + ')보다 세액공제가 커서 남은 금액은 사라집니다. ' +
        '공제를 늘려도 환급은 늘지 않으니, 남은 돈은 연금계좌 납입이나 이월 공제를 확인해 보세요.';
    } else {
      F.wastedLine.hidden = true;
    }

    /* 5) 항목별 절세 효과 */
    F.itemBody.innerHTML = data.items.map(function (it) {
      var amountTxt = it.amount ? won(it.amount) : '—';
      var savingTxt = it.saving ? won(it.saving) : '0원';
      var localTxt = it.saving ? won(it.savingLocal) : '0원';
      var tag = it.type === 'income' ? '<span class="chip">소득공제</span>' : '<span class="chip soon">세액공제</span>';
      return '<tr' + (it.amount ? '' : ' class="is-dim"') + '>' +
        '<td data-l="항목"><b>' + it.label + '</b> ' + tag + '</td>' +
        '<td data-l="공제액">' + amountTxt + '</td>' +
        '<td data-l="세금 절감">' + savingTxt + '</td>' +
        '<td data-l="지방세 포함">' + localTxt + '</td></tr>';
    }).join('');
    F.itemNote.textContent = '각 항목을 하나씩 빼서 계산했을 때 늘어나는 세금, 즉 그 항목이 아껴 주는 세금입니다. ' +
      '표준세액공제·한도가 서로 겹쳐서 항목별 금액을 모두 더하면 총 절세액보다 조금 클 수 있습니다.' +
      (r.wasted > 0 ? ' 지금은 낼 세금이 0원이라 공제를 더 받아도 돌려받을 세금이 없습니다.' : '');

    /* 6) 카드 한도 미터 */
    var guide = switchingGuide(inp);
    var card = guide.card;
    var denom = card.baseLimit + Math.min(card.extraLimit, card.extraAvailable) || 1;
    var fill = Math.min(100, card.deduction / denom * 100);
    F.meterFill.style.width = fill.toFixed(1) + '%';
    F.meterText.textContent = '공제액 ' + won(card.deduction) + ' / 한도 ' + won(denom);
    if (card.totalUse <= card.threshold) {
      F.meterNote.innerHTML = '카드·현금영수증 사용액이 <b>총급여의 25%(' + won(card.threshold) + ')</b>를 넘지 않아 소득공제가 0원입니다. ' +
        '문턱까지 <b>' + won(card.shortfall) + '</b> 남았습니다.';
    } else if (guide.exhausted) {
      F.meterNote.innerHTML = '지금 결제 조합에서 받을 수 있는 공제(<b>' + won(guide.ceiling) + '</b>)를 모두 받았습니다. ' +
        (guide.ceiling < denom
          ? '한도(' + won(denom) + ')까지 ' + won(denom - guide.ceiling) + ' 남았지만 결제수단을 바꿔서는 채울 수 없으니 <b>전통시장·대중교통</b>(40%)에서 쓰는 편이 좋습니다.'
          : '더 써도 소득공제는 늘지 않으니 <b>연금계좌·의료비·교육비</b>로 넘어가세요.');
    } else {
      F.meterNote.innerHTML = '신용카드 <b>' + won(guide.needed) + '</b>을 체크카드로 옮기면 소득공제가 <b>' + won(guide.room) +
        '</b> 늘어 <b>' + won(guide.ceiling) + '</b>까지 받을 수 있습니다.' +
        (guide.ceiling < denom
          ? ' 한도까지는 ' + won(denom - guide.ceiling) + ' 더 남아 있는데, 결제수단만 바꿔서는 채울 수 없어 <b>전통시장·대중교통</b>(40%)을 섞는 편이 좋습니다.'
          : '');
    }

    /* 7) 체크카드 전환 시뮬레이션 */
    renderSim(inp, guide);

    /* 8) 계산 과정 */
    renderSteps(r);

    /* 9) 다음 단계 카드 — 이번 계산의 절세액을 그대로 보여 줍니다 */
    if (window.YHNextStep) {
      YHNextStep.set('product', {
        sub: data.saving > 0
          ? '이번 계산에서 절세 ' + won(data.saving) + ' — 빠뜨린 항목이 없는지 체크리스트로 확인하세요.'
          : '카드·의료비·교육비를 넣으면 절세액이 계산됩니다. 빠뜨린 항목 점검에도 쓸 수 있습니다.'
      });
    }
    window.YH_SHARE_TEXT = '연말정산 결정세액 ' + won(r.decidedTax) + ' (지방세 포함 ' + won(r.totalTax) + ')' +
      (data.saving > 0 ? ' · 절세 ' + won(data.saving) : '');

    F._data = data;
    F._inp = inp;
  }

  function renderSim(inp, guide) {
    if (inp.credit <= 0) {
      F.simBody.innerHTML = '<tr><td colspan="4" class="row-empty">신용카드 사용액을 넣으면 전환 효과를 계산해 드립니다.</td></tr>';
      F.simMsg.innerHTML = '카드 사용액을 입력하면 <b>체크카드로 얼마를 옮길 때 세금이 얼마나 줄어드는지</b> 바로 계산합니다.';
      return;
    }

    var maxNeeded = Math.min(guide.needed, inp.credit);
    var amounts = [500000, 1000000, 2000000];
    if (maxNeeded > 0) amounts.push(maxNeeded);

    var byEffect = {};
    amounts.forEach(function (a) {
      var amt = Math.min(a, inp.credit);
      if (amt <= 0) return;
      var s = switchToDebit(inp, amt);
      if (!s) return;
      var key = s.dedGain + '|' + s.saving;
      var row = { s: s, isMax: amt === maxNeeded };
      /* 효과가 같으면 '최대' 행을 남기고 중복 행은 지웁니다 */
      if (!byEffect[key] || row.isMax) byEffect[key] = row;
    });

    var rows = Object.keys(byEffect).map(function (k) { return byEffect[k]; })
      .sort(function (a, b) { return a.s.amount - b.s.amount; });

    if (!rows.some(function (r) { return r.s.dedGain > 0; })) {
      F.simBody.innerHTML = '<tr><td colspan="4" class="row-empty">체크카드로 옮겨도 늘어나는 소득공제가 없습니다.</td></tr>';
      F.simMsg.innerHTML = guide.underThreshold
        ? '카드 사용액이 총급여의 25%(<b>' + won(guide.card.threshold) + '</b>)를 넘지 않아 소득공제가 0원입니다. 문턱을 넘긴 뒤부터 체크카드 30%가 유리합니다.'
        : '카드 공제 한도를 이미 채웠거나, 결제 조합상 더 받을 공제가 없습니다. 같은 돈이라면 <b>전통시장·대중교통(40%)</b>에서 쓰는 편이 낫고, 남은 절세는 연금계좌·의료비로 채우세요.';
      return;
    }

    F.simBody.innerHTML = rows.map(function (row) {
      var s = row.s;
      var label = row.isMax ? ' <span class="chip soon">최대</span>' : '';
      return '<tr>' +
        '<td data-l="체크카드로 전환">' + won(s.amount) + label + '</td>' +
        '<td data-l="늘어나는 소득공제">' + (s.dedGain ? '+' + won(s.dedGain) : '0원') + '</td>' +
        '<td data-l="줄어드는 소득세">' + (s.saving ? '<b>' + won(s.saving) + '</b>' : '0원') + '</td>' +
        '<td data-l="지방세 포함">' + (s.savingLocal ? won(s.savingLocal) : '0원') + '</td>' +
        '</tr>';
    }).join('');

    var msg;
    if (guide.underThreshold) {
      msg = '아직 카드 사용액이 총급여의 25%(<b>' + won(guide.card.threshold) + '</b>)에 못 미쳐서, 지금은 결제수단을 바꿔도 소득공제가 생기지 않습니다. ' +
        '문턱을 넘긴 뒤부터 <b>체크카드 30%</b>가 신용카드 15%보다 유리합니다.';
    } else if (guide.exhausted) {
      msg = '지금 결제 조합에서는 더 옮겨도 소득공제가 늘지 않습니다. ' +
        '신용카드 15%, 체크카드 30%, <b>전통시장·대중교통 40%</b>라서 같은 돈이라면 결제처를 바꾸는 것이 가장 큽니다.';
    } else {
      var best = switchToDebit(inp, guide.needed);
      msg = '신용카드 사용분을 체크카드로 옮기면 <b>옮긴 금액의 15%</b>만큼 소득공제가 늘어납니다(신용 15% → 체크 30%). ' +
        (best && best.saving ? '<b>' + won(best.amount) + '</b>을 옮기면 소득세 <b>' + won(best.saving) + '</b>(지방세 포함 ' + won(best.savingLocal) + ')이 줄어듭니다. ' : '') +
        '남은 한도는 연금계좌·의료비로 채우는 편이 효율이 좋습니다.';
    }
    F.simMsg.innerHTML = msg;
  }

  function renderSteps(r) {
    var rows = [
      ['총급여', won(r.gross), '비과세(식대 등)를 뺀 과세 급여'],
      ['− 근로소득공제', won(r.earnedDeduction), '총급여 구간별 공제율, 한도 2,000만 원'],
      ['= 근로소득금액', won(r.laborIncome), ''],
      ['− 인적공제', won(r.personalDeduction), '1인당 150만 원 × ' + (1 + r.dependents) + '명'],
      ['− 연금보험료', won(r.pensionDeduction), '국민연금 근로자 부담 추정'],
      ['− 신용카드 등', won(r.cardDeduction), '총급여 25% 초과분 × 15~40%, 한도 적용'],
      ['= 과세표준', won(r.taxBase), '기본세율 ' + pct(r.marginalRate, 0) + ' 구간'],
      ['× 기본세율', won(r.computedTax), '산출세액'],
      ['− 근로소득세액공제', won(r.earnedCredit), '산출세액의 55%·30%, 총급여별 한도'],
      ['− 세액공제', won(r.taxCreditTotal), '자녀·출산·의료비·교육비·연금·보험'],
      ['= 결정세액', won(r.decidedTax), '지방소득세 포함 ' + won(r.totalTax)]
    ];
    F.calcSteps.innerHTML = rows.map(function (row, i) {
      var strong = i === rows.length - 1;
      return '<li' + (strong ? ' class="is-total"' : '') + '><span>' + row[0] +
        (row[2] ? '<small>' + row[2] + '</small>' : '') + '</span><b>' + row[1] + '</b></li>';
    }).join('');
  }

  /* ── 결과 복사용 글 ───────────────────────────────────── */
  function summaryText() {
    var d = F._data, inp = F._inp;
    if (!d || !inp.gross) return '';
    var r = d.res;
    var lines = [];
    lines.push('2026년 귀속 연말정산 예상 (2027년 1~2월 정산)');
    lines.push('· 총급여 ' + won(inp.gross) + ' / 자녀 ' + inp.children + '명(공제대상 ' + inp.childEligible + '명)');
    lines.push('· 과세표준 ' + won(r.taxBase) + ' → 산출세액 ' + won(r.computedTax));
    lines.push('· 결정세액 ' + won(r.decidedTax) + ' (지방소득세 포함 ' + won(r.totalTax) + ')');
    lines.push('· 이 공제로 아낀 세금 ' + won(d.saving) + ' (지방세 포함 ' + won(d.savingLocal) + ')');
    lines.push('· 소득공제 합계 ' + won(r.incomeDeductionTotal) + ' / 세액공제 합계 ' + won(r.taxCreditTotal + r.earnedCredit));
    d.items.forEach(function (it) {
      if (it.amount) lines.push('  - ' + it.label + ' ' + won(it.amount) + ' → 세금 ' + won(it.saving));
    });
    var g = switchingGuide(inp);
    if (g.needed > 0) lines.push('· 체크카드로 ' + won(g.needed) + ' 전환 시 카드 소득공제 최대 ' + won(g.ceiling));
    lines.push('※ 국세청 2026년 귀속 기준을 단순화한 참고값입니다. 실제 세액은 회사 정산과 국세청 간소화 자료로 확인하세요.');
    return lines.join('\n');
  }

  /* ── 이벤트 ───────────────────────────────────────────── */
  function update(options) {
    var inp = readInputs();
    ['spouse', 'under6', 'pensionIrp'].forEach(function (k) {
      var el = F[k];
      if (!el) return;
      var card = el.closest ? el.closest('.toggle-card') : null;
      if (card) card.classList.toggle('is-on', !!el.checked);
    });
    syncSummaries(inp);
    if (!inp.gross) {
      F.results.hidden = true;
      F.hint.hidden = false;
      F._data = null;
      return;
    }
    render(inp);
    if (!options || !options.silent) save();
  }

  var moneyFields = ['gross', 'credit', 'debit', 'market', 'transit', 'medical', 'education', 'pension', 'insurance'];
  moneyFields.forEach(function (k) {
    var el = F[k];
    if (!el) return;
    el.addEventListener('input', function () {
      el.value = comma(parseMoney(el.value));
      update();
    });
    el.addEventListener('focus', function () { if (el.value === '0') el.value = ''; });
  });

  ['children', 'childEligible', 'birth'].forEach(function (k) {
    var el = F[k];
    if (!el) return;
    el.addEventListener('change', function () { update(); });
  });
  [F.spouse, F.under6, F.pensionIrp].forEach(function (el) {
    if (el) el.addEventListener('change', function () { update(); });
  });

  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    update();
    if (F.gross.value) F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (F.demo) {
    F.demo.addEventListener('click', function () {
      F.gross.value = comma(52000000);
      F.children.value = '1';
      F.childEligible.value = '0';
      F.birth.value = '0';
      F.spouse.checked = false;
      F.under6.checked = true;
      F.credit.value = comma(14000000);
      F.debit.value = comma(5000000);
      F.market.value = comma(1200000);
      F.transit.value = comma(800000);
      F.medical.value = comma(1800000);
      F.education.value = comma(2400000);
      F.pension.value = comma(3000000);
      F.pensionIrp.checked = false;
      F.insurance.value = comma(900000);
      update();
    });
  }

  F.reset.addEventListener('click', function () {
    moneyFields.forEach(function (k) { if (F[k]) F[k].value = ''; });
    F.children.value = '0';
    F.childEligible.value = '0';
    F.birth.value = '0';
    F.spouse.checked = false;
    F.under6.checked = false;
    F.pensionIrp.checked = false;
    try { localStorage.removeItem(KEY); } catch (e) { }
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
    try { document.execCommand('copy'); done(); } catch (e) { }
    document.body.removeChild(ta);
  }

  F.printBtn.addEventListener('click', function () { window.print(); });

  /* 첫 화면 */
  var restored = restore();
  if (restored && F.gross.value) update({ silent: true });
  else syncSummaries(readInputs());
})(typeof window !== 'undefined' ? window : this);
