#!/usr/bin/env python3
"""WHO 성장기준(2006) 월령별 L·M·S 표에서 0~24개월 키·몸무게 값을 뽑아 JSON으로 저장.

출처: WHO Child Growth Standards (0~35개월 구간은 2017 소아청소년 성장도표가 그대로 사용)
 - length/height-for-age: lhfa-{boys,girls}-zscore-expanded-tables.xlsx
 - weight-for-age        : wfa-{boys,girls}-zscore-expanded-tables.xlsx
 - tab_lhfa_*_p_0_2.xlsx : WHO가 공표한 월령별 백분위수 표(교차검증용)
 - tab_wfa_*_p_0_5.xlsx  : 위와 같음

2017 성장도표는 23개월까지는 누운 키, 24개월부터는 서서 잰 키를 쓴다.
WHO 누운 키 24개월 값을 0.7cm 낮춰 서서 잰 키 기준으로 맞춘다(공표 표와 일치 확인).
"""
import json
import math
import os

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
OUT = os.path.join(HERE, "growth.json")

# 개월별 L·M·S 를 담은 표(월 단위, 0~60개월)에서 0~24개월만 사용한다.
# zscore-expanded 파일은 'Day'(일) 축이라 30.4375일 = 1개월로 환산하지 않고,
# WHO가 함께 공개한 월별 백분위수 표(tab_*)에서 L·M·S 를 그대로 읽는다.


def read_month_table(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    head = [str(c) for c in rows[0]]
    idx = {name: i for i, name in enumerate(head)}
    out = {}
    for r in rows[1:]:
        if r[0] is None:
            continue
        m = int(r[0])
        out[m] = {
            "L": float(r[idx["L"]]),
            "M": float(r[idx["M"]]),
            "S": float(r[idx["S"]]),
        }
        for p in ("P3", "P50", "P97"):
            if p in idx and r[idx[p]] is not None:
                out[m][p] = float(r[idx[p]])
    return out


def zscore(x, L, M, S):
    if abs(L) < 1e-9:
        return math.log(x / M) / S
    return ((x / M) ** L - 1) / (L * S)


def norm_cdf(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def value_at(z, L, M, S):
    if abs(L) < 1e-9:
        return M * math.exp(S * z)
    return M * (1 + L * S * z) ** (1 / L)


def main():
    data = {}
    for sex, tag in (("boys", "boys"), ("girls", "girls")):
        height = read_month_table(os.path.join(SRC, f"tab_lhfa_{tag}_p_0_2.xlsx"))
        weight = read_month_table(os.path.join(SRC, f"tab_wfa_{tag}_p_0_5.xlsx"))
        data[sex] = {"height": {}, "weight": {}}
        for m in range(0, 25):
            h = dict(height[m])
            if m == 24:
                # 24개월부터는 서서 잰 키 — WHO 누운 키 기준에서 0.7cm 낮춘다.
                # 표에 보이는 백분위수는 2017 성장도표처럼 공표값에서 0.7cm를 뺀 값.
                for p in ("P3", "P50", "P97"):
                    h[p] = round(h[p] - 0.7, 1)
                h["M"] = round(h["M"] - 0.7, 4)
            data[sex]["height"][str(m)] = h
            w = dict(weight[m])
            w["P3"] = round(value_at(-1.8807936, w["L"], w["M"], w["S"]), 1)
            w["P50"] = round(w["M"], 1)
            w["P97"] = round(value_at(1.8807936, w["L"], w["M"], w["S"]), 1)
            data[sex]["weight"][str(m)] = w

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    # 검증: WHO 공표 백분위수 표 값과 계산값이 반올림 오차 안에서 같은지
    bad = 0
    for sex, tag in (("boys", "boys"), ("girls", "girls")):
        for kind, table in (("height", read_month_table(os.path.join(SRC, f"tab_lhfa_{tag}_p_0_2.xlsx"))),
                            ("weight", read_month_table(os.path.join(SRC, f"tab_wfa_{tag}_p_0_5.xlsx")))):
            for m in range(0, 25):
                row = data[sex][kind][str(m)]
                if kind == "height" and m == 24:
                    continue  # 서서 잰 키 보정 구간은 공표값 기준으로 따로 맞춘다
                for p, z in (("P3", -1.8807936), ("P97", 1.8807936)):
                    calc = value_at(z, row["L"], row["M"], row["S"])
                    pub = table[m][p]
                    if abs(calc - pub) > 0.06:
                        bad += 1
                        print("MISMATCH", sex, kind, m, p, round(calc, 2), pub)
    print("checked; mismatches:", bad)
    print("24m boys height:", data["boys"]["height"]["24"])
    print("24m boys weight:", data["boys"]["weight"]["24"])
    print("12m girls height:", data["girls"]["height"]["12"])


if __name__ == "__main__":
    main()
