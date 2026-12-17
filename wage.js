/* ============================================================
   육아한눈 · wage.js — 2027년 최저임금·월급·실수령액 계산기

   근거 (기준일 2026-12-18)
   - 2027년 적용 최저임금: 시간급 10,700원, 월 환산액 2,236,300원
     (주 소정근로 40시간, 월 환산 기준시간 209시간)
     → 고용노동부고시 제2026-60호(2026. 8. 5.), 적용 2027. 1. 1.~12. 31.
       2026년 10,320원 대비 380원(3.7%) 인상
   - 주휴수당: 근로기준법 제55조·시행령 제18조 (주 15시간 이상, 개근)
     최저임금법 제6조 제4항·시행규칙 제2조 — 법정 주휴수당은 최저임금에 산입
     (대법원 2018. 6. 19. 선고 2014다44673 판결, 2024. 7. 25. 선고 2021다246545 판결)
   - 2027년 4대보험 근로자 부담(2026-12-18 기준)
     · 국민연금 5.0% — 국민연금법 부칙(법률 제20903호) 확정
     · 건강보험 3.595%(7.19%의 절반) — 건정심 2026. 9. 8. 동결 의결
     · 장기요양 건강보험료의 13.90%(소득 대비 0.9994%) — 2026. 10. 30. 의결
     · 고용보험(실업급여) 0.9% — 현행 유지
       (2.0%·근로자 1.0% 인상안은 고용노동부공고 제2026-450호 입법예고, 공포 전)
   - 근로소득세: 소득세법 시행령 [별표 2] 근로소득 간이세액표
     (개정 2026. 2. 27., 100% 원천징수 기준)의 월급여액 구간과 공제대상가족 수
     · 8세 이상 20세 이하 자녀 세액 차감: 1명 20,830 · 2명 45,830
       · 3명 이상 45,830 + 2명 초과 1명당 33,330

   ※ 계산은 브라우저 안에서만 이루어지며 입력값은 서버로 보내지 않습니다.
   ※ 원천징수·고지 방식(10원 미만 절사 등)은 회사·공단에 따라 몇십 원 다를 수 있는
      참고값입니다.
   ============================================================ */
(function (root) {
  'use strict';

  /* ── 기준값 ─────────────────────────────────────────────── */
  var C = {
    HOURLY: 10700,              // 2027년 최저임금 (고시 제2026-60호)
    HOURLY_2026: 10320,         // 2026년 최저임금
    DAY_HOURS: 8,               // 일급 환산 기준 (하루 8시간)
    MIN_HOLIDAY_HOURS: 15,      // 주휴수당 대상 최소 주 소정근로시간
    PENSION_MIN: 410000,        // 기준소득월액 하한 (2026.7.~2027.6.)
    PENSION_MAX: 6590000,       // 기준소득월액 상한 (2026.7.~2027.6.)
    RATES_2027: { pension: 0.0500, health: 0.03595, ltc: 0.1390, employ: 0.0090, local: 0.10 },
    RATES_2026: { pension: 0.0475, health: 0.03595, ltc: 0.1314, employ: 0.0090, local: 0.10 },
    EMPLOY_ALT: 0.0100,         // 고용보험 인상안 (공포 전)
    DEDUCT_MEAL: 200000,        // 비과세 식대 (월)
    CHILD_DEDUCT: [0, 20830, 45830],
    CHILD_EXTRA: 33330,
    LOCAL_RATE: 0.10
  };

  /* ── 근로소득 간이세액표 (소득세법 시행령 별표 2, 2026.2.27. 개정) ──
     월급여액 구간 770천~9,980천, 공제대상가족 수 1~11명.
     각 값은 원 단위를 10으로 나눈 뒤 36진수로 압축했습니다(0 = 세액 없음).
     구간 폭: 770~1,495천 5천 / 1,500~2,990천 10천 / 3,000~9,980천 20천 */
  var TAX_BLOB = '0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|0,0,0,0,0,0,0,0,0,0,0|2w,0,0,0,0,0,0,0,0,0,0|33,0,0,0,0,0,0,0,0,0,0|3a,0,0,0,0,0,0,0,0,0,0|3h,0,0,0,0,0,0,0,0,0,0|3o,0,0,0,0,0,0,0,0,0,0|3v,0,0,0,0,0,0,0,0,0,0|42,0,0,0,0,0,0,0,0,0,0|49,0,0,0,0,0,0,0,0,0,0|4g,0,0,0,0,0,0,0,0,0,0|4n,0,0,0,0,0,0,0,0,0,0|4u,0,0,0,0,0,0,0,0,0,0|51,0,0,0,0,0,0,0,0,0,0|58,0,0,0,0,0,0,0,0,0,0|5f,0,0,0,0,0,0,0,0,0,0|5m,0,0,0,0,0,0,0,0,0,0|5t,0,0,0,0,0,0,0,0,0,0|60,0,0,0,0,0,0,0,0,0,0|67,0,0,0,0,0,0,0,0,0,0|6e,0,0,0,0,0,0,0,0,0,0|6l,0,0,0,0,0,0,0,0,0,0|6s,0,0,0,0,0,0,0,0,0,0|6y,0,0,0,0,0,0,0,0,0,0|75,0,0,0,0,0,0,0,0,0,0|7c,0,0,0,0,0,0,0,0,0,0|7j,0,0,0,0,0,0,0,0,0,0|7q,0,0,0,0,0,0,0,0,0,0|7x,0,0,0,0,0,0,0,0,0,0|84,0,0,0,0,0,0,0,0,0,0|8b,0,0,0,0,0,0,0,0,0,0|8i,0,0,0,0,0,0,0,0,0,0|8p,0,0,0,0,0,0,0,0,0,0|8w,0,0,0,0,0,0,0,0,0,0|93,0,0,0,0,0,0,0,0,0,0|9a,0,0,0,0,0,0,0,0,0,0|9h,0,0,0,0,0,0,0,0,0,0|9o,0,0,0,0,0,0,0,0,0,0|9v,0,0,0,0,0,0,0,0,0,0|a2,0,0,0,0,0,0,0,0,0,0|aa,0,0,0,0,0,0,0,0,0,0|al,0,0,0,0,0,0,0,0,0,0|av,0,0,0,0,0,0,0,0,0,0|b5,0,0,0,0,0,0,0,0,0,0|bg,0,0,0,0,0,0,0,0,0,0|bq,0,0,0,0,0,0,0,0,0,0|c0,0,0,0,0,0,0,0,0,0,0|cb,0,0,0,0,0,0,0,0,0,0|cl,0,0,0,0,0,0,0,0,0,0|cv,0,0,0,0,0,0,0,0,0,0|d6,0,0,0,0,0,0,0,0,0,0|dg,0,0,0,0,0,0,0,0,0,0|dq,0,0,0,0,0,0,0,0,0,0|e1,0,0,0,0,0,0,0,0,0,0|eb,0,0,0,0,0,0,0,0,0,0|el,0,0,0,0,0,0,0,0,0,0|ew,0,0,0,0,0,0,0,0,0,0|f6,0,0,0,0,0,0,0,0,0,0|fg,2y,0,0,0,0,0,0,0,0,0|fr,39,0,0,0,0,0,0,0,0,0|g1,3j,0,0,0,0,0,0,0,0,0|gb,3t,0,0,0,0,0,0,0,0,0|gm,44,0,0,0,0,0,0,0,0,0|gw,4e,0,0,0,0,0,0,0,0,0|h6,4o,0,0,0,0,0,0,0,0,0|hh,4z,0,0,0,0,0,0,0,0,0|hr,59,0,0,0,0,0,0,0,0,0|i1,5j,0,0,0,0,0,0,0,0,0|ic,5u,0,0,0,0,0,0,0,0,0|im,64,0,0,0,0,0,0,0,0,0|iw,6e,0,0,0,0,0,0,0,0,0|j7,6p,0,0,0,0,0,0,0,0,0|jh,6z,0,0,0,0,0,0,0,0,0|jr,79,0,0,0,0,0,0,0,0,0|k1,7j,0,0,0,0,0,0,0,0,0|kc,7u,0,0,0,0,0,0,0,0,0|km,84,0,0,0,0,0,0,0,0,0|kw,8e,0,0,0,0,0,0,0,0,0|l7,8p,0,0,0,0,0,0,0,0,0|lh,8z,0,0,0,0,0,0,0,0,0|lr,99,0,0,0,0,0,0,0,0,0|m2,9k,0,0,0,0,0,0,0,0,0|mc,9u,0,0,0,0,0,0,0,0,0|mm,a4,0,0,0,0,0,0,0,0,0|mx,af,0,0,0,0,0,0,0,0,0|n7,ap,0,0,0,0,0,0,0,0,0|nh,az,0,0,0,0,0,0,0,0,0|ns,ba,0,0,0,0,0,0,0,0,0|o2,bk,0,0,0,0,0,0,0,0,0|oc,bu,0,0,0,0,0,0,0,0,0|os,ca,0,0,0,0,0,0,0,0,0|pc,cu,0,0,0,0,0,0,0,0,0|px,df,0,0,0,0,0,0,0,0,0|qi,e0,0,0,0,0,0,0,0,0,0|r2,ek,0,0,0,0,0,0,0,0,0|rn,f5,0,0,0,0,0,0,0,0,0|s8,fq,0,0,0,0,0,0,0,0,0|ss,ga,0,0,0,0,0,0,0,0,0|td,gv,0,0,0,0,0,0,0,0,0|ty,hg,0,0,0,0,0,0,0,0,0|ui,i0,0,0,0,0,0,0,0,0,0|v3,il,0,0,0,0,0,0,0,0,0|vo,j6,0,0,0,0,0,0,0,0,0|w8,jq,0,0,0,0,0,0,0,0,0|wt,kb,0,0,0,0,0,0,0,0,0|xe,kw,0,0,0,0,0,0,0,0,0|xy,lg,0,0,0,0,0,0,0,0,0|yj,m1,0,0,0,0,0,0,0,0,0|z4,mm,0,0,0,0,0,0,0,0,0|zo,n6,0,0,0,0,0,0,0,0,0|109,nr,0,0,0,0,0,0,0,0,0|10u,oc,0,0,0,0,0,0,0,0,0|11e,ow,2w,0,0,0,0,0,0,0,0|11z,ph,3g,0,0,0,0,0,0,0,0|12k,q2,40,0,0,0,0,0,0,0,0|134,qm,4k,0,0,0,0,0,0,0,0|13p,r7,53,0,0,0,0,0,0,0,0|14a,rs,5n,0,0,0,0,0,0,0,0|14u,sc,67,0,0,0,0,0,0,0,0|15f,sx,6r,0,0,0,0,0,0,0,0|15z,th,7b,0,0,0,0,0,0,0,0|16k,u2,7v,0,0,0,0,0,0,0,0|175,un,8e,0,0,0,0,0,0,0,0|17p,v7,8y,0,0,0,0,0,0,0,0|18a,vs,9i,0,0,0,0,0,0,0,0|18v,wd,a2,0,0,0,0,0,0,0,0|19f,wx,am,0,0,0,0,0,0,0,0|1a0,xi,b6,0,0,0,0,0,0,0,0|1al,y3,bq,0,0,0,0,0,0,0,0|1b5,yn,c9,2w,0,0,0,0,0,0,0|1bq,z8,ct,3g,0,0,0,0,0,0,0|1cb,zt,dd,40,0,0,0,0,0,0,0|1cv,10d,dx,4j,0,0,0,0,0,0,0|1dg,10y,eh,53,0,0,0,0,0,0,0|1e1,11j,f1,5n,0,0,0,0,0,0,0|1el,123,fk,67,0,0,0,0,0,0,0|1f6,12o,g4,6r,0,0,0,0,0,0,0|1fr,139,go,7b,0,0,0,0,0,0,0|1gg,13t,h8,7u,0,0,0,0,0,0,0|1hc,14e,hs,8e,0,0,0,0,0,0,0|1i8,14z,ic,8y,0,0,0,0,0,0,0|1j5,15j,iw,9i,0,0,0,0,0,0,0|1k1,164,jf,a2,0,0,0,0,0,0,0|1kx,16p,jz,am,0,0,0,0,0,0,0|1lt,179,kj,b6,0,0,0,0,0,0,0|1mp,17u,l3,bp,0,0,0,0,0,0,0|1nl,18f,ln,c9,2w,0,0,0,0,0,0|1oh,18z,m7,ct,3g,0,0,0,0,0,0|1pd,19k,mq,dd,3z,0,0,0,0,0,0|1qa,1a4,na,dx,4j,0,0,0,0,0,0|1r6,1ap,nu,eh,53,0,0,0,0,0,0|1s2,1ba,oe,f0,5n,0,0,0,0,0,0|1sy,1bu,oy,fk,67,0,0,0,0,0,0|1tu,1cf,pi,g4,6r,0,0,0,0,0,0|1uq,1d0,q2,go,7b,0,0,0,0,0,0|1vm,1dk,ql,h8,7u,0,0,0,0,0,0|1wi,1e5,r5,hs,8e,0,0,0,0,0,0|1xf,1eq,rp,ic,8y,0,0,0,0,0,0|1yb,1fa,s9,iv,9i,0,0,0,0,0,0|1z7,1fv,st,jf,a2,0,0,0,0,0,0|203,1gn,td,jz,am,0,0,0,0,0,0|20z,1hj,tw,kj,b5,0,0,0,0,0,0|21v,1if,ug,l3,bp,0,0,0,0,0,0|22r,1jb,v0,ln,c9,2w,0,0,0,0,0|23o,1k8,vk,m6,ct,3f,0,0,0,0,0|24k,1l4,w4,mq,dd,3z,0,0,0,0,0|25g,1m0,wo,na,dx,4j,0,0,0,0,0|26c,1mw,x8,nu,eh,53,0,0,0,0,0|278,1ns,xr,oe,f0,5n,0,0,0,0,0|284,1oo,yb,oy,fk,67,0,0,0,0,0|290,1pk,yv,pi,g4,6r,0,0,0,0,0|29w,1qg,zf,q1,go,7a,0,0,0,0,0|2at,1rd,zz,ql,h8,7u,0,0,0,0,0|2bp,1s9,10j,r5,hs,8e,0,0,0,0,0|2cl,1t5,112,rp,ib,8y,0,0,0,0,0|2dh,1u1,11m,s9,iv,9i,0,0,0,0,0|2ed,1ux,126,st,jf,a2,0,0,0,0,0|2f9,1vt,12q,tc,jz,al,0,0,0,0,0|2g5,1wp,13a,tw,kj,b5,0,0,0,0,0|2h1,1xl,13u,ug,l3,bp,0,0,0,0,0|2hy,1yi,14d,v0,lm,c9,2v,0,0,0,0|2iu,1ze,14x,vk,m6,ct,3f,0,0,0,0|2jq,20a,15h,w4,mq,dd,3z,0,0,0,0|2km,216,161,wo,na,dx,4j,0,0,0,0|2li,222,16l,x7,nu,eg,53,0,0,0,0|2me,22y,175,xr,oe,f0,5n,0,0,0,0|2na,23u,17p,yb,oy,fk,67,0,0,0,0|2o7,24r,188,yv,ph,g4,6q,0,0,0,0|2p3,25n,18s,zf,q1,go,7a,0,0,0,0|2pz,26j,19c,zz,ql,h8,7u,0,0,0,0|2qw,27g,19x,10j,r6,hs,8f,0,0,0,0|2ru,28e,1ai,114,rr,id,90,0,0,0,0|2ss,29c,1b3,11q,sc,iz,9l,0,0,0,0|2tr,2ab,1bo,12b,sx,jk,a6,0,0,0,0|2up,2b9,1c9,12w,ti,k5,ar,0,0,0,0|2vn,2c7,1cv,13h,u4,kq,bd,0,0,0,0|2wl,2d5,1dg,142,up,lb,by,0,0,0,0|2xk,2e4,1e1,14n,va,lw,cj,35,0,0,0|2yi,2f2,1em,159,vv,mi,d4,3r,0,0,0|2zv,2g0,1f7,15u,wg,n3,dp,4c,0,0,0|329,2gy,1ft,16f,x2,no,eb,4x,0,0,0|34m,2hw,1gk,170,xn,o9,ew,5i,0,0,0|370,2iv,1hh,17l,y8,ou,fh,63,0,0,0|39e,2jt,1ie,187,yt,pg,g2,6p,0,0,0|3br,2kr,1jb,18s,ze,q1,gn,7a,0,0,0|3e5,2lp,1k8,19d,100,qm,h9,7v,0,0,0|3gi,2mo,1l5,19y,10l,r7,hu,8g,0,0,0|3iw,2nm,1m2,1aj,116,rs,if,91,0,0,0|3la,2ok,1mz,1b5,11r,se,j0,9n,0,0,0|3nn,2pi,1nw,1bq,12c,sz,jl,a8,0,0,0|3q1,2qh,1ot,1cb,12y,tk,k7,at,0,0,0|3se,2rf,1pq,1cw,13j,u5,ks,be,0,0,0|3us,2sd,1qn,1dh,144,uq,ld,bz,0,0,0|3x5,2tb,1rk,1e3,14p,vc,ly,cl,37,0,0|3zj,2u9,1sh,1eo,15a,vx,mj,d6,3s,0,0|41x,2v8,1te,1f9,15v,wi,n4,dr,4d,0,0|44a,2w6,1ub,1fu,16h,x3,nq,ec,4z,0,0|46o,2x4,1v8,1gn,172,xo,ob,ex,5k,0,0|491,2y2,1w4,1hj,17n,ya,ow,fj,65,0,0|4bf,2z1,1x1,1ig,188,yv,ph,g4,6q,0,0|4ds,316,1xy,1jd,18t,zg,q2,gp,7b,0,0|4g6,33k,1yv,1ka,19f,101,qo,ha,7x,0,0|4ik,35y,1zs,1l7,1a0,10m,r9,hv,8i,0,0|4kx,38b,20p,1m4,1al,118,ru,ih,93,0,0|4nb,3ap,21m,1n1,1b6,11t,sf,j2,9o,0,0|4po,3d2,22j,1ny,1br,12e,t0,jn,a9,0,0|4s2,3fg,23g,1ov,1cd,12z,tm,k8,av,0,0|4uf,3ht,24d,1ps,1cy,13k,u7,kt,bg,0,0|4wt,3k7,25a,1qp,1dj,146,us,lf,c1,0,0|4z7,3ml,267,1rm,1e4,14r,vd,m0,cm,39,0|51k,3oy,274,1sj,1ep,15c,vy,ml,d7,3u,0|53y,3rc,281,1tg,1fb,15x,wk,n6,dt,4f,0|56b,3tp,28y,1ud,1fw,16i,x5,nr,ee,50,0|58p,3w3,29v,1va,1gp,173,xq,oc,ez,5l,0|5b2,3yg,2as,1w7,1hm,17p,yb,oy,fk,67,0|5dg,40u,2bp,1x4,1ij,18a,yw,pj,g5,6s,0|5fu,438,2cm,1y1,1jg,18v,zi,q4,gr,7d,0|5i7,45l,2dj,1yy,1kd,19g,103,qp,hc,7y,0|5kl,47z,2eg,1zv,1la,1a1,10o,ra,hx,8j,0|5my,4ac,2fd,20s,1m7,1an,119,rw,ii,95,0|5qj,4dx,2gq,225,1nk,1bi,125,sr,je,a0,0|5va,4io,2ik,23z,1pe,1cp,13b,ty,kk,b7,0|601,4nf,2ke,25t,1r8,1dv,14i,v4,lr,cd,30|64s,4s6,2m8,27n,1t2,1f2,15o,wb,mx,dk,46|69j,4wx,2o2,29h,1uw,1gb,16v,xh,o4,eq,5d|6ea,51o,2pw,2bb,1wq,1i5,181,yn,pa,fw,6j|6j2,56g,2rq,2d5,1yk,1jz,197,zu,qg,h3,7p|6nt,5b7,2tk,2ez,20e,1lt,1ae,110,rn,i9,8w|6sk,5fy,2ve,2gt,228,1nn,1bk,127,st,jg,a2|6xb,5kp,2x8,2in,242,1ph,1cq,13d,tz,km,b8|722,5pg,2z2,2kh,25w,1rb,1dx,14j,v6,ls,cf|76t,5u7,33g,2mb,27q,1t5,1f3,15q,wc,mz,dl|7d3,5yy,381,2o5,29k,1uz,1ge,16w,xj,o5,es|7jw,63q,3cm,2pz,2be,1wt,1i8,183,yp,pc,fy|7qo,68h,3h7,2rs,2d7,1ym,1k1,199,zv,qi,h4|7xh,6d8,3ls,2tm,2f1,20g,1lv,1af,112,ro,ib|849,6hz,3qd,2vg,2gv,22a,1np,1bm,128,sv,jh|8b2,6mq,3uq,2x7,2im,241,1pg,1cq,13d,tz,km|8hu,6rh,3z3,2yy,2kd,25s,1r7,1dv,14h,v4,lq|8on,6w9,43f,32z,2m4,27j,1sy,1ez,15l,w8,mu|8vf,710,47s,37b,2nu,299,1uo,1g3,16p,xc,ny|928,75r,4c4,3bo,2pl,2b0,1wf,1hu,17u,yg,p3|990,7bk,4gh,3g0,2rb,2cq,1y5,1jk,18y,zk,q7|9ft,7id,4kt,3kd,2t2,2eh,1zw,1lb,1a2,10p,rb|9ml,7p5,4p6,3op,2ut,2g8,21n,1n2,1b6,11t,sf|9te,7vy,4ti,3t2,2wj,2hy,23d,1os,1cb,12x,tk|a06,82q,4xv,3xe,2ya,2jp,254,1qj,1df,141,uo|a6z,89j,527,41q,31a,2lf,26u,1s9,1ej,156,vs|adr,8gb,56j,463,35m,2n6,28l,1u0,1fn,16a,ww|akk,8n4,5aw,4af,39z,2ow,2ab,1vq,1h5,17e,y1|arc,8tw,5f8,4es,3eb,2qn,2c2,1xh,1iw,18i,z5|ay5,90p,5jl,4j4,3io,2se,2dt,1z8,1kn,19m,109|b4x,97h,5nx,4nh,3n0,2u4,2fj,20y,1md,1ar,11d|bbq,9ea,5sa,4rt,3rd,2vv,2ha,22p,1o4,1bv,12h|bii,9l2,5wm,4w6,3vp,2xl,2j0,24f,1pu,1cz,13m|bpb,9rv,60z,50i,402,2zl,2kr,266,1rl,1e3,14q|bw3,9yn,65b,54v,44e,33y,2mi,27x,1tc,1f8,15u|c2w,a5g,69n,597,48q,38a,2o8,29n,1v2,1gh,16y|cnc,ai1,6i2,5hl,4h5,3go,2rl,2d0,1yf,1ju,194|cur,ape,6mt,5md,4lw,3lg,2ti,2ex,20c,1lr,1ac|d26,aws,6rk,5r4,4qn,3q7,2ve,2gt,228,1nn,1bk|d9l,b45,6wb,5vv,4ve,3uy,2xa,2ip,244,1pj,1cs|dh0,bbj,712,60m,505,3zp,2z8,2km,261,1rg,1e0|dof,biw,75u,65d,54x,44g,340,2mi,27x,1tc,1f8|dvu,bqa,7bo,6a4,59o,497,38r,2of,29u,1v9,1go|e39,bxn,7ih,6ev,5ef,4dy,3di,2qb,2bq,1x5,1ik|eao,c51,7p9,6jn,5j6,4iq,3i9,2s8,2dn,1z2,1kh|ei3,cce,7w2,6oe,5nx,4nh,3n0,2u4,2fj,20y,1md|epi,cjs,82u,6t5,5so,4s8,3rr,2w1,2hg,22v,1oa|ewx,cr5,89n,6xw,5xg,4wz,3wj,2xx,2jc,24r,1q6|f4c,cyj,8gf,72n,627,51q,41a,30t,2l9,26o,1s3|fbr,d5w,8n8,77e,66y,56h,461,35k,2n5,28k,1tz|fj6,dda,8u0,7dx,6bp,5b8,4as,3ab,2p1,2ag,1vv|fql,dkn,90t,7kq,6gg,5g0,4fj,3f3,2qy,2cd,1xs|fy0,ds1,97l,7ri,6l7,5kr,4ka,3ju,2su,2e9,1zo|g5f,dze,9ee,7yb,6py,5pi,4p1,3ol,2ur,2g6,21l|gcu,e6s,9l6,853,6uq,5u9,4tt,3tc,2wn,2i2,23h|gk9,ee5,9rz,8bw,6zh,5z0,4yk,3y3,2yk,2jz,25e|gro,elj,9yr,8io,748,63r,53b,42u,32e,2lv,27a|gz3,esw,a5k,8ph,79e,68j,582,47m,375,2ns,297|h6i,f0a,acc,8w9,7g6,6da,5ct,4cd,3bw,2po,2b3|hdx,f7n,aj5,932,7mz,6i1,5hk,4h4,3gn,2rl,2d0|hlc,ff1,apx,99u,7tr,6ms,5mb,4lv,3le,2th,2ew|hsr,fme,awq,9gn,80k,6rj,5r3,4qm,3q6,2ve,2gt|i06,fts,b3i,9nf,87c,6wa,5vu,4vd,3ux,2xa,2ip|i7l,g15,bab,9u8,8e5,711,60l,504,3zo,2z7,2kl|if0,g8j,bh3,a10,8kx,75t,65c,54w,44f,33z,2mi|imf,gfw,bnw,a7t,8rq,7bn,6a3,59n,496,38q,2oe|itu,gna,buo,ael,8yi,7if,6eu,5ee,4dx,3dh,2qb|j19,gun,c1h,ale,95b,7p8,6jm,5j5,4ip,3i8,2s7|j8o,h21,c89,as6,9c3,7w0,6od,5nw,4ng,3mz,2u4|jg3,h9e,cf2,ayz,9iw,82t,6t4,5sn,4s7,3rq,2w0|jni,hgs,clu,b5r,9po,89l,6xv,5xe,4wy,3wh,2xx|jux,ho5,csn,bck,9wh,8ge,72m,626,51p,419,30s|k2c,hvj,czf,bjc,a39,8n6,77d,66x,56g,460,35j|ka4,i3a,d6l,bqi,aaf,8uc,7e9,6bx,5bh,4b0,3ak|khx,ib1,ddr,bxo,ahl,91i,7lf,6gy,5gh,4g1,3fk|kpp,iis,dkx,c4u,aor,98o,7sl,6lz,5li,4l2,3kl|kxi,iqj,ds3,cc0,avx,9fu,7zr,6qz,5qj,4q2,3pm|lc8,j58,e67,cq4,ba1,9ty,8dv,6xs,5vj,4v3,3um|lk1,jcz,edd,cxa,bh7,a14,8l1,74y,60k,503,3zn|lrt,jkq,ekj,d4g,bod,a8a,8s7,7c4,65k,554,44n|lzm,jsh,erp,dbm,bvj,afg,8zd,7ja,6al,5a5,49o|m7e,k08,eyv,dis,c2p,amm,96j,7qg,6fm,5f5,4ep|mf7,k7z,f61,dpy,c9v,ats,9dp,7xm,6km,5k6,4jp|mmz,kfq,fd7,dx4,ch1,b0y,9kv,84s,6pn,5p6,4oq|mus,knh,fkd,e4a,co7,b84,9s1,8by,6vv,5u7,4tq|n2k,kv8,frj,ebg,cvd,bfa,9z7,8j4,731,5z8,4yr|nad,l2z,fyp,eim,d2j,bmg,a6d,8qa,7a7,648,53s|ni5,laq,g5v,eps,d9p,btm,adj,8xg,7hd,699,58s|npy,lih,gd1,ewy,dgv,c0s,akp,94m,7oj,6e9,5dt|nxq,lq8,gk7,f44,do1,c7y,arv,9bs,7vp,6ja,5it|o5j,lxz,grd,fba,dv7,cf4,az1,9iy,82v,6ob,5nu|odb,m5q,gyj,fig,e2d,cma,b67,9q4,8a1,6ty,5sv|ol4,mdh,h5p,fpm,e9j,ctg,bdd,9xa,8h7,714,5xv|osw,ml8,hcv,fws,egp,d0m,bkj,a4g,8od,78a,62w|p0p,msz,hk1,g3y,env,d7s,brp,abm,8vj,7fg,67w|p8h,n0q,hr7,gb4,ev1,dey,byv,ais,92p,7mm,6cx|pga,n8h,hyd,gia,f27,dm4,c61,apy,99v,7ts,6hy|po2,ng8,i5j,gpg,f9d,dta,cd7,ax4,9h1,80y,6my|pvv,nnz,icp,gwm,fgj,e0g,ckd,b4a,9o7,884,6s1|q3n,nvq,ijv,h3s,fnp,e7m,crj,bbg,9vd,8fa,6z7|qbg,o3h,ir1,hay,fuv,ees,cyp,bim,a2j,8mg,76d|qj8,ob8,iy7,hi4,g21,ely,d5v,bps,a9p,8tm,7dj|qr1,oiz,j5d,hpa,g97,et4,dd1,bwy,agv,90s,7kp|qyt,oqq,jcj,hwg,ggd,f0a,dk7,c44,ao1,97y,7rv|r6m,oyh,jjp,i3m,gnj,f7g,drd,cba,av7,9f4,7z1|ree,p68,jqv,ias,gup,fem,dyj,cig,b2d,9ma,867|rm7,pdz,jy1,ihy,h1v,fls,e5p,cpm,b9j,9tg,8dd|rtz,plq,k57,ip4,h91,fsy,ecv,cws,bgp,a0m,8kj|s1s,pth,kcd,iwa,hg7,g04,ek1,d3y,bnv,a7s,8rp|s9k,q18,kjj,j3g,hnd,g7a,er7,db4,bv1,aey,8yv|shd,q8z,kqp,jam,huj,geg,eyd,dia,c27,am4,961|sp5,qgq,kxv,jhs,i1p,glm,f5j,dpg,c9d,ata,9d7|swy,qoh,l51,joy,i8v,gss,fcp,dwm,cgj,b0g,9kd|t4q,qw8,lc7,jw4,ig1,gzy,fjv,e3s,cnp,b7m,9rj|tcj,r3z,ljd,k3a,in7,h74,fr1,eay,cuv,bes,9yp|tkb,rbq,lqj,kag,iud,hea,fy7,ei4,d21,bly,a5v|ts4,rjh,lxp,khm,j1j,hlg,g5d,epa,d97,bt4,ad1|tzw,rr8,m4v,kos,j8p,hsm,gcj,ewg,dgd,c0a,ak7|u7p,ryz,mc1,kvy,jfv,hzs,gjp,f3m,dnj,c7g,ard|ufh,s6q,mj7,l34,jn1,i6y,gqv,fas,dup,cem,ayj|una,seh,mqd,laa,ju7,ie4,gy1,fhy,e1v,cls,b5p|uv2,sm8,mxj,lhg,k1d,ila,h57,fp4,e91,csy,bcv|v2v,stz,n4p,lom,k8j,isg,hcd,fwa,eg7,d04,bk1|van,t1q,nbv,lvs,kfp,izm,hjj,g3g,end,d7a,br7|vig,t9h,nj1,m2y,kmv,j6s,hqp,gam,euj,deg,byd|vq8,th8,nq7,ma4,ku1,jdy,hxv,ghs,f1p,dlm,c5j|vy1,toz,nxd,mha,l17,jl4,i51,goy,f8v,dss,ccp|w5t,twq,o4j,mog,l8d,jsa,ic7,gw4,fg1,dzy,cjv|wdm,u4h,obp,mvm,lfj,jzg,ijd,h3a,fn7,e74,cr1|wle,uc8,oiv,n2s,lmp,k6m,iqj,hag,fud,eea,cy7|wt7,ujz,oq1,n9y,ltv,kds,ixp,hhm,g1j,elg,d5d|x0z,urq,ox7,nh4,m11,kky,j4v,hos,g8p,esm,dcj|x8s,uzh,p4d,noa,m87,ks4,jc1,hvy,gfv,ezs,djp|xgk,v78,pbj,nvg,mfd,kza,jj7,i34,gn1,f6y,dqv|xod,vez,pip,o2m,mmj,l6g,jqd,iaa,gu7,fe4,dy1|xw5,vmq,ppv,o9s,mtp,ldm,jxj,ihg,h1d,fla,e57|y3y,vuh,px1,ogy,n0v,lks,k4p,iom,h8j,fsg,ecd|ybq,w28,q47,oo4,n81,lry,kbv,ivs,hfp,fzm,ejj|yjj,w9z,qbd,ova,nf7,lz4,kj1,j2y,hmv,g6s,eqp|yrb,whq,qij,p2g,nmd,m6a,kq7,ja4,hu1,gdy,exv|10am,y10,spm,r9j,ptg,odd,mxa,lh7,k14,il1,h4y|10pg,yfs,t3w,rnt,q7q,orn,nbk,lvh,kfe,izb,hj8|10xp,ynm,tb8,rv5,qf2,oyz,niw,m2t,kmq,j6n,hqk|11aa,yvg,tik,s2h,qme,p6b,nq8,ma5,ku2,jdz,hxw|11mw,z3a,tpw,s9t,qtq,pdn,nxk,mhh,l1e,jlb,i58|11zi,zb4,tx8,sh5,r12,pkz,o4w,mot,l8q,jsn,ick|12c3,ziy,u4k,soh,r8e,psb,oc8,mw5,lg2,jzz,ijw|12op,zqs,ubw,svt,rfq,pzn,ojk,n3h,lne,k7b,ir8|131a,zym,uj8,t35,rn2,q6z,oqw,nat,luq,ken,iyk|13dw,106g,uqk,tah,rue,qeb,oy8,ni5,m22,klz,j5w|13qi,10ea,uxw,tht,s1q,qln,p5k,nph,m9e,ktb,jd8|1433,10m4,v58,tp5,s92,qsz,pcw,nwt,mgq,l0n,jkk|14fp,10ty,vck,twh,sge,r0b,pk8,o45,mo2,l7z,jrw|14sa,114t,vjw,u3t,snq,r7n,prk,obh,mve,lfb,jz8|154w,11hc,vr8,ub5,sv2,rez,pyw,oit,n2q,lmn,k6k|15hi,11tw,vyk,uih,t2e,rmb,q68,oq5,na2,ltz,kdw|15u3,126f,w5w,upt,t9q,rtn,qdk,oxh,nhe,m1b,kl8|166p,12iy,wd8,ux5,th2,s0z,qkw,p4t,noq,m8n,ksk|16ja,12vh,wkk,v4h,toe,s8b,qs8,pc5,nw2,mfz,kzw|16vw,1380,wrw,vbt,tvq,sfn,qzk,pjh,o3e,mnb,l78|178i,13kk,wz8,vj5,u32,smz,r6w,pqt,oaq,mun,lek|17l3,13x3,x6k,vqh,uae,sub,re8,py5,oi2,n1z,llw|17xp,149m,xdw,vxt,uhq,t1n,rlk,q5h,ope,n9b,lt8|18aa,14m5,xl8,w55,up2,t8z,rsw,qct,owq,ngn,m0k|18mw,14yo,xsk,wch,uwe,tgb,s08,qk5,p42,nnz,m7w|18zi,15b8,xzw,wjt,v3q,tnn,s7k,qrh,pbe,nvb,mf8|19c3,15nr,y78,wr5,vb2,tuz,sew,qyt,piq,o2n,mmk|19op,160a,yek,wyh,vie,u2b,sm8,r65,pq2,o9z,mtw|1a1a,16ct,ylw,x5t,vpq,u9n,stk,rdh,pxe,ohb,n18|1adw,16pc,yt8,xd5,vx2,ugz,t0w,rkt,q4q,oon,n8k|1aqi,171w,z0k,xkh,w4e,uob,t88,rs5,qc2,ovz,nfw|1b33,17ef,z7w,xrt,wbq,uvn,tfk,rzh,qje,p3b,nn8|1bfp,17qy,zf8,xz5,wj2,v2z,tmw,s6t,qqq,pan,nuk|1bsa,183h,zmk,y6h,wqe,vab,tu8,se5,qy2,phz,o1w|1c4w,18g0,ztw,ydt,wxq,vhn,u1k,slh,r5e,ppb,o98|1chi,18sk,1018,yl5,x52,voz,u8w,sst,rcq,pwn,ogk|1cu3,1953,108k,ysh,xce,vwb,ug8,t05,rk2,q3z,onw|1d6p,19hm,10fw,yzt,xjq,w3n,unk,t7h,rre,qbb,ov8|1dja,19u5,10n8,z75,xr2,waz,uuw,tet,ryq,qin,p2k|1dvw,1a6o,10uk,zeh,xye,wib,v28,tm5,s62,qpz,p9w|1e8i,1aj8,1150,zlt,y5q,wpn,v9k,tth,sde,qxb,ph8|1el3,1avr,11gq,zt5,yd2,wwz,vgw,u0t,skq,r4n,pok|1exp,1b8a,11sg,100h,yke,x4b,vo8,u85,ss2,rbz,pvw|1faa,1bkt,1247,107t,yrq,xbn,vvk,ufh,sze,rjb,q38|1fmw,1bxc,12fx,10f5,yz2,xiz,w2w,umt,t6q,rqn,qak|1fzi,1c9w,12ro,10mh,z6e,xqb,wa8,uu5,te2,rxz,qhw|1gc3,1cmf,133e,10tt,zdq,xxn,whk,v1h,tle,s5b,qp8|1gop,1cyy,13f4,113s,zl2,y4z,wow,v8t,tsq,scn,qwk|1h1a,1dbh,13qv,11fj,zse,ycb,ww8,vg5,u02,sjz,r3w|1hdw,1do0,142l,11r9,zzq,yjn,x3k,vnh,u7e,srb,rb8|1hqi,1e0k,14ec,1230,1072,yqz,xaw,vut,ueq,syn,rik|1i33,1ed3,14q2,12eq,10ee,yyb,xi8,w25,um2,t5z,rpw|1ifp,1epm,151s,12qg,10lq,z5n,xpk,w9h,ute,tdb,rx8|1isa,1f25,15dj,1327,10t2,zcz,xww,wgt,v0q,tkn,s4k|1j4w,1feo,15p9,13dx,112l,zkb,y48,wo5,v82,trz,sbw|1jhi,1fr8,1610,13po,11ec,zrn,ybk,wvh,vfe,tzb,sj8|1ju3,1g3r,16cq,141e,11q2,zyz,yiw,x2t,vmq,u6n,sqk|1k6p,1gga,16og,14d4,121s,106b,yq8,xa5,vu2,udz,sxw|1kja,1gst,1707,14ov,12dj,10dn,yxk,xhh,w1e,ulb,t58|1kvw,1h5c,17bx,150l,12p9,10kz,z4w,xot,w8q,usn,tck|1l8i,1hhw,17no,15cc,1310,10sb,zc8,xw5,wg2,uzz,tjw|1ll3,1huf,17ze,15o2,13cq,111e,zjk,y3h,wne,v7b,tr8|1lxp,1i6y,18b4,15zs,13og,11d4,zqw,yat,wuq,ven,tyk|1maa,1ijh,18mv,16bj,1407,11ov,zy8,yi5,x22,vlz,u5w|1mmw,1iw0,18yl,16n9,14bx,120l,105k,yph,x9e,vtb,ud8|1mzi,1j8k,19ac,16z0,14no,12cc,10cw,ywt,xgq,w0n,ukk|1nc3,1jl3,19m2,17aq,14ze,12o2,10k8,z45,xo2,w7z,urw|1nop,1jxm,19xs,17mg,15b4,12zs,10rk,zbh,xve,wfb,uz8|1o1a,1ka5,1a9j,17y7,15mv,13bj,1107,zit,y2q,wmn,v6k|1odw,1kmo,1al9,189x,15yl,13n9,11bx,zq5,ya2,wtz,vdw|1oqi,1kz8,1ax0,18lo,16ac,13z0,11no,zxh,yhe,x1b,vl8|1p33,1lbr,1b8q,18xe,16m2,14aq,11ze,104t,yoq,x8n,vsk|1pfp,1loa,1bkg,1994,16xs,14mg,12b4,10c5,yw2,xfz,vzw|1psa,1m0t,1bw7,19kv,179j,14y7,12mv,10jh,z3e,xnb,w78|1q4w,1mdc,1c7x,19wl,17l9,159x,12yl,10qt,zaq,xun,wek|1qhi,1mpw,1cjo,1a8c,17x0,15lo,13ac,10z0,zi2,y1z,wlw|1qu3,1n2f,1cve,1ak2,188q,15xe,13m2,11aq,zpe,y9b,wt8|1r6p,1ney,1d74,1avs,18kg,1694,13xs,11mg,zwq,ygn,x0k|1rja,1nrh,1div,1b7j,18w7,16kv,149j,11y7,1042,ynz,x7w|1rvw,1o40,1dul,1bj9,197x,16wl,14l9,129x,10be,yvb,xf8|1s8i,1ogk,1e6c,1bv0,19jo,178c,14x0,12lo,10iq,z2n,xmk|1sl3,1ot3,1ei2,1c6q,19ve,17k2,158q,12xe,10q2,z9z,xtw|1sxp,1p5m,1ets,1cig,1a74,17vs,15kg,1394,10xs,zhb,y18|1taa,1pi5,1f5j,1cu7,1aiv,187j,15w7,13kv,119j,zon,y8k|1tmw,1puo,1fh9,1d5x,1aul,18j9,167x,13wl,11l9,zvz,yfw|1tzi,1q78,1ft0,1dho,1b6c,18v0,16jo,148c,11x0,103b,yn8|1uc3,1qjr,1g4q,1dte,1bi2,196q,16ve,14k2,128q,10an,yuk|1uop,1qwa,1ggg,1e54,1bts,19ig,1774,14vs,12kg,10hz,z1w|1v1a,1r8t,1gs7,1egv,1c5j,19u7,17iv,157j,12w7,10pb,z98|1vdw,1rlc,1h3x,1esl,1ch9,1a5x,17ul,15j9,137x,10wn,zgk|1vqi,1rxw,1hfo,1f4c,1ct0,1aho,186c,15v0,13jo,118c,znw|1w33,1saf,1hre,1fg2,1d4q,1ate,18i2,166q,13ve,11k2,zv8|1wfp,1smy,1i34,1frs,1dgg,1b54,18ts,16ig,1474,11vs,102k|1wsa,1szh,1iev,1g3j,1ds7,1bgv,195j,16u7,14iv,127j,109w|1x4w,1tc0,1iql,1gf9,1e3x,1bsl,19h9,175x,14ul,12j9,10h8|1xhi,1tok,1j2c,1gr0,1efo,1c4c,19t0,17ho,156c,12v0,10ok|1xu3,1u13,1je2,1h2q,1ere,1cg2,1a4q,17te,15i2,136q,10vw|1y6p,1udm,1jps,1heg,1f34,1crs,1agg,1854,15ts,13ig,1174|1yja,1uq5,1k1j,1hq7,1fev,1d3j,1as7,18gv,165j,13u7,11iv|1yvw,1v2o,1kd9,1i1x,1fql,1df9,1b3x,18sl,16h9,145x,11ul|1z8i,1vf8,1kp0,1ido,1g2c,1dr0,1bfo,194c,16t0,14ho,126c|1zl3,1vrr,1l0q,1ipe,1ge2,1e2q,1bre,19g2,174q,14te,12i2|1zxp,1w4a,1lcg,1j14,1gps,1eeg,1c34,19rs,17gg,1554,12ts|20aa,1wgt,1lo7,1jcv,1h1j,1eq7,1cev,1a3j,17s7,15gv,135j|20mw,1wtc,1lzx,1jol,1hd9,1f1x,1cql,1af9,183x,15sl,13h9|20zi,1x5w,1mbo,1k0c,1hp0,1fdo,1d2c,1ar0,18fo,164c,13t0|21c3,1xif,1mne,1kc2,1i0q,1fpe,1de2,1b2q,18re,16g2,144q|21op,1xuy,1mz4,1kns,1icg,1g14,1dps,1beg,1934,16rs,14gg|221a,1y7h,1nav,1kzj,1io7,1gcv,1e1j,1bq7,19ev,173j,14s7|22dw,1yk0,1nml,1lb9,1izx,1gol,1ed9,1c1x,19ql,17f9,153x|22qi,1ywk,1nyc,1ln0,1jbo,1h0c,1ep0,1cdo,1a2c,17r0,15fo|2333,1z93,1oa2,1lyq,1jne,1hc2,1f0q,1cpe,1ae2,182q,15re|23fp,1zlm,1ols,1mag,1jz4,1hns,1fcg,1d14,1aps,18eg,1634|23sa,1zy5,1oxj,1mm7,1kav,1hzj,1fo7,1dcv,1b1j,18q7,16ev|244w,20ao,1p99,1mxx,1kml,1ib9,1fzx,1dol,1bd9,191x,16ql|24hi,20n8,1pl0,1n9o,1kyc,1in0,1gbo,1e0c,1bp0,19do,172c|24u3,20zr,1pwq,1nle,1la2,1iyq,1gne,1ec2,1c0q,19pe,17e2|256p,21ca,1q8g,1nx4,1lls,1jag,1gz4,1ens,1ccg,1a14,17ps|25ja,21ot,1qk7,1o8v,1lxj,1jm7,1hav,1ezj,1co7,1acv,181j|25vw,221c,1qvx,1okl,1m99,1jxx,1hml,1fb9,1czx,1aol,18d9|268i,22dw,1r7o,1owc,1ml0,1k9o,1hyc,1fn0,1dbo,1b0c,18p0|26l3,22qf,1rje,1p82,1mwq,1kle,1ia2,1fyq,1dne,1bc2,190q|26xp,232y,1rv4,1pjs,1n8g,1kx4,1ils,1gag,1dz4,1bns,19cg|27aa,23fh,1s6v,1pvj,1nk7,1l8v,1ixj,1gm7,1eav,1bzj,19o7|27mw,23s0,1sil,1q79,1nvx,1lkl,1j99,1gxx,1eml,1cb9,19zx|27zu,244w,1suo,1qjc,1o80,1lwo,1jlc,1ha0,1eyo,1cnc,1ac0|28cu,24ht,1t6s,1qvg,1ok4,1m8s,1jxg,1hm4,1fas,1czg,1ao4|28pu,24ur,1tix,1r7l,1ow9,1mkx,1k9l,1hy9,1fmx,1dbl,1b09|292u,257o,1tv2,1rjq,1p8e,1mx2,1klq,1iae,1fz2,1dnq,1bce|29fu,25km,1u77,1rvv,1pkj,1n97,1kxv,1imj,1gb7,1dzv,1boj|29su,25xk,1ujc,1s80,1pwo,1nlc,1la0,1iyo,1gnc,1ec0,1c0o|2a5u,26ah,1uvg,1sk4,1q8s,1nxg,1lm4,1jas,1gzg,1eo4,1ccs|2aiu,26nf,1v7l,1sw9,1qkx,1o9l,1ly9,1jmx,1hbl,1f09,1cox|2avu,270c,1vjq,1t8e,1qx2,1olq,1mae,1jz2,1hnq,1fce,1d12|2b8u,27da,1vvv,1tkj,1r97,1oxv,1mmj,1kb7,1hzv,1foj,1dd7|2blu,27q8,1w80,1two,1rlc,1pa0,1myo,1knc,1ic0,1g0o,1dpc|2byu,2835,1wk4,1u8s,1rxg,1pm4,1nas,1kzg,1io4,1gcs,1e1g|2cbu,28g3,1ww9,1ukx,1s9l,1py9,1nmx,1lbl,1j09,1gox,1edl|2cou,28t0,1x8e,1ux2,1slq,1qae,1nz2,1lnq,1jce,1h12,1epq|2d1u,295y,1xkj,1v97,1sxv,1qmj,1ob7,1lzv,1joj,1hd7,1f1v|2deu,29iw,1xwo,1vlc,1ta0,1qyo,1onc,1mc0,1k0o,1hpc,1fe0|2dru,29vt,1y8s,1vxg,1tm4,1ras,1ozg,1mo4,1kcs,1i1g,1fq4|2e4u,2a8r,1ykx,1w9l,1ty9,1rmx,1pbl,1n09,1kox,1idl,1g29|2ehu,2alo,1yx2,1wlq,1uae,1rz2,1pnq,1nce,1l12,1ipq,1gee|2euu,2aym,1z97,1wxv,1umj,1sb7,1pzv,1noj,1ld7,1j1v,1gqj|2f7u,2bbk,1zlc,1xa0,1uyo,1snc,1qc0,1o0o,1lpc,1je0,1h2o|2fku,2boh,1zxg,1xm4,1vas,1szg,1qo4,1ocs,1m1g,1jq4,1hes|2fxu,2c1f,209l,1xy9,1vmx,1tbl,1r09,1oox,1mdl,1k29,1hqx|2gau,2cec,20lq,1yae,1vz2,1tnq,1rce,1p12,1mpq,1kee,1i32|2gnu,2cra,20xv,1ymj,1wb7,1tzv,1roj,1pd7,1n1v,1kqj,1if7|2h0u,2d48,21a0,1yyo,1wnc,1uc0,1s0o,1ppc,1ne0,1l2o,1irc|2hdu,2dh5,21m4,1zas,1wzg,1uo4,1scs,1q1g,1nq4,1les,1j3g|2hqu,2du3,21y9,1zmx,1xbl,1v09,1sox,1qdl,1o29,1lqx,1jfl|2i3u,2e70,22ae,1zz2,1xnq,1vce,1t12,1qpq,1oee,1m32,1jrq|2igu,2ejy,22mj,20b7,1xzv,1voj,1td7,1r1v,1oqj,1mf7,1k3v|2itu,2eww,22yo,20nc,1yc0,1w0o,1tpc,1re0,1p2o,1mrc,1kg0|2j6u,2f9t,23as,20zg,1yo4,1wcs,1u1g,1rq4,1pes,1n3g,1ks4|2jju,2fmr,23mx,21bl,1z09,1wox,1udl,1s29,1pqx,1nfl,1l49|2jwu,2fzo,23z2,21nq,1zce,1x12,1upq,1see,1q32,1nrq,1lge|2k9u,2gcm,24b7,21zv,1zoj,1xd7,1v1v,1sqj,1qf7,1o3v,1lsj|2kmu,2gpk,24nc,22c0,200o,1xpc,1ve0,1t2o,1qrc,1og0,1m4o|2kzu,2h2h,24zg,22o4,20cs,1y1g,1vq4,1tes,1r3g,1os4,1mgs|2lcu,2hff,25bl,2309,20ox,1ydl,1w29,1tqx,1rfl,1p49,1msx|2lpu,2hsc,25nq,23ce,2112,1ypq,1wee,1u32,1rrq,1pge,1n52|2m2u,2i5a,25zv,23oj,21d7,1z1v,1wqj,1uf7,1s3v,1psj,1nh7|2mfu,2ii8,26c0,240o,21pc,1ze0,1x2o,1urc,1sg0,1q4o,1ntc|2msu,2iv5,26o4,24cs,221g,1zq4,1xes,1v3g,1ss4,1qgs,1o5g|2n5u,2j83,2709,24ox,22dl,2029,1xqx,1vfl,1t49,1qsx,1ohl|2niu,2jl0,27ce,2512,22pq,20ee,1y32,1vrq,1tge,1r52,1otq|2o1c,2jxy,27oj,25d7,231v,20qj,1yf7,1w3v,1tsj,1rh7,1p5v|2okb,2kaw,280o,25pc,23e0,212o,1yrc,1wg0,1u4o,1rtc,1pi0|2p39,2knt,28cs,261g,23q4,21es,1z3g,1ws4,1ugs,1s5g,1pu4|2pm8,2l0r,28ox,26dl,2429,21qx,1zfl,1x49,1usx,1shl,1q69|2q56,2ldo,2912,26pq,24ee,2232,1zrq,1xge,1v52,1stq,1qie|2qo5,2lqm,29d7,271v,24qj,22f7,203v,1xsj,1vh7,1t5v,1quj|2r73,2m3k,29pc,27e0,252o,22rc,20g0,1y4o,1vtc,1ti0,1r6o|2rq2,2mgh,2a1g,27q4,25es,233g,20s4,1ygs,1w5g,1tu4,1ris|2s90,2mtf,2adl,2829,25qx,23fl,2149,1ysx,1whl,1u69,1rux|2srz,2n6c,2apq,28ee,2632,23rq,21ge,1z52,1wtq,1uie,1s72|2tax,2nja,2b1v,28qj,26f7,243v,21sj,1zh7,1x5v,1uuj,1sj7|2ttw,2o1w,2be0,292o,26rc,24g0,224o,1ztc,1xi0,1v6o,1svc|2ucu,2okr,2bq4,29es,273g,24s4,22gs,205g,1xu4,1vis,1t7g|2uvt,2p3m,2c29,29qx,27fl,2549,22sx,20hl,1y69,1vux,1tjl|2ver,2pmh,2cee,2a32,27rq,25ge,2352,20tq,1yie,1w72,1tvq|2vxq,2q5c,2cqj,2af7,283v,25sj,23h7,215v,1yuj,1wj7,1u7v|2wgo,2qo7,2d2o,2arc,28g0,264o,23tc,21i0,1z6o,1wvc,1uk0|2wzn,2r72,2des,2b3g,28s4,26gs,245g,21u4,1zis,1x7g,1uw4|2xil,2rpx,2dqx,2bfl,2949,26sx,24hl,2269,1zux,1xjl,1v89|2y1k,2s8s,2e32,2brq,29ge,2752,24tq,22ie,2072,1xvq,1vke|2yki,2srn,2ef7,2c3v,29sj,27h7,255v,22uj,20j7,1y7v,1vwj|2z3h,2tai,2erc,2cg0,2a4o,27tc,25i0,236o,20vc,1yk0,1w8o|2zmf,2ttd,2f3g,2cs4,2ags,285g,25u4,23is,217g,1yw4,1wks|305e,2uc8,2ffl,2d49,2asx,28hl,2669,23ux,21jl,1z89,1wwx|30oc,2uv3,2frq,2dge,2b52,28tq,26ie,2472,21vq,1zke,1x92|317b,2vdy,2g3v,2dsj,2bh7,295v,26uj,24j7,227v,1zwj,1xl7|31q9,2vwt,2gg0,2e4o,2btc,29i0,276o,24vc,22k0,208o,1xxc|3298,2wfo,2gs4,2egs,2c5g,29u4,27is,257g,22w4,20ks,1y9g|32s6,2wyj,2h49,2esx,2chl,2a69,27ux,25jl,2389,20wx,1yll|33b5,2xhe,2hge,2f52,2ctq,2aie,2872,25vq,23ke,2192,1yxq|33u3,2y09,2hsj,2fh7,2d5v,2auj,28j7,267v,23wj,21l7,1z9v|34d2,2yj4,2i4o,2ftc,2di0,2b6o,28vc,26k0,248o,21xc,1zm0|34w0,2z1z,2igs,2g5g,2du4,2bis,297g,26w4,24ks,229g,1zy4|35ez,2zku,2isx,2ghl,2e69,2bux,29jl,2789,24wx,22ll,20a9|35xx,303p,2j52,2gtq,2eie,2c72,29vq,27ke,2592,22xq,20me|36gw,30mk,2jh7,2h5v,2euj,2cj7,2a7v,27wj,25l7,239v,20yj|36zu,315f,2jtc,2hi0,2f6o,2cvc,2ak0,288o,25xc,23m0,21ao|37it,31oa,2k5g,2hu4,2fis,2d7g,2aw4,28ks,269g,23y4,21ms|381r,3275,2khl,2i69,2fux,2djl,2b89,28wx,26ll,24a9,21yx';
  var TAX_10M = [1507400, 1431570, 1200840, 1170840, 1140840, 1110840, 1080840, 1050840, 1020840, 990840, 960840];
  var _rows = null;
  function taxRows() {
    if (_rows) return _rows;
    _rows = TAX_BLOB.split('|').map(function (row) {
      return row.split(',').map(function (x) { return parseInt(x, 36) * 10; });
    });
    return _rows;
  }
  function tableIndex(taxable) {
    if (taxable < 1500000) return Math.floor((taxable - 770000) / 5000);
    if (taxable < 3000000) return 146 + Math.floor((taxable - 1500000) / 10000);
    return 296 + Math.floor((taxable - 3000000) / 20000);
  }
  function withholdingTax(taxable, family) {
    var w = num(taxable), f = clampInt(family, 1, 11, 1);
    if (w < 1060000) return 0;
    if (w < 10000000) {
      var row = taxRows()[tableIndex(w)];
      return row ? (row[f - 1] || 0) : 0;
    }
    if (w === 10000000) return TAX_10M[f - 1];
    /* 1,000만 원 초과 구간은 별표 2의 산식을 그대로 씁니다 */
    var base = TAX_10M[f - 1];
    if (w <= 14000000) return floor10(base + (w - 10000000) * 0.98 * 0.35 + 25000);
    if (w <= 28000000) return floor10(base + 1397000 + (w - 14000000) * 0.98 * 0.38);
    if (w <= 30000000) return floor10(base + 6610600 + (w - 28000000) * 0.98 * 0.40);
    if (w <= 45000000) return floor10(base + 7394600 + (w - 30000000) * 0.40);
    if (w <= 87000000) return floor10(base + 13394600 + (w - 45000000) * 0.42);
    return floor10(base + 31034600 + (w - 87000000) * 0.45);
  }

  /* ── 공통 도구 ─────────────────────────────────────────── */
  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function clampInt(v, min, max, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }
  function floor10(v) { return Math.floor(num(v) / 10) * 10; }

  /* ── 주휴 · 근무시간 ────────────────────────────────────── */
  function holidayHoursOf(weeklyHours) {
    var h = num(weeklyHours);
    if (h < C.MIN_HOLIDAY_HOURS) return 0;
    return Math.min(h, 40) * 8 / 40;     /* 주 40시간 초과분은 가산하지 않음(최대 8시간) */
  }
  function monthlyHoursOf(weeklyHours, includeHoliday) {
    var h = num(weeklyHours);
    var hol = includeHoliday ? holidayHoursOf(h) : 0;
    return Math.round((h + hol) * 365 / 7 / 12);
  }

  /* ── 급여 계산 ─────────────────────────────────────────── */
  function payCalc(hourly, weeklyHours, includeHoliday) {
    var h = num(weeklyHours);
    var hol = includeHoliday ? holidayHoursOf(h) : 0;
    var mh = Math.round((h + hol) * 365 / 7 / 12);
    var mhWork = Math.round(h * 365 / 7 / 12);
    var weeklyWork = hourly * h;
    var weeklyHoliday = hourly * hol;
    var weeklyPay = weeklyWork + weeklyHoliday;
    var monthlyPay = hourly * mh;
    var monthlyHoliday = hourly * (mh - mhWork);
    return {
      hourly: hourly,
      weeklyHours: h,
      includeHoliday: !!includeHoliday && hol > 0,
      holidayHours: hol,
      dailyPay: hourly * C.DAY_HOURS,
      weeklyWorkPay: weeklyWork,
      weeklyHolidayPay: weeklyHoliday,
      weeklyPay: weeklyPay,
      monthlyHours: mh,
      monthlyWorkHours: mhWork,
      monthlyHolidayHours: mh - mhWork,
      monthlyWorkPay: hourly * mhWork,
      monthlyHolidayPay: monthlyHoliday,
      monthlyPay: monthlyPay,
      annualPay: monthlyPay * 12,
      hourlyWithHoliday: h > 0 ? Math.round(weeklyPay / h) : hourly,
      hourlyNetOfHoliday: (h + holidayHoursOf(h)) > 0 ? Math.round(weeklyWork / (h + holidayHoursOf(h))) : hourly
    };
  }

  /* ── 4대보험 (근로자 부담) ──────────────────────────────── */
  function insurance(taxable, rates, employRate) {
    var t = num(taxable);
    if (t <= 0) return { pensionBase: 0, pension: 0, health: 0, ltc: 0, employ: 0, total: 0 };
    var base = Math.min(C.PENSION_MAX, Math.max(C.PENSION_MIN, Math.floor(t / 1000) * 1000));
    var pension = floor10(base * rates.pension);
    var health = floor10(t * rates.health);
    var ltc = floor10(health * rates.ltc);
    var employ = floor10(t * (employRate == null ? rates.employ : employRate));
    return {
      pensionBase: base,
      pension: pension,
      health: health,
      ltc: ltc,
      employ: employ,
      total: pension + health + ltc + employ
    };
  }

  /* ── 근로소득세 · 지방소득세 ────────────────────────────── */
  function childDeduction(children) {
    var n = clampInt(children, 0, 5, 0);
    if (n <= 0) return 0;
    if (n === 1) return C.CHILD_DEDUCT[1];
    if (n === 2) return C.CHILD_DEDUCT[2];
    return C.CHILD_DEDUCT[2] + (n - 2) * C.CHILD_EXTRA;
  }
  function incomeTax(taxable, family, children) {
    var base = withholdingTax(taxable, family);
    var deduct = childDeduction(children);
    var tax = Math.max(0, base - deduct);
    var local = floor10(tax * C.LOCAL_RATE);
    return { base: base, childDeduction: deduct, incomeTax: tax, localTax: local, total: tax + local };
  }

  /* ── 입력 정규화 ────────────────────────────────────────── */
  function normalize(input) {
    var i = input || {};
    var hourly = num(i.hourly) || C.HOURLY;
    hourly = Math.max(1000, Math.min(1000000, Math.round(hourly / 10) * 10));
    var weeklyHours = clampInt(i.weeklyHours, 1, 52, 40);
    var includeHoliday = i.includeHoliday === undefined ? true : !!i.includeHoliday;
    var family = clampInt(i.family, 1, 11, 1);
    var children = clampInt(i.children, 0, 5, 0);
    var nonTaxable = Math.max(0, Math.round(num(i.nonTaxable)));
    return {
      hourly: hourly,
      weeklyHours: weeklyHours,
      includeHoliday: includeHoliday,
      family: family,
      children: children,
      nonTaxable: nonTaxable
    };
  }

  function calcCore(inp, rates, employRate) {
    var pay = payCalc(inp.hourly, inp.weeklyHours, inp.includeHoliday);
    var taxable = Math.max(0, pay.monthlyPay - inp.nonTaxable);
    /* 주 15시간 미만은 주휴수당이 없고, 국민연금·건강보험 사업장 가입 대상에서
       빠지는 경우가 많아 4대보험 공제 없이 계산합니다(화면에 안내). */
    var insured = inp.weeklyHours >= C.MIN_HOLIDAY_HOURS;
    var ins = insured ? insurance(taxable, rates, employRate == null ? rates.employ : employRate) : insurance(0, rates, 0);
    var tx = incomeTax(taxable, inp.family, inp.children);
    var insAlt = insured ? insurance(taxable, rates, C.EMPLOY_ALT) : insurance(0, rates, 0);
    var deduction = ins.total + tx.incomeTax + tx.localTax;
    return {
      input: inp,
      pay: pay,
      taxable: taxable,
      insured: insured,
      insurance: ins,
      tax: tx,
      deductionTotal: deduction,
      netPay: pay.monthlyPay - deduction,
      insuranceAlt: insAlt,
      employAltDiff: insAlt.employ - ins.employ,
      netPayAlt: pay.monthlyPay - (deduction + (insAlt.employ - ins.employ)),
      deductionRate: pay.monthlyPay > 0 ? deduction / pay.monthlyPay : 0
    };
  }

  function calc(input) {
    var inp = normalize(input);
    return calcCore(inp, C.RATES_2027, C.RATES_2027.employ);
  }

  /* ── 2026년과 비교 (최저임금 기준) ──────────────────────── */
  function compare(input) {
    var inp = normalize(input);
    var y2026 = calcCore(normalize({
      hourly: C.HOURLY_2026, weeklyHours: inp.weeklyHours, includeHoliday: inp.includeHoliday,
      family: inp.family, children: inp.children, nonTaxable: inp.nonTaxable
    }), C.RATES_2026, C.RATES_2026.employ);
    var y2027 = calcCore(normalize({
      hourly: C.HOURLY, weeklyHours: inp.weeklyHours, includeHoliday: inp.includeHoliday,
      family: inp.family, children: inp.children, nonTaxable: inp.nonTaxable
    }), C.RATES_2027, C.RATES_2027.employ);
    return {
      y2026: y2026,
      y2027: y2027,
      diff: {
        hourly: C.HOURLY - C.HOURLY_2026,
        hourlyRate: (C.HOURLY - C.HOURLY_2026) / C.HOURLY_2026,
        monthlyPay: y2027.pay.monthlyPay - y2026.pay.monthlyPay,
        annualPay: y2027.pay.annualPay - y2026.pay.annualPay,
        netPay: y2027.netPay - y2026.netPay
      }
    };
  }

  /* ── 주 근무시간별 표 (2027년 최저임금 고정) ────────────── */
  var TABLE_HOURS = [15, 20, 25, 30, 35, 40];
  function hoursTable(input) {
    var inp = normalize(input);
    var list = TABLE_HOURS.slice();
    if (list.indexOf(inp.weeklyHours) < 0) list.push(inp.weeklyHours);
    list.sort(function (a, b) { return a - b; });
    return list.map(function (h) {
      var r = calcCore(normalize({
        hourly: C.HOURLY, weeklyHours: h, includeHoliday: true,
        family: inp.family, children: inp.children, nonTaxable: inp.nonTaxable
      }), C.RATES_2027, C.RATES_2027.employ);
      return {
        weeklyHours: h,
        holidayHours: r.pay.holidayHours,
        monthlyHours: r.pay.monthlyHours,
        monthlyPay: r.pay.monthlyPay,
        insurance: r.insurance.total,
        tax: r.tax.total,
        netPay: r.netPay,
        isNow: h === inp.weeklyHours
      };
    });
  }

  /* ── 내보내기 ──────────────────────────────────────────── */
  var API = {
    C: C,
    holidayHoursOf: holidayHoursOf,
    monthlyHoursOf: monthlyHoursOf,
    payCalc: payCalc,
    insurance: insurance,
    childDeduction: childDeduction,
    withholdingTax: withholdingTax,
    incomeTax: incomeTax,
    normalize: normalize,
    calc: calc,
    compare: compare,
    hoursTable: hoursTable
  };

  root.MinWage = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;   // 노드 등 DOM 없는 환경

  /* ============================================================
     화면
     ============================================================ */
  var KEY = 'yuka-wage:v1';
  var $ = function (id) { return document.getElementById(id); };

  var F = {
    form: $('calc'),
    hourly: $('hourly'),
    weeklyHours: $('weeklyHours'),
    includeHoliday: $('includeHoliday'),
    family: $('family'),
    children: $('children'),
    meal: $('meal'),
    hourChips: $('hourChips'),
    condSummary: $('condSummary'),
    reset: $('reset'),
    results: $('results'),
    payChip: $('payChip'),
    monthlyPay: $('monthlyPay'),
    monthlySub: $('monthlySub'),
    payList: $('payList'),
    netPay: $('netPay'),
    netSub: $('netSub'),
    netList: $('netList'),
    dedBar: $('dedBar'),
    dedLegend: $('dedLegend'),
    dedTotal: $('dedTotal'),
    dedSub: $('dedSub'),
    dedList: $('dedList'),
    hoursBody: $('hoursBody'),
    hoursNote: $('hoursNote'),
    cmpBody: $('cmpBody'),
    cmpNote: $('cmpNote'),
    calcSteps: $('calcSteps'),
    copyBtn: $('copyBtn'),
    printBtn: $('printBtn'),
    copyDone: $('copyDone')
  };

  function won(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('ko-KR') + '원';
  }
  function shortWon(n) {
    var v = Math.round(Number(n) || 0);
    if (v >= 100000000) return (v / 100000000).toFixed(v % 100000000 === 0 ? 0 : 2).replace(/\.?0+$/, '') + '억 원';
    if (v >= 10000) {
      var m = v / 10000;
      return (Math.round(m * 10) / 10).toLocaleString('ko-KR').replace(/\.0$/, '') + '만 원';
    }
    return v.toLocaleString('ko-KR') + '원';
  }
  function pct(v, digits) {
    var d = digits == null ? 1 : digits;
    return (v * 100).toFixed(d).replace(/\.0$/, '') + '%';
  }
  function hoursTxt(h) {
    return (Math.round(h * 100) / 100).toLocaleString('ko-KR').replace(/\.0$/, '');
  }
  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function parseMoney(s) { var d = digitsOf(s); return d ? parseInt(d, 10) : 0; }
  function comma(n) { return n ? Number(n).toLocaleString('ko-KR') : ''; }

  /* ── 입력 읽기 / 저장 ─────────────────────────────────── */
  function readInputs() {
    return normalize({
      hourly: parseMoney(F.hourly.value) || C.HOURLY,
      weeklyHours: F.weeklyHours.value === '' ? 40 : Number(F.weeklyHours.value),
      includeHoliday: F.includeHoliday.checked,
      family: F.family.value,
      children: F.children.value,
      nonTaxable: F.meal.checked ? C.DEDUCT_MEAL : 0
    });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        hourly: F.hourly.value,
        weeklyHours: F.weeklyHours.value,
        includeHoliday: F.includeHoliday.checked,
        family: F.family.value,
        children: F.children.value,
        meal: F.meal.checked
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
    if (v.hourly) F.hourly.value = comma(parseMoney(v.hourly));
    if (v.weeklyHours !== '' && v.weeklyHours != null) F.weeklyHours.value = String(clampInt(v.weeklyHours, 1, 52, 40));
    F.includeHoliday.checked = v.includeHoliday !== false;
    F.family.value = String(clampInt(v.family, 1, 11, 1));
    F.children.value = String(clampInt(v.children, 0, 5, 0));
    F.meal.checked = !!v.meal;
    return true;
  }

  /* ── 화면 그리기 ──────────────────────────────────────── */
  function syncToggleCards() {
    [F.includeHoliday, F.meal].forEach(function (el) {
      if (!el) return;
      var card = el.closest ? el.closest('.toggle-card') : null;
      if (card) card.classList.toggle('is-on', !!el.checked);
    });
  }

  function syncChips(hours) {
    if (!F.hourChips) return;
    var btns = F.hourChips.querySelectorAll('button[data-hours]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-on', Number(btns[i].getAttribute('data-hours')) === hours);
    }
  }

  function syncSummaries(inp) {
    var parts = ['공제대상 ' + inp.family + '명'];
    if (inp.children) parts.push('자녀 ' + inp.children + '명');
    if (inp.nonTaxable) parts.push('식대 비과세 20만 원');
    if (inp.weeklyHours < C.MIN_HOLIDAY_HOURS) parts.push('주 15시간 미만');
    F.condSummary.textContent = parts.join(' · ');

    var below = inp.weeklyHours < C.MIN_HOLIDAY_HOURS;
    F.includeHoliday.disabled = below;
    var card = F.includeHoliday.closest ? F.includeHoliday.closest('.toggle-card') : null;
    if (card) card.classList.toggle('is-dimmed', below);
  }

  function render(inp) {
    var r = calc(inp);
    var pay = r.pay;
    var cmp = compare(inp);

    F.results.hidden = false;

    /* 1) 월급 카드 */
    if (inp.weeklyHours < C.MIN_HOLIDAY_HOURS) F.payChip.textContent = '주 15시간 미만 · 주휴수당 없음';
    else if (pay.includeHoliday) F.payChip.textContent = '주휴수당 포함';
    else F.payChip.textContent = '주휴수당 미포함';

    F.monthlyPay.textContent = won(pay.monthlyPay);
    if (inp.hourly === C.HOURLY && inp.weeklyHours === 40 && pay.includeHoliday) {
      F.monthlySub.innerHTML = '시급 10,700원 × 209시간 · 2026년 ' + won(cmp.y2026.pay.monthlyPay) +
        '보다 월 <b>' + won(cmp.diff.monthlyPay) + '</b>(+' + pct(cmp.diff.hourlyRate) + ') 인상';
    } else {
      F.monthlySub.innerHTML = '시급 ' + won(inp.hourly) + ' × 월 환산 ' + pay.monthlyHours + '시간 (주 ' + inp.weeklyHours +
        '시간' + (pay.holidayHours ? ' + 주휴 ' + hoursTxt(pay.holidayHours) + '시간' : '') + ')' +
        (!pay.includeHoliday && inp.weeklyHours >= C.MIN_HOLIDAY_HOURS ? ' · 주 15시간 이상·개근이면 주휴수당은 법정 의무' : '');
    }

    var payRows = [
      ['시급', won(pay.hourly), pay.holidayHours
        ? '주휴 포함 환산 시급 ' + won(pay.hourlyWithHoliday) + ' (주급 ÷ 주 근무시간)'
        : '주휴수당 없음(주 15시간 미만 또는 미포함)'],
      ['일급 (8시간)', won(pay.dailyPay), '시급 × 8시간 · 주휴수당 별도'],
      ['주급', won(pay.weeklyPay), '주 ' + inp.weeklyHours + '시간 ' + won(pay.weeklyWorkPay) +
        (pay.holidayHours ? ' + 주휴 ' + won(pay.weeklyHolidayPay) : '')],
      ['월급 (세전)', won(pay.monthlyPay), '월 환산 ' + pay.monthlyHours + '시간 기준'],
      ['주휴수당 (월 환산)', won(pay.monthlyHolidayPay),
        pay.holidayHours ? '월 ' + pay.monthlyHours + '시간 중 주휴 ' + pay.monthlyHolidayHours + '시간분 · 주급 × 4.345와 반올림 차이' : '해당 없음'],
      ['연봉 (월급 × 12)', won(pay.annualPay), '월급 × 12개월']
    ];
    F.payList.innerHTML = payRows.map(function (row) {
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 2) 실수령액 카드 */
    F.netPay.textContent = won(r.netPay);
    F.netSub.innerHTML = '월급 ' + won(pay.monthlyPay) + ' − 공제 ' + won(r.deductionTotal) +
      ' · 공제대상 가족 ' + inp.family + '명' + (inp.nonTaxable ? ' · 식대 비과세 20만 원' : '') + ' 기준';
    var insTotal = r.insurance.total, taxTotal = r.tax.total;
    var denom = Math.max(1, insTotal + taxTotal);
    F.dedBar.innerHTML = '<span style="width:' + (insTotal / denom * 100).toFixed(1) + '%;background:var(--sage)"></span>' +
      '<span style="width:' + (taxTotal / denom * 100).toFixed(1) + '%;background:var(--sage-mid)"></span>';
    F.dedLegend.innerHTML =
      '<li><i style="background:var(--sage)"></i>4대보험 <b>' + shortWon(insTotal) + '</b></li>' +
      '<li><i style="background:var(--sage-mid)"></i>세금 <b>' + shortWon(taxTotal) + '</b></li>';
    var netRows = [
      ['예상 연 실수령액', won(r.netPay * 12), '월 실수령액 × 12개월'],
      ['월급 대비 실수령 비율', pct(pay.monthlyPay ? r.netPay / pay.monthlyPay : 0), '공제 ' + pct(r.deductionRate) + '를 뺀 비율']
    ];
    if (r.insured) netRows.push(['고용보험 1.0% 시행 시', won(r.netPayAlt), '현행보다 월 ' + won(r.employAltDiff) + ' 감소 · 인상안은 공포 전']);
    else netRows.push(['주 15시간 미만', '4대보험 미공제', '사업장 가입 대상에 따라 달라질 수 있습니다']);
    F.netList.innerHTML = netRows.map(function (row) {
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 3) 공제 내역 카드 */
    F.dedTotal.textContent = won(r.deductionTotal);
    F.dedSub.textContent = '월급의 ' + pct(r.deductionRate) + ' · 4대보험 ' + won(insTotal) + ' + 세금 ' + won(taxTotal);
    var dedRows = [];
    if (r.insured) {
      dedRows.push(['국민연금 (5.0%)', won(r.insurance.pension), '기준소득월액 ' + won(r.insurance.pensionBase) + ' × 5.0%']);
      dedRows.push(['건강보험 (3.595%)', won(r.insurance.health), '과세 월급 ' + won(r.taxable) + ' × 3.595%']);
      dedRows.push(['장기요양 (건보료의 13.90%)', won(r.insurance.ltc), '건강보험료 ' + won(r.insurance.health) + ' × 13.90%']);
      dedRows.push(['고용보험 (0.9%)', won(r.insurance.employ), '과세 월급 × 0.9% · 1.0% 인상안(공포 전) 시 월 ' + won(r.employAltDiff) + ' 더 공제']);
    } else {
      dedRows.push(['4대보험', '0원', '주 15시간 미만은 사업장 가입 대상에서 빠질 수 있어 공제하지 않았습니다']);
    }
    dedRows.push(['근로소득세 (간이세액표)', won(r.tax.incomeTax),
      '표 기준 ' + won(r.tax.base) + (r.tax.childDeduction ? ' − 자녀 차감 ' + won(r.tax.childDeduction) : '') + ' · 가족 ' + inp.family + '명']);
    dedRows.push(['지방소득세 (10%)', won(r.tax.localTax), '근로소득세 × 10%']);
    if (inp.nonTaxable > 0 && pay.monthlyPay > 0) dedRows.push(['비과세 식대', '−' + won(Math.min(inp.nonTaxable, pay.monthlyPay)),
      '비과세 20만 원은 4대보험·소득세 기준에서 빠집니다']);
    F.dedList.innerHTML = dedRows.map(function (row) {
      return '<li><span>' + row[0] + '<small>' + row[2] + '</small></span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 4) 주 근무시간별 표 */
    var rows = hoursTable(inp);
    F.hoursBody.innerHTML = rows.map(function (x) {
      var now = x.isNow ? ' <span class="chip soon">지금</span>' : '';
      return '<tr' + (x.isNow ? ' class="is-now"' : '') + '>' +
        '<td data-l="주 근무">주 ' + x.weeklyHours + '시간' + now + '</td>' +
        '<td data-l="주휴">' + hoursTxt(x.holidayHours) + '시간</td>' +
        '<td data-l="월 환산">' + x.monthlyHours + '시간</td>' +
        '<td data-l="월급(세전)"><b>' + won(x.monthlyPay) + '</b></td>' +
        '<td data-l="4대보험">' + won(x.insurance) + '</td>' +
        '<td data-l="세금">' + won(x.tax) + '</td>' +
        '<td data-l="실수령액"><b>' + won(x.netPay) + '</b></td></tr>';
    }).join('');
    F.hoursNote.textContent = '2027년 최저임금 10,700원 · 주휴수당 포함 기준입니다. 공제는 2027년 요율과 간이세액표(공제대상 가족 ' +
      inp.family + '명, 자녀 ' + inp.children + '명' + (inp.nonTaxable ? ', 식대 비과세 20만 원' : '') + ')로 계산한 추정값입니다. 주 15시간 미만은 주휴수당과 4대보험이 빠집니다.';

    /* 5) 2026년 vs 2027년 */
    var c26 = cmp.y2026, c27 = cmp.y2027;
    var cmpRows = [
      ['시급', won(C.HOURLY_2026), won(C.HOURLY), '+' + won(cmp.diff.hourly) + ' (+' + pct(cmp.diff.hourlyRate) + ')'],
      ['월급 (월 환산 ' + c27.pay.monthlyHours + '시간)', won(c26.pay.monthlyPay), won(c27.pay.monthlyPay), '+' + won(cmp.diff.monthlyPay)],
      ['연봉', won(c26.pay.annualPay), won(c27.pay.annualPay), '+' + won(cmp.diff.annualPay)],
      ['예상 월 실수령액', won(c26.netPay), won(c27.netPay), '+' + won(cmp.diff.netPay)]
    ];
    F.cmpBody.innerHTML = cmpRows.map(function (row) {
      return '<tr><td data-l="구분"><b>' + row[0] + '</b></td>' +
        '<td data-l="2026년">' + row[1] + '</td>' +
        '<td data-l="2027년"><b>' + row[2] + '</b></td>' +
        '<td data-l="차이">' + row[3] + '</td></tr>';
    }).join('');
    F.cmpNote.textContent = '최저임금 기준으로 주 ' + inp.weeklyHours + '시간' +
      (pay.includeHoliday ? '·주휴수당 포함' : '·주휴수당 미포함') + ', 공제대상 가족 ' + inp.family + '명' +
      (inp.nonTaxable ? '·식대 비과세 20만 원' : '') + ' 조건입니다. 2026년은 2026년 요율(국민연금 4.75%·장기요양 13.14%)로 계산했습니다. ' +
      '인상분 ' + won(cmp.diff.monthlyPay) + ' 가운데 ' + won(cmp.diff.monthlyPay - cmp.diff.netPay) + '은 4대보험·세금 증가로 늘어난 공제입니다.';

    /* 6) 계산 과정 */
    var steps = [
      ['시급 × 월 환산시간', won(pay.monthlyPay), '10,700원 × ' + pay.monthlyHours + '시간 (주 ' + inp.weeklyHours + '시간' + (pay.holidayHours ? ' + 주휴 ' + hoursTxt(pay.holidayHours) + '시간' : '') + ')']
    ];
    if (inp.nonTaxable) steps.push(['− 비과세 식대', won(Math.min(inp.nonTaxable, pay.monthlyPay)), '과세 월급 ' + won(r.taxable)]);
    if (r.insured) {
      steps.push(['− 국민연금', won(r.insurance.pension), '기준소득월액 ' + won(r.insurance.pensionBase) + ' × 5.0%']);
      steps.push(['− 건강보험', won(r.insurance.health), '과세 월급 ' + won(r.taxable) + ' × 3.595%']);
      steps.push(['− 장기요양', won(r.insurance.ltc), '건강보험료 × 13.90%']);
      steps.push(['− 고용보험', won(r.insurance.employ), '과세 월급 ' + won(r.taxable) + ' × 0.9%']);
    }
    steps.push(['− 근로소득세', won(r.tax.incomeTax), '간이세액표 가족 ' + inp.family + '명' + (r.tax.childDeduction ? ' · 자녀 차감 ' + won(r.tax.childDeduction) : '')]);
    steps.push(['− 지방소득세', won(r.tax.localTax), '근로소득세 × 10%']);
    steps.push(['= 예상 월 실수령액', won(r.netPay), '연간 약 ' + shortWon(r.netPay * 12)]);
    F.calcSteps.innerHTML = steps.map(function (row, i) {
      var strong = i === steps.length - 1;
      return '<li' + (strong ? ' class="is-total"' : '') + '><span>' + row[0] +
        (row[2] ? '<small>' + row[2] + '</small>' : '') + '</span><b>' + row[1] + '</b></li>';
    }).join('');

    /* 7) 다음 단계 카드 · 공유 문구 */
    if (window.YHNextStep) {
      window.YHNextStep.set('product', {
        sub: '예상 실수령액 ' + won(r.netPay) + ' — 연말정산에서 빠뜨린 공제가 없는지 체크리스트로 확인하세요.'
      });
      if (r.employAltDiff > 0 && r.insured) {
        window.YHNextStep.set('tax', {
          sub: '고용보험 1.0% 인상안이 시행되면 월 ' + won(r.employAltDiff) + ' 더 빠집니다. 연말정산으로 돌려받을 공제도 챙기세요.'
        });
      }
    }
    window.YH_SHARE_TEXT = '2027년 최저임금 시급 10,700원 · 월급 ' + won(pay.monthlyPay) +
      ' · 예상 실수령액 ' + won(r.netPay) + ' (주 ' + inp.weeklyHours + '시간, 가족 ' + inp.family + '명)';

    F._data = r;
    F._inp = inp;
  }

  /* ── 결과 복사용 글 ───────────────────────────────────── */
  function summaryText() {
    var r = F._data, inp = F._inp;
    if (!r || !inp) return '';
    var pay = r.pay;
    var lines = [];
    lines.push('[2027년 최저임금 계산]');
    lines.push('· 시급 ' + won(pay.hourly) + ' / 주 ' + inp.weeklyHours + '시간' +
      (pay.includeHoliday ? ' (주휴수당 포함)' : ' (주휴수당 미포함)'));
    lines.push('· 주급 ' + won(pay.weeklyPay) + ' (주휴수당 ' + won(pay.weeklyHolidayPay) + ')');
    lines.push('· 월급 ' + won(pay.monthlyPay) + ' / 연봉 ' + won(pay.annualPay));
    lines.push('· 공제: 4대보험 ' + won(r.insurance.total) + ' + 세금 ' + won(r.tax.total) + ' = ' + won(r.deductionTotal));
    lines.push('· 예상 월 실수령액 ' + won(r.netPay) + ' (공제대상 가족 ' + inp.family + '명' +
      (inp.nonTaxable ? ', 식대 비과세 20만 원' : '') + ')');
    if (r.employAltDiff > 0 && r.insured) lines.push('· 고용보험 1.0% 시행 시 실수령액 ' + won(r.netPayAlt));
    lines.push('※ 2027년 요율과 근로소득 간이세액표 기준 추정값입니다. 실제 금액은 회사·공단 고지에 따라 달라질 수 있습니다.');
    return lines.join('\n');
  }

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

  /* ── 이벤트 ───────────────────────────────────────────── */
  function update(options) {
    var inp = readInputs();
    syncToggleCards();
    syncChips(inp.weeklyHours);
    syncSummaries(inp);
    render(inp);
    if (!options || !options.silent) save();
  }

  F.hourly.addEventListener('input', function () {
    F.hourly.value = comma(parseMoney(F.hourly.value));
    update();
  });
  F.hourly.addEventListener('focus', function () { if (F.hourly.value === '0') F.hourly.value = ''; });
  F.hourly.addEventListener('blur', function () {
    var v = parseMoney(F.hourly.value);
    if (!v) { F.hourly.value = comma(C.HOURLY); update(); }
  });

  F.weeklyHours.addEventListener('input', function () { update(); });
  F.weeklyHours.addEventListener('change', function () {
    var v = clampInt(F.weeklyHours.value, 1, 52, 40);
    F.weeklyHours.value = String(v);
    update();
  });

  if (F.hourChips) {
    F.hourChips.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-hours]') : null;
      if (!btn) return;
      F.weeklyHours.value = btn.getAttribute('data-hours');
      update();
    });
  }

  [F.includeHoliday, F.meal].forEach(function (el) {
    if (el) el.addEventListener('change', function () { update(); });
  });
  [F.family, F.children].forEach(function (el) {
    if (el) el.addEventListener('change', function () { update(); });
  });

  F.form.addEventListener('submit', function (e) {
    e.preventDefault();
    update();
    F.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  F.reset.addEventListener('click', function () {
    F.hourly.value = comma(C.HOURLY);
    F.weeklyHours.value = '40';
    F.includeHoliday.checked = true;
    F.includeHoliday.disabled = false;
    F.family.value = '1';
    F.children.value = '0';
    F.meal.checked = false;
    try { localStorage.removeItem(KEY); } catch (e) { }
    update({ silent: true });
    F.hourly.focus();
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

  F.printBtn.addEventListener('click', function () { window.print(); });

  /* 첫 화면 */
  restore();
  update({ silent: true });
})(typeof window !== 'undefined' ? window : this);
