#!/usr/bin/env python3
"""Verify the dashboard's one official AMU snapshot against the Taiwan CDC PDF.

Usage: python3 scripts/ingest/check_amu_j01_snapshot.py PATH_TO_OFFICIAL_PDF
Requires Poppler (pdftotext). Does not write files or infer any chart values.
"""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from decimal import Decimal

DATA = Path(__file__).resolve().parents[2] / "data/source/transcribed/2024/amu_j01_inpatient.json"
SCOPES = {"all": "全國", "medical_center": "醫學中心", "regional": "區域醫院", "district": "地區醫院"}


def check(pdf):
    snapshot = json.loads(DATA.read_text(encoding="utf-8"), parse_float=Decimal)
    source = snapshot["source"]
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != source["sha256"]:
        raise ValueError("PDF SHA-256 differs; re-verify the edition and source page before continuing")
    expected_scope = (2024, 2024, 113, "J01", "inpatient", "all", "DDD_per_1000_inpatient_days")
    if tuple(snapshot[k] for k in ("reportYear", "year", "rocYear", "atc", "setting", "routes", "unit")) != expected_scope:
        raise ValueError("Unexpected year, ATC, setting, routes, or denominator")
    if (source["printedPage"], source["pdfPage"], source["methodsPrintedPage"],
        source["methodsPdfPage"], source["figure"], source["precision"]) != (47, 57, 6, 16, "4-1-1A", "text"):
        raise ValueError("Unexpected source page, reference, or precision")

    def page(n):
        extracted = subprocess.check_output(["pdftotext", "-f", str(n), "-l", str(n), "-layout", str(pdf), "-"], text=True)
        return re.sub(r"\s+", "", extracted)

    methods = page(source["methodsPdfPage"])
    if "分母（住院人日數）" not in methods or "分子/分母×1000" not in methods:
        raise ValueError("Inpatient patient-day denominator or scale not found")
    result = page(source["pdfPage"])
    if "104至113年全部投藥途徑之J01類住院抗生素使用量" not in result or "圖4-1-1A" not in result:
        raise ValueError("Expected report scope or figure not found")
    observed = {}
    for row in snapshot["records"]:
        level = row["level"]
        if level not in SCOPES or level in observed:
            raise ValueError(f"Unknown or duplicate hospital level: {level}")
        label = re.escape(SCOPES[level])
        match = re.search(rf"{label}(?:資料)?自\d+\.\d+上升至(\d+\.\d+)DDD/千住院人日", result)
        if match is None:
            raise ValueError(f"Could not find the printed 2024 endpoint for {level}")
        printed = Decimal(match.group(1))
        if printed != row["value"]:
            raise ValueError(f"{level}: snapshot {row['value']} != report {printed}")
        observed[level] = printed
    if set(observed) != set(SCOPES):
        raise ValueError("Snapshot must contain exactly one row for each of the four scopes")
    print("Verified four 2024 J01 values against p. 47 and units against p. 6.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        check(Path(sys.argv[1]))
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(f"AMU snapshot verification failed: {exc}")
