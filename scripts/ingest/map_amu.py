#!/usr/bin/env python3
"""Map the transcribed 臺灣抗生素使用量監視年報 (antibiotic-use report) into the curated dataset.

Inputs  data/source/transcribed/<report_year>/amu_[A-D].csv          (docs/TRANSCRIPTION_AMU.md)
        data/source/transcribed/<report_year>/amu_correlation*.csv
        data/source/transcribed/2024/amu_j01_inpatient.json          (PR #28 official snapshot, cross-checked)
Outputs data/curated/antibiotic_use.csv, data/curated/amu_correlation.json, data/curated/_amu_dedup_log.csv,
        data/curated/_provenance.json (antibiotic_use status)

Duplicates (the same series charted in more than one figure, e.g. the national inpatient bar in chapters 4-1 and 4-2)
keep the text-stated value first, then the hospital-level chapter (block C), then the lowest figure number; every
dropped duplicate and its difference is logged. Disagreements above tolerance are reported as warnings.
Without any transcription the curated CSV is left untouched (status stays as it was).
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TR = ROOT / "data" / "source" / "transcribed"
CUR = ROOT / "data" / "curated"
DIMS = json.loads((CUR / "dims" / "amu.json").read_text(encoding="utf-8"))
HEADER = ["report_year", "data_year", "figure", "pdf_page", "setting", "geo_type", "geo", "route", "subject_kind", "subject",
          "value", "unit", "read_method"]
OUT_COLS = ["year", "setting", "geo_type", "geo", "route", "subject_kind", "subject", "unit", "value", "precision", "figure",
            "pdf_page", "report_year", "origin"]
BLOCK_RANK = {"C": 0, "D": 1, "A": 2, "B": 3}
PRECISION = {"text": "text", "chart_estimate": "chart_estimate"}
AMU_PDF = "臺灣抗生素使用量監視年報(2024年).pdf"


def codes(key):
    return {d["code"] for d in DIMS[key]}


def warn(msg, quiet=False):
    if not quiet:
        print(f"[map_amu] WARN {msg}", file=sys.stderr)


def read_block(path: Path, block: str, problems: list[str]):
    with path.open(encoding="utf-8-sig", newline="") as fh:
        rd = csv.DictReader(fh)
        if rd.fieldnames != HEADER:
            problems.append(f"{path.name}: header {rd.fieldnames} != contract")
            return []
        rows = []
        for i, r in enumerate(rd, 2):
            if r["read_method"] == "unreadable" or r["value"].strip() == "":
                continue
            bad = [k for k, vocab in (("setting", "settings"), ("geo", "geos"), ("route", "routes"), ("subject", "subjects"),
                                      ("unit", "units"), ("subject_kind", "subjectKinds"), ("geo_type", "geoTypes"))
                   if r[k] not in codes(vocab)]
            if r["read_method"] not in PRECISION:
                bad.append("read_method")
            if bad:
                problems.append(f"{path.name}:{i}: unknown {', '.join(f'{k}={r[k]!r}' for k in bad)}")
                continue
            try:
                value = float(r["value"])
                year = int(r["data_year"])
            except ValueError:
                problems.append(f"{path.name}:{i}: bad number {r['data_year']!r}/{r['value']!r}")
                continue
            rows.append({"year": year, "setting": r["setting"], "geo_type": r["geo_type"], "geo": r["geo"], "route": r["route"],
                         "subject_kind": r["subject_kind"], "subject": r["subject"], "unit": r["unit"], "value": value,
                         "precision": PRECISION[r["read_method"]], "figure": r["figure"], "pdf_page": int(r["pdf_page"]),
                         "report_year": int(r["report_year"]), "origin": "pdf", "_block": block})
        return rows


def key(r):
    return (r["year"], r["setting"], r["geo_type"], r["geo"], r["route"], r["subject_kind"], r["subject"], r["unit"])


def rank(r):
    return (0 if r["precision"] == "text" else 1, BLOCK_RANK.get(r["_block"], 9), r["figure"])


def tolerance(a, b, unit):
    if unit == "percent":
        return 2.0
    return max(0.06, 0.04 * max(abs(a), abs(b)))


def check_snapshot(rows, problems):
    snap_path = TR / "2024" / "amu_j01_inpatient.json"
    if not snap_path.exists():
        return 0
    snap = json.loads(snap_path.read_text(encoding="utf-8"), parse_float=Decimal)
    idx = {(r["geo"]): r for r in rows if r["year"] == snap["year"] and r["setting"] == "inpatient" and r["subject"] == snap["atc"]
           and r["route"] == "all" and r["unit"] == "DDD_per_1000_patient_days" and r["geo_type"] in ("national", "level")}
    ok = 0
    for s in snap["records"]:
        r = idx.get(s["level"])
        if r is None:
            problems.append(f"official snapshot {s['level']} {s['value']} missing from transcription")
        elif Decimal(str(r["value"])) != s["value"] or r["precision"] != "text":
            problems.append(f"official snapshot {s['level']}: transcription {r['value']} ({r['precision']}) != report {s['value']}")
        else:
            ok += 1
    return ok


def correlations(problems):
    pts_p = TR / "2024" / "amu_correlation.csv"
    fits_p = TR / "2024" / "amu_correlation_fits.csv"
    if not pts_p.exists():
        return None
    fits = {}
    if fits_p.exists():
        with fits_p.open(encoding="utf-8-sig", newline="") as fh:
            for r in csv.DictReader(fh):
                fits[r["figure"]] = {"slope": float(r["slope"]), "intercept": float(r["intercept"]), "r2": float(r["r2"])}
    by = defaultdict(list)
    meta = {}
    with pts_p.open(encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            if r["read_method"] == "unreadable" or not r["x_value"] or not r["y_value"]:
                continue
            fig = r["figure"]
            meta[fig] = {"figure": fig, "pdfPage": int(r["pdf_page"]), "xSubject": r["x_subject"], "xUnit": r["x_unit"],
                         "yPhenotype": r["y_phenotype"], "reportYear": int(r["report_year"])}
            by[fig].append({"year": int(r["data_year"]), "x": float(r["x_value"]), "y": float(r["y_value"]),
                            "precision": PRECISION.get(r["read_method"], "chart_estimate")})
    out = []
    for fig in sorted(by):
        if meta[fig]["xSubject"] not in codes("subjects"):
            problems.append(f"correlation {fig}: unknown x_subject {meta[fig]['xSubject']}")
        out.append({**meta[fig], "points": sorted(by[fig], key=lambda p: p["year"]), "fit": fits.get(fig)})
    return out


def run(quiet=False) -> dict:
    files = sorted((TR / "2024").glob("amu_[A-D].csv"))
    if not files:
        warn("no AMU transcription found; curated antibiotic_use.csv left untouched", quiet)
        return {"status": "skipped"}
    problems: list[str] = []
    rows = []
    for f in files:
        rows += read_block(f, f.stem.split("_")[1], problems)
    excl_path = CUR / "amu_exclusions.json"
    excluded = {(e["reportYear"], e["figure"]) for e in json.loads(excl_path.read_text(encoding="utf-8"))["exclusions"]} \
        if excl_path.exists() else set()
    n_before = len(rows)
    rows = [r for r in rows if (r["report_year"], r["figure"]) not in excluded]
    n_excluded = n_before - len(rows)

    groups = defaultdict(list)
    for r in rows:
        groups[key(r)].append(r)
    kept, log, disagreements = [], [], []
    for k, rs in groups.items():
        rs.sort(key=rank)
        win = rs[0]
        kept.append(win)
        for lose in rs[1:]:
            d = round(lose["value"] - win["value"], 3)
            log.append({"key": "|".join(map(str, k)), "kept_value": win["value"], "kept_precision": win["precision"],
                        "kept_figure": win["figure"], "dropped_value": lose["value"], "dropped_precision": lose["precision"],
                        "dropped_figure": lose["figure"], "delta": d})
            if abs(d) > tolerance(win["value"], lose["value"], win["unit"]):
                disagreements.append(f"{'|'.join(map(str, k))}: {win['figure']}={win['value']} vs {lose['figure']}={lose['value']}")

    # share charts: each bar (figure, year, setting, geo, route, kind) must sum to ~100
    bars = defaultdict(float)
    for r in kept:
        if r["unit"] == "percent" and r["subject_kind"] in ("aware", "subclass"):
            bars[(r["figure"], r["year"], r["setting"], r["geo"], r["route"], r["subject_kind"])] += r["value"]
    for b, s in sorted(bars.items()):
        if b[5] in ("aware", "subclass") and not (97.5 <= s <= 102.5) and not b[0].startswith("2-2-4"):
            problems.append(f"share bar {b} sums to {s:.1f}")

    snap_ok = check_snapshot(kept, problems)
    corr = correlations(problems)
    for d in disagreements:
        warn(f"duplicate series disagree: {d}", quiet)
    if problems:
        for p in problems:
            print(f"[map_amu] ERROR {p}", file=sys.stderr)
        set_status_amu("failed", problems=problems[:50])
        raise SystemExit(f"map_amu: {len(problems)} problem(s); curated data not rewritten")

    order = {k: {d["code"]: i for i, d in enumerate(DIMS[k])} for k in ("settings", "geoTypes", "geos", "routes", "subjects", "units")}
    kept.sort(key=lambda r: (r["year"], order["settings"][r["setting"]], order["geoTypes"][r["geo_type"]], order["geos"][r["geo"]],
                             order["routes"][r["route"]], order["subjects"][r["subject"]], order["units"][r["unit"]], r["figure"]))
    with (CUR / "antibiotic_use.csv").open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=OUT_COLS, lineterminator="\n", extrasaction="ignore")
        w.writeheader()
        for r in kept:
            w.writerow({**r, "value": f"{r['value']:g}"})
    with (CUR / "_amu_dedup_log.csv").open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["key", "kept_value", "kept_precision", "kept_figure", "dropped_value",
                                           "dropped_precision", "dropped_figure", "delta"], lineterminator="\n")
        w.writeheader()
        for row in sorted(log, key=lambda x: x["key"]):
            w.writerow(row)
    (CUR / "amu_correlation.json").write_text(json.dumps({"correlations": corr or []}, ensure_ascii=False, indent=1) + "\n",
                                              encoding="utf-8")
    prec = Counter(r["precision"] for r in kept)
    summary = {"rows": len(kept), "dataYears": sorted({r["year"] for r in kept}), "reportYears": sorted({r["report_year"] for r in kept}),
               "precisionSummary": {k: prec.get(k, 0) for k in ("text", "chart_estimate")},
               "duplicatesDropped": len(log), "duplicateDisagreements": len(disagreements),
               "officialSnapshotMatches": snap_ok, "correlationFigures": len(corr or []),
               "excludedFigures": sorted(f for _y, f in excluded), "excludedRows": n_excluded}
    set_status_amu("ingested", **summary)
    if not quiet:
        print(f"[map_amu] antibiotic_use rows={len(kept)} text={prec['text']} chart={prec['chart_estimate']} "
              f"dups={len(log)} disagree={len(disagreements)} snapshot={snap_ok}/4 correlations={len(corr or [])} "
              f"excluded={n_excluded} rows from {sorted(f for _y, f in excluded)}")
    return summary


def set_status_amu(status, **extra):
    p = CUR / "_provenance.json"
    prov = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"datasets": {}}
    prov.setdefault("datasets", {})["antibiotic_use"] = {"status": status, "mapper": "scripts/ingest/map_amu.py",
                                                         "pdfs": [AMU_PDF], **extra}
    p.write_text(json.dumps(prov, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    run(quiet="--quiet" in sys.argv)
