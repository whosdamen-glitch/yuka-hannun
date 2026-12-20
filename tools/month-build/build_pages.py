#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""월령별 가이드 페이지 25개 + 허브(month/index.html) 생성기.

- 콘텐츠: content_a~d.py (월령별 문장, 직접 작성)
- 성장도표: growth.json (질병관리청 2017 소아청소년 성장도표 / 0~35개월 WHO 성장기준)
- 접종: 질병관리청 표준예방접종일정표(app.js 와 같은 일정)
- 검진: 국민건강보험공단 영유아 건강검진
- 수당: 2026년 부모급여·아동수당·첫만남이용권
"""
import html
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def find_repo():
    """이 스크립트가 저장소 안(tools/month-build)에 있어도, 작업 폴더에서 돌려도 찾아냅니다."""
    for cand in (os.path.join(HERE, "..", "..", "deploy", "yuka-hannun"),
                 os.path.join(HERE, "..", "..")):
        cand = os.path.abspath(cand)
        if os.path.exists(os.path.join(cand, "index.html")):
            return cand
    raise SystemExit("저장소 경로를 찾지 못했습니다.")


REPO = find_repo()
OUT = os.path.join(REPO, "month")
SITE = "https://yukahannun.com"

sys.path.insert(0, HERE)
import content_a  # noqa: E402
import content_b  # noqa: E402
import content_c  # noqa: E402
import content_d  # noqa: E402

MONTHS = {}
for mod in (content_a, content_b, content_c, content_d):
    MONTHS.update(mod.MONTHS)

with open(os.path.join(HERE, "growth.json"), encoding="utf-8") as f:
    GROWTH = json.load(f)

# ── 접종 일정 (0~24개월) ───────────────────────────────────────
VAX = {
    0: [("B형간염 1차", "출생 직후"),
        ("결핵(BCG)", "생후 4주 이내")],
    1: [("B형간염 2차", "생후 1개월")],
    2: [("DTaP 1차", "생후 2개월"), ("폴리오(IPV) 1차", ""), ("Hib 1차", ""),
        ("폐렴구균(PCV) 1차", ""), ("로타바이러스 1차", "먹는 백신")],
    4: [("DTaP 2차", "생후 4개월"), ("폴리오(IPV) 2차", ""), ("Hib 2차", ""),
        ("폐렴구균(PCV) 2차", ""), ("로타바이러스 2차", "먹는 백신")],
    6: [("DTaP 3차", "생후 6개월"), ("폴리오(IPV) 3차", ""), ("Hib 3차", ""),
        ("폐렴구균(PCV) 3차", ""), ("B형간염 3차", ""),
        ("로타바이러스 3차", "3회 접종 백신을 선택한 경우"),
        ("인플루엔자", "6개월부터, 첫해는 4주 간격 2회")],
    12: [("Hib 4차", "12~15개월"), ("폐렴구균(PCV) 4차", "12~15개월"),
         ("MMR 1차", "12~15개월"), ("수두", "12~15개월"),
         ("A형간염 1차", "12~23개월"), ("일본뇌염 1차", "12~23개월")],
    15: [("DTaP 4차", "15~18개월")],
    18: [("A형간염 2차", "18~23개월, 1차 접종 6~18개월 후"),
         ("일본뇌염 2차", "1차 1개월 후(불활성화) 또는 12개월 후(생백신)")],
    24: [("일본뇌염 3차", "24~35개월, 불활성화 백신"),
         ("일본뇌염 2차", "24~35개월, 생백신을 선택한 경우")],
}

# ── 영유아 건강검진 (국민건강보험공단) ────────────────────────
CHECKS = [
    ("영유아 건강검진 1차", "생후 14~35일", 0, 1),
    ("영유아 건강검진 2차", "생후 4~6개월", 4, 6),
    ("영유아 건강검진 3차", "생후 9~12개월", 9, 12),
    ("영유아 건강검진 4차", "생후 18~24개월", 18, 24),
    ("구강검진 1차", "생후 18~29개월", 18, 24),
]

PICKS_BAND = [(0, 6, "0~6개월", "picks-0"), (7, 12, "7~12개월", "picks-7"), (13, 24, "13~24개월", "picks-13")]

PRODUCTS = {
    51: ("육아 기록지", "수유·수면·예방접종·이유식을 한 권에 담은 PDF 10페이지", "record"),
    52: ("이유식 플래너", "이유식 시작부터 재료·알레르기 기록까지 담은 PDF", "babyfood"),
    53: ("입소 준비 키트", "어린이집 입소 준비물과 적응 체크리스트 PDF", "daycare"),
    56: ("놀이 활동지", "집에서 바로 쓰는 실내 놀이 활동지 PDF", "play"),
}

# 스마트스토어 '후즈 라이프' 상품 URL (2026-12-18 카페24에서 전환)
SMARTSTORE_PRODUCTS = {
    51: "https://smartstore.naver.com/whozlife/products/13957847639",
    52: "https://smartstore.naver.com/whozlife/products/13957851917",
    53: "https://smartstore.naver.com/whozlife/products/13957854478",
    54: "https://smartstore.naver.com/whozlife/products/13957857046",
    55: "https://smartstore.naver.com/whozlife/products/13957859523",
    56: "https://smartstore.naver.com/whozlife/products/13957861601",
    57: "https://smartstore.naver.com/whozlife/products/13957863990",
    58: "https://smartstore.naver.com/whozlife/products/13957865707",
}


def product_for(m):
    if m <= 6:
        return 51
    if m <= 10:
        return 52
    if m <= 18:
        return 56
    return 53


def picks_for(m):
    for lo, hi, label, anchor in PICKS_BAND:
        if lo <= m <= hi:
            return label, anchor
    return "0~6개월", "picks-0"


def money_items(m):
    """이번 달에 챙길 돈 항목 (2026년 기준)."""
    items = []
    if m <= 11:
        items.append(("부모급여", "월 100만 원", "0~11개월 구간입니다. 어린이집을 다니면 보육료를 뺀 차액이 현금으로 들어옵니다.", "parent"))
    elif m <= 23:
        items.append(("부모급여", "월 50만 원", "12~23개월 구간입니다. 24개월부터는 지급이 끝나 보육료·양육수당으로 바뀝니다.", "parent"))
    else:
        items.append(("부모급여 종료 → 보육료·양육수당", "지급 종료", "24개월부터 부모급여는 나오지 않습니다. 어린이집은 보육료 지원, 가정양육은 양육수당을 확인하세요.", "parent"))

    items.append(("아동수당", "월 10만 원", "2026년 기준 만 9세 미만 아동에게 매월 25일에 지급됩니다.", "child"))

    if m <= 11:
        items.append(("첫만남이용권", "200만 원 (첫째)", "출생 60일 안에 신청하고 출생일로부터 1년 안에 써야 합니다. 둘째 이상은 300만 원입니다.", "firstmeet"))
    else:
        items.append(("첫만남이용권 사용 기한", "출생 후 1년", "출생일로부터 1년이 지나면 남은 금액은 쓸 수 없습니다. 잔액을 확인하세요.", "firstmeet"))

    if m <= 11:
        items.append(("어린이집 0세반 대기", "아이사랑", "0세반(0~11개월)은 대기가 길 수 있어 미리 신청해 두는 편이 좋습니다.", "daycare"))
    elif m <= 23:
        items.append(("어린이집 1세반 보육료", "차액 계산", "보내면 부모급여 현금이 줄고 보육료로 바뀝니다. 차액을 계산해 보세요.", "daycare"))
    else:
        items.append(("2세반 보육료·양육수당", "확인", "어린이집 2세반 보육료 지원 또는 가정양육 시 양육수당을 확인하세요.", "daycare"))
    return items


def next_vax_month(m):
    for k in sorted(VAX):
        if k > m:
            return k
    return None


def checks_for(m):
    return [(name, when) for name, when, lo, hi in CHECKS if lo <= m <= hi]


def next_check(m):
    for name, when, lo, hi in CHECKS:
        if lo > m:
            return name, when
    return None


def e(text):
    return html.escape(str(text), quote=True)


def fmt_money_stat(m):
    if m <= 11:
        return "월 110만 원", "부모급여 100 + 아동수당 10"
    if m <= 23:
        return "월 60만 원", "부모급여 50 + 아동수당 10"
    return "월 10만 원", "아동수당 10 (부모급여 종료)"


def month_nav(cur):
    out = ['<a class="hub" href="index.html">월령 가이드</a>']
    for i in range(0, 25):
        if i == cur:
            out.append(f'<a href="{i}.html" aria-current="page">{i}개월</a>')
        else:
            out.append(f'<a href="{i}.html">{i}개월</a>')
    return "\n      ".join(out)


def stats_html(m):
    b = GROWTH["boys"]["height"][str(m)]
    g = GROWTH["girls"]["height"][str(m)]
    bw = GROWTH["boys"]["weight"][str(m)]
    gw = GROWTH["girls"]["weight"][str(m)]
    vax = VAX.get(m, [])
    if vax:
        vax_v, vax_s = f"{len(vax)}종", "이번 달 표준 접종"
    else:
        nm = next_vax_month(m)
        vax_v, vax_s = "없음", (f"다음은 {nm}개월" if nm else "0~24개월 일정 종료")
    mv, ms = fmt_money_stat(m)
    cards = [
        ("키 50백분위", f"{b['P50']} / {g['P50']}cm", "남아 / 여아"),
        ("몸무게 50백분위", f"{bw['P50']} / {gw['P50']}kg", "남아 / 여아"),
        ("이번 달 접종", vax_v, vax_s),
        ("이번 달 지원금", mv, ms),
    ]
    li = "".join(
        f'<li><span class="k">{e(k)}</span><span class="v">{e(v)}</span><span class="s">{e(s)}</span></li>'
        for k, v, s in cards
    )
    return f'<ul class="m-stats">\n      {li}\n    </ul>'


def table_html(m, kind):
    rows_m = sorted({max(0, m - 1), m, min(24, m + 1)})
    title = "키(신장)" if kind == "height" else "몸무게"
    unit = "cm" if kind == "height" else "kg"
    head = (
        f'<table class="m-table"><caption>{m}개월 기준 {title} 백분위수 ({unit}) — 질병관리청 2017 소아청소년 성장도표</caption>'
        "<thead><tr><th scope=\"col\">월령</th>"
        "<th scope=\"col\">남아 3</th><th scope=\"col\">남아 50</th><th scope=\"col\">남아 97</th>"
        "<th scope=\"col\">여아 3</th><th scope=\"col\">여아 50</th><th scope=\"col\">여아 97</th>"
        "</tr></thead><tbody>"
    )
    body = ""
    for r in rows_m:
        cls = ' class="is-now"' if r == m else ""
        b = GROWTH["boys"][kind][str(r)]
        g = GROWTH["girls"][kind][str(r)]
        body += (
            f"<tr{cls}><th scope=\"row\">{r}개월</th>"
            f"<td>{b['P3']}</td><td>{b['P50']}</td><td>{b['P97']}</td>"
            f"<td>{g['P3']}</td><td>{g['P50']}</td><td>{g['P97']}</td></tr>"
        )
    return '<div class="m-table-wrap">' + head + body + "</tbody></table></div>"


def todo_html(m):
    band_label, anchor = picks_for(m)
    data = MONTHSTM[m]

    money = money_items(m)
    money_li = ""
    for i, (name, amt, note, key) in enumerate(money):
        cid = f"m{m}-money-{key}"
        money_li += (
            f'<label class="todo-item"><input type="checkbox" data-check="{cid}">'
            f'<span class="t-body"><span class="t-name">{e(name)} <span class="t-amt">{e(amt)}</span></span>'
            f'<span class="t-meta">{e(note)}</span></span></label>'
        )

    vax = VAX.get(m, [])
    if vax:
        vax_li = ""
        for name, note in vax:
            cid = f"m{m}-vax-{abs(hash(name)) % 100000}"
            vax_li += (
                f'<label class="todo-item"><input type="checkbox" data-check="{cid}">'
                f'<span class="t-body"><span class="t-name">{e(name)}</span>'
                + (f'<span class="t-meta">{e(note)}</span>' if note else "")
                + "</span></label>"
            )
    else:
        nm = next_vax_month(m)
        vax_li = (
            '<label class="todo-item"><input type="checkbox" data-check="m' + str(m) + '-vax-none">'
            '<span class="t-body"><span class="t-name">이번 달은 정기 접종이 없습니다</span>'
            '<span class="t-meta">접종수첩에서 빠뜨린 접종이 없는지 확인하세요.'
            + (f" 다음 일정은 {nm}개월입니다." if nm else "")
            + "</span></span></label>"
        )

    chk = checks_for(m)
    if chk:
        for name, when in chk:
            cid = f"m{m}-chk-{abs(hash(name)) % 100000}"
            vax_li += (
                f'<label class="todo-item"><input type="checkbox" data-check="{cid}">'
                f'<span class="t-body"><span class="t-name">{e(name)}</span>'
                f'<span class="t-meta">검진 기간 {e(when)}</span></span></label>'
            )
    else:
        nc = next_check(m)
        vax_li += (
            '<label class="todo-item"><input type="checkbox" data-check="m' + str(m) + '-chk-next">'
            '<span class="t-body"><span class="t-name">이번 달 검진은 없습니다</span>'
            + (f'<span class="t-meta">다음 검진은 {e(nc[0])} ({e(nc[1])})입니다. 미리 예약해 두세요.</span>' if nc else "")
            + "</span></span></label>"
        )

    prep_li = ""
    for i, (name, why) in enumerate(data["prep"]):
        cid = f"m{m}-prep-{i}"
        prep_li += (
            f'<label class="todo-item"><input type="checkbox" data-check="{cid}">'
            f'<span class="t-body"><span class="t-name">{e(name)}</span>'
            f'<span class="t-meta">{e(why)} <a href="../index.html#{anchor}">준비물 목록</a></span></span></label>'
        )

    return f'''<div class="m-todo">
      <div class="todo-group">
        <h3><span class="ico"><svg viewBox="0 0 20 20" fill="none"><path d="M10 3v14M4 7h12M5 7l-1 6h12l-1-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>돈 · 지원금</h3>
        <p class="g-note">2026년 기준입니다. 2027년부터 아이맞이지원금·아동기본수당으로 개편될 예정이라 2027년 이후 출생아는 금액이 달라집니다.</p>
        {money_li}
      </div>
      <div class="todo-group">
        <h3><span class="ico"><svg viewBox="0 0 20 20" fill="none"><path d="M10 3l6 3v5c0 3.2-2.4 5.5-6 6.4C6.4 16.5 4 14.2 4 11V6l6-3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.4 10.2l1.8 1.8 3.4-3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>접종 · 검진</h3>
        <p class="g-note">질병관리청 표준예방접종일정표(2026)와 국민건강보험공단 영유아 건강검진 기준입니다.</p>
        {vax_li}
      </div>
      <div class="todo-group">
        <h3><span class="ico"><svg viewBox="0 0 20 20" fill="none"><path d="M4 8.5 10 4l6 4.5V16H4V8.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 16v-4h4v4" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></span>준비물 · 생활</h3>
        <p class="g-note">이 달에 실제로 쓰는 것만 골랐습니다. 링크는 육아한눈 준비물 목록({band_label})으로 이어집니다.</p>
        {prep_li}
      </div>
    </div>
    <div class="todo-foot">
      <div class="todo-progress">
        <div class="bar-t"><span></span></div>
        <p id="todoCount">0 / 0 완료</p>
      </div>
      <button type="button" class="todo-clear" id="todoClear">체크 모두 지우기</button>
    </div>'''


def next_html(m):
    band_label, anchor = picks_for(m)
    pid = product_for(m)
    pname, pdesc, pcamp = PRODUCTS[pid]
    cards = [
        ("계산기", "아기 생년월일로 접종·검진·수당 한 번에", "지금 우리 아이 일정 다시 계산하기", "../index.html", ""),
        ("보육료", "어린이집 보내면 현금이 얼마나 달라질까", "부모급여·보육료·양육수당 비교", "../nursery.html", ""),
        ("육아휴직", "휴직급여와 급여 사후지급 확인", "육아휴직급여 계산하기", "../leave.html", ""),
        (f"PDF · {pname}", pdesc, "자세히 보기", f"{SMARTSTORE_PRODUCTS[pid]}?utm_source=yukahannun&utm_medium=month&utm_campaign={pcamp}", "is-product"),
    ]
    out = ""
    for k, title, sub, href, cls in cards:
        out += (
            f'<a class="card-link {cls}" href="{href}"{" target=\"_blank\" rel=\"noopener\"" if href.startswith("http") else ""}>'
            f'<span class="k">{e(k)}</span><b>{e(title)}</b><small>{e(sub)}</small>'
            f'<span class="go">{"자세히 보기" if href.startswith("http") else "열기"} →</span></a>'
        )
    return f'<div class="m-next">\n      {out}\n    </div>'


def faq_html(m):
    data = MONTHSTM[m]
    out = ""
    for q, a in data["faq"]:
        out += (
            f'<details><summary>{e(q)}</summary><p class="a">{e(a)}</p></details>\n      '
        )
    return out


def jsonld(m):
    data = MONTHSTM[m]
    faq = [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
        for q, a in data["faq"]
    ]
    graph = [
        {
            "@type": "FAQPage",
            "mainEntity": faq,
            "inLanguage": "ko-KR",
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "육아한눈", "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "월령별 가이드", "item": SITE + "/month/"},
                {"@type": "ListItem", "position": 3, "name": f"생후 {m}개월", "item": f"{SITE}/month/{m}.html"},
            ],
        },
        {
            "@type": "WebPage",
            "name": f"생후 {m}개월 아기 키·몸무게·접종·수당",
            "url": f"{SITE}/month/{m}.html",
            "inLanguage": "ko-KR",
            "isPartOf": {"@type": "WebSite", "name": "육아한눈", "url": SITE + "/"},
            "dateModified": "2026-12-17",
            "about": ["영유아 성장도표", "국가예방접종", "영유아 건강검진", "부모급여", "아동수당"],
        },
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=2)


HEAD_TMPL = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="keywords" content="{kw}">
<meta name="author" content="후즈">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#F9F6EE">
<!-- Google Analytics 4 (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-C4Y4EF5WC3"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){{dataLayer.push(arguments);}}
gtag('js', new Date());
gtag('config', 'G-C4Y4EF5WC3');
</script>
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="육아한눈">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{ogdesc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://yukahannun.com/assets/og-cover.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{ogtitle}">
<meta name="twitter:description" content="{ogdesc}">
<meta name="twitter:image" content="https://yukahannun.com/assets/og-cover.png">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../assets/favicon.svg">
<link rel="stylesheet" href="../style.css">
<link rel="stylesheet" href="month.css">
<script type="application/ld+json">
{jsonld}
</script>
</head>
<body data-month="{m}">
<a class="skip" href="#calc">본문으로 바로가기</a>

<header class="site-head">
  <div class="wrap head-in">
    <a class="brand" href="../index.html" aria-label="육아한눈 홈">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none"><path d="M12 21c0-5 3.2-8.2 8-8.6-.2 4.8-3.4 8-8 8.6Z" fill="currentColor" opacity=".9"/><path d="M12 21c0-5-3.2-8.2-8-8.6.2 4.8 3.4 8 8 8.6Z" fill="currentColor" opacity=".55"/><path d="M12 21V9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
      </span>
      <span class="brand-txt">육아한눈<small>후즈</small></span>
    </a>
    <nav class="head-nav" aria-label="주요 메뉴">
      <a href="../index.html#calc">계산기</a>
      <a href="index.html">월령 가이드</a>
      <a href="../nursery.html">보육료·양육수당</a>
      <a href="../leave.html">육아휴직급여</a>
      <a href="../tax.html">연말정산</a>
      <a href="../guide.html">총정리</a>
      <a class="nav-cta" href="https://smartstore.naver.com/whozlife/products/13957847639?utm_source=yukahannun&utm_medium=nav&utm_campaign=record" target="_blank" rel="noopener">육아 기록지</a>
    </nav>
  </div>
</header>
"""

FOOT_TMPL = """
<footer class="site-foot">
  <div class="wrap foot-in">
    <div class="foot-brand">
      <p class="foot-logo">육아한눈</p>
      <p class="foot-desc">아기 월령·접종·검진·육아수당을 한 화면에.<br>운영 <a href="https://smartstore.naver.com/whozlife?utm_source=yukahannun&utm_medium=footer" target="_blank" rel="noopener">후즈</a></p>
    </div>
    <div class="foot-links">
      <a href="index.html">월령별 가이드 (0~24개월)</a>
      <a href="../nursery.html">어린이집 보육료 계산기</a>
      <a href="../leave.html">육아휴직급여 계산기</a>
      <a href="../tax.html">2026 연말정산 계산기</a>
      <a href="../guide.html">2026 육아수당·접종 총정리</a>
      <a href="../medical.html">실손보험·의료비 계산기</a>
      <a href="../holiday.html">2027 공휴일·연차 계산기</a>
      <a href="../wage.html">2027 최저임금·실수령액 계산기</a>
      <a href="../privacy.html">개인정보처리방침</a>
      <a href="mailto:whozstudio.kr@gmail.com">문의 whozstudio.kr@gmail.com</a>
    </div>
    <div class="foot-biz">
      <p>상호 후즈 · 사업자등록번호 874-28-01670</p>
      <p>통신판매업 신고: 간이과세자로 면제 · 이메일 whozstudio.kr@gmail.com</p>
      <p class="copy">© 2026 후즈. 성장도표·접종·수당 안내는 참고용이며, 진단과 판단은 의료진·기관 안내를 따르세요.</p>
    </div>
  </div>
</footer>

<script src="../share.js" defer></script>
<script src="month-data.js" defer></script>
<script src="month.js" defer></script>
</body>
</html>
"""

PAGE_TMPL = """{head}
<main id="main">
  <nav class="crumb wrap" aria-label="현재 위치">
    <a href="../index.html">홈</a><span class="sep">›</span>
    <a href="index.html">월령별 가이드</a><span class="sep">›</span>
    <b>생후 {m}개월</b>
  </nav>

  <section class="m-hero">
    <div class="wrap">
      <p class="eyebrow">생후 {m}개월 · 2026년 12월 기준</p>
      <h1>{h1} — 키·몸무게·접종·수당 한눈에</h1>
      <p class="lede">{mood}</p>
      {stats}
      <div class="m-actions">
        <a class="btn btn-primary btn-sm" href="#calc">우리 아이 백분위 보기</a>
        <a class="btn btn-ghost btn-sm" href="#todo">이번 달 체크리스트</a>
        <button type="button" class="btn btn-ghost btn-sm" data-share="native">카톡·공유</button>
        <button type="button" class="btn btn-ghost btn-sm" data-share="copy">링크 복사</button>
      </div>
    </div>
  </section>

  <nav class="m-nav" aria-label="월령 이동">
    <div class="wrap m-nav-in">
      {monthnav}
    </div>
  </nav>

  <section class="section" id="calc">
    <div class="wrap">
      <div class="section-head">
        <h2>이번 달 백분위, 바로 확인하세요</h2>
        <p>표만 보여 드리는 것이 아니라, <strong>우리 아이 키·몸무게를 넣으면 그 자리에서 백분위</strong>를 계산합니다. 성별과 월령이 같아야 비교가 되니, 이 페이지는 {m}개월 기준으로 계산합니다.</p>
      </div>
      <div class="m-calc">
        <form class="pct-card" id="pctForm" novalidate>
          <h2>우리 아이 입력</h2>
          <div class="seg" role="radiogroup" aria-label="성별">
            <label><input type="radio" name="pctSex" value="boys" checked><span>남아</span></label>
            <label><input type="radio" name="pctSex" value="girls"><span>여아</span></label>
          </div>
          <div class="pct-fields">
            <div class="field">
              <label for="pctHeight">키 (cm)</label>
              <input type="number" id="pctHeight" name="pctHeight" inputmode="decimal" step="0.1" min="30" max="120" placeholder="예: {ph}">
            </div>
            <div class="field">
              <label for="pctWeight">몸무게 (kg)</label>
              <input type="number" id="pctWeight" name="pctWeight" inputmode="decimal" step="0.1" min="1" max="30" placeholder="예: {pw}">
            </div>
          </div>
          <div class="pct-actions">
            <button type="submit" class="btn btn-primary btn-sm">백분위 보기</button>
            <button type="button" class="btn btn-ghost btn-sm" id="pctReset">입력 지우기</button>
          </div>
          <p class="pct-help">계산은 이 브라우저 안에서만 이루어지고, 입력값은 서버로 보내지 않습니다. 이 기기에만 남겨 두었다가 '입력 지우기'로 지울 수 있습니다.</p>
        </form>

        <div class="pct-result" id="pctResult" aria-live="polite">
          <h2>결과</h2>
          <p class="pct-note">성별과 키·몸무게를 넣고 <b>백분위 보기</b>를 누르면, {m}개월 아이 100명 중 몇 번째쯤인지 바로 나옵니다.</p>
          <p class="pct-note">{m}개월 50백분위는 남아 키 {ph}cm·몸무게 {pw}kg, 여아 키 {gh}cm·몸무게 {gw}kg입니다. 50백분위가 목표는 아니고, 3~97백분위 안이면 흔한 범위입니다.</p>
        </div>
      </div>
    </div>

    <div class="wrap" style="margin-top:22px">
      <div class="m-two">
        {table_h}
        {table_w}
      </div>
      <p class="m-src" style="margin-top:12px">※ 23개월까지는 누운 자세로 잰 키, 24개월부터는 서서 잰 키 기준입니다. 집에서 잰 값은 자세·옷차림에 따라 달라질 수 있어, 영유아 건강검진에서 잰 값과 함께 보는 것이 좋습니다.</p>
    </div>
  </section>

  <section class="section section-alt" id="dev">
    <div class="wrap">
      <div class="section-head">
        <h2>{m}개월, 이 달의 발달과 생활</h2>
        <p>{mood}</p>
      </div>
      <div class="m-dev">
        {dev}
      </div>
      <div class="m-life">
        <article>
          <h3>먹기</h3>
          <p>{feed}</p>
        </article>
        <article>
          <h3>자기</h3>
          <p>{sleep}</p>
        </article>
        <article>
          <h3>건강·안전</h3>
          <ul>{care}</ul>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="todo">
    <div class="wrap">
      <div class="section-head">
        <h2>이 달에 놓치면 손해 보는 3가지</h2>
        <p>돈, 접종·검진, 준비물을 한 화면에 모았습니다. 체크한 상태는 <strong>이 브라우저에 저장</strong>되어 다음에 와도 남아 있습니다.</p>
      </div>
      {todo}
    </div>
  </section>

  <section class="section section-alt" id="next">
    <div class="wrap">
      <div class="section-head">
        <h2>다음 단계</h2>
        <p>계산은 여기서 끝내지 마세요. 이 달에 맞는 도구와 준비물로 이어집니다.</p>
      </div>
      {next}
      <p class="m-src" style="margin-top:12px">PDF 상품은 운영하는 쇼핑몰의 자사 상품입니다. 링크를 눌러도 계산 결과에는 영향이 없습니다.</p>
    </div>
  </section>

  <section class="section" id="faq">
    <div class="wrap">
      <div class="section-head">
        <h2>{m}개월 부모가 가장 많이 묻는 질문</h2>
        <p>공공기관 안내를 기준으로 정리했지만, 아이마다 발달 속도가 다릅니다. 걱정되는 점은 영유아 건강검진에서 의료진과 상담하세요.</p>
      </div>
      <div class="m-faq">
      {faq}
      </div>

      <nav class="m-pager" aria-label="월령 이동">
        {pager}
      </nav>

      <p class="m-src">
        <b>출처</b> · 성장도표 수치는 질병관리청 「2017 소아청소년 성장도표」(0~35개월은 세계보건기구 성장기준 적용)의 월령별 백분위수를 사용했습니다.
        접종 일정은 질병관리청 표준예방접종일정표(2026), 검진은 국민건강보험공단 영유아 건강검진, 수당은 보건복지부 부모급여·아동수당·첫만남이용권(2026년 기준) 안내를 따랐습니다.
        이유식·발달 안내는 질병관리청 국가건강정보포털(이유기보충식, 정상소아의 성장)과 보건복지부 아이사랑 월령별 돌보기 안내를 참고했습니다.
        이 페이지는 참고용이며 진단을 대신하지 않습니다.
      </p>
    </div>
  </section>
</main>
{foot}"""


def pager_html(m):
    prev_a = f'<a class="prev" href="{m-1}.html"><span class="k">이전</span><b>생후 {m-1}개월</b></a>' if m > 0 else '<span class="is-off"><span class="k">이전</span><b>0개월이 시작입니다</b></span>'
    next_a = f'<a class="next" href="{m+1}.html"><span class="k">다음</span><b>생후 {m+1}개월</b></a>' if m < 24 else '<span class="is-off next"><span class="k">다음</span><b>24개월이 마지막입니다</b></span>'
    hub = '<a class="hub" href="index.html"><span class="k">전체</span><b>월령 가이드</b></a>'
    return prev_a + hub + next_a


def build_page(m):
    data = MONTHSTM[m]
    bh = GROWTH["boys"]["height"][str(m)]
    gh = GROWTH["girls"]["height"][str(m)]
    bw = GROWTH["boys"]["weight"][str(m)]
    gw = GROWTH["girls"]["weight"][str(m)]
    _, anchor = picks_for(m)

    title = f"{data['kw']} 키·몸무게·접종·수당 총정리 (2026) | 육아한눈"
    desc = (
        f"생후 {m}개월 아기의 평균 키({bh['P50']}cm)·몸무게({bw['P50']}kg)와 백분위 계산, "
        f"이번 달 예방접종과 영유아 검진, 부모급여·아동수당, 그리고 이 시기 부모가 가장 많이 묻는 질문을 한 페이지에 정리했습니다."
    )
    kw = (
        f"{m}개월 아기, 생후 {m}개월, {m}개월 키, {m}개월 몸무게, {m}개월 백분위, "
        f"{m}개월 예방접종, {m}개월 검진, {m}개월 부모급여, 아동수당, 육아수당"
    )
    head = HEAD_TMPL.format(
        title=e(title), desc=e(desc), kw=e(kw), url=f"{SITE}/month/{m}.html",
        ogtitle=e(f"{data['h1']} — 키·몸무게·접종·수당"),
        ogdesc=e(f"평균 키 {bh['P50']}cm·몸무게 {bw['P50']}kg, 이번 달 접종과 검진, 받을 수 있는 지원금까지 한 번에 확인하세요."),
        jsonld=jsonld(m), m=m,
    )

    dev = ""
    for label, text in data["dev"]:
        dev += f'<div class="dev-item"><span class="dev-k">{e(label)}</span><p>{e(text)}</p></div>'

    care = "".join(f"<li>{e(c)}</li>" for c in data["care"])

    page = PAGE_TMPL.format(
        head=head, m=m, h1=e(data["h1"]), mood=e(data["mood"]),
        stats=stats_html(m), monthnav=month_nav(m),
        ph=bh["P50"], pw=bw["P50"], gh=gh["P50"], gw=gw["P50"],
        table_h=table_html(m, "height"), table_w=table_html(m, "weight"),
        dev=dev, feed=e(data["feed"]), sleep=e(data["sleep"]), care=care,
        todo=todo_html(m), next=next_html(m), faq=faq_html(m),
        pager=pager_html(m), foot=FOOT_TMPL,
    )
    return page


HUB_TMPL = """{head}
<main id="main">
  <nav class="crumb wrap" aria-label="현재 위치">
    <a href="../index.html">홈</a><span class="sep">›</span><b>월령별 가이드</b>
  </nav>

  <section class="m-hero">
    <div class="wrap">
      <p class="eyebrow">생후 0~24개월 · 2026년 12월 기준</p>
      <h1>월령별 가이드 — 0개월부터 24개월까지</h1>
      <p class="lede">생후 개월수를 고르면 그 달의 <strong>평균 키·몸무게와 백분위 계산</strong>, <strong>예방접종·영유아 검진</strong>, <strong>부모급여·아동수당</strong>, 이 시기 부모가 가장 많이 묻는 질문까지 한 번에 볼 수 있습니다.</p>
      <ul class="m-stats">
        <li><span class="k">페이지</span><span class="v">25개</span><span class="s">0~24개월</span></li>
        <li><span class="k">성장도표</span><span class="v">2017</span><span class="s">질병관리청 기준</span></li>
        <li><span class="k">접종·검진</span><span class="v">2026</span><span class="s">표준일정 반영</span></li>
        <li><span class="k">체크리스트</span><span class="v">저장됨</span><span class="s">이 브라우저에</span></li>
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head">
        <h2>지금 우리 아이 개월수로 바로 가기</h2>
        <p>개월수를 누르면 그 달 페이지로 이동합니다. 태어난 날짜만 알고 있다면 <a href="../index.html#calc">개월수 계산기</a>로 먼저 확인하세요.</p>
      </div>
      <div class="m-next">
        {cards}
      </div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="wrap">
      <div class="section-head">
        <h2>이 가이드에서 볼 수 있는 것</h2>
      </div>
      <div class="m-life">
        <article>
          <h3>1. 성장도표와 즉석 백분위</h3>
          <p>질병관리청 2017 소아청소년 성장도표의 월령별 백분위수를 그대로 싣고, 우리 아이 키·몸무게를 넣으면 그 자리에서 백분위를 계산합니다. 표에 없는 값도 계산되며, 결과는 서버로 가지 않습니다.</p>
        </article>
        <article>
          <h3>2. 돈·접종·준비물 체크리스트</h3>
          <p>부모급여·아동수당·첫만남이용권처럼 이 달에 챙길 돈, 표준예방접종과 영유아 검진, 그 달에 실제로 쓰는 준비물을 한 화면에 모았습니다. 체크 상태는 이 브라우저에 저장됩니다.</p>
        </article>
        <article>
          <h3>3. 부모 고민형 Q&amp;A</h3>
          <p>수유텀·배앓이·뒤집기·낯가림·밤수·걷기·말트임·배변훈련처럼 그 달에 실제로 검색하는 질문을 공공기관 안내 기준으로 정리했습니다.</p>
        </article>
        <article>
          <h3>4. 다음 단계로 연결</h3>
          <p>보육료·육아휴직급여 계산기와 기록지·이유식 플래너 같은 PDF로 이어집니다. 계산만 하고 끝나지 않게 구성했습니다.</p>
        </article>
      </div>
    </div>
  </section>
</main>
{foot}"""


def build_hub():
    cards = ""
    for m in range(0, 25):
        d = MONTHSTM[m]
        bh = GROWTH["boys"]["height"][str(m)]
        bw = GROWTH["boys"]["weight"][str(m)]
        cards += (
            f'<a class="card-link" href="{m}.html"><span class="k">{m}개월</span>'
            f'<b>{e(d["h1"])}</b><small>남아 평균 키 {bh["P50"]}cm · 몸무게 {bw["P50"]}kg</small>'
            f'<span class="go">가이드 보기 →</span></a>\n        '
        )
    title = "월령별 가이드 — 생후 0~24개월 키·몸무게·접종·수당 총정리 | 육아한눈"
    desc = "생후 0개월부터 24개월까지, 월령별 평균 키·몸무게와 즉석 백분위 계산, 예방접종·영유아 검진, 부모급여·아동수당, 부모 고민형 Q&A를 한 페이지씩 정리했습니다."
    head = HEAD_TMPL.format(
        title=e(title), desc=e(desc),
        kw=e("월령별 가이드, 아기 개월수, 0~24개월 발달, 월령별 키 몸무게, 예방접종 일정, 부모급여"),
        url=f"{SITE}/month/",
        ogtitle=e("월령별 가이드 — 생후 0~24개월"),
        ogdesc=e("월령별 평균 키·몸무게와 백분위 계산, 접종·검진, 부모급여·아동수당까지 한 번에."),
        jsonld=json.dumps({
            "@context": "https://schema.org",
            "@graph": [
                {"@type": "CollectionPage", "name": "월령별 가이드 (0~24개월)", "url": f"{SITE}/month/", "inLanguage": "ko-KR"},
                {"@type": "BreadcrumbList", "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "육아한눈", "item": SITE + "/"},
                    {"@type": "ListItem", "position": 2, "name": "월령별 가이드", "item": f"{SITE}/month/"},
                ]},
            ],
        }, ensure_ascii=False, indent=2),
        m=0,
    ).replace('<body data-month="0">', '<body data-month="hub">')
    return HUB_TMPL.format(head=head, cards=cards, foot=FOOT_TMPL)


def write_data_js():
    payload = {}
    for sex in ("boys", "girls"):
        payload[sex] = {}
        for kind in ("height", "weight"):
            payload[sex][kind] = {}
            for m in range(0, 25):
                r = GROWTH[sex][kind][str(m)]
                payload[sex][kind][str(m)] = [r["L"], r["M"], r["S"], r["P3"], r["P50"], r["P97"]]
    js = (
        "/* 육아한눈 — 월령별 성장도표 L·M·S (질병관리청 2017 소아청소년 성장도표, 0~35개월 WHO 성장기준)\n"
        "   [L, M, S, 3백분위, 50백분위, 97백분위] · 24개월 키는 서서 잰 키 기준입니다. */\n"
        "window.YH_GROWTH = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
    )
    with open(os.path.join(OUT, "month-data.js"), "w", encoding="utf-8") as f:
        f.write(js)


def main():
    global MONTHSTM
    MONTHSTM = MONTHS
    missing = [m for m in range(0, 25) if m not in MONTHS]
    if missing:
        raise SystemExit(f"콘텐츠가 없는 월령: {missing}")
    os.makedirs(OUT, exist_ok=True)
    write_data_js()
    for m in range(0, 25):
        with open(os.path.join(OUT, f"{m}.html"), "w", encoding="utf-8") as f:
            f.write(build_page(m))
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(build_hub())
    print("generated", len(range(25)), "pages + hub + month-data.js")


if __name__ == "__main__":
    main()
