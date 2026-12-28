#!/usr/bin/env python3
"""Write the in-page build id from version.json, the single source of truth.

Usage (from this folder):
    python3 sync-version.py

Reads version.json {"v":"datesXX"} and updates index.html:
  - window.YP_BUILD
  - map-preview.js, player-market.js, car-yard.js, overture-layer.js, yp-notify.js, yp-paycalc.js, yp-budget.js, yp-income-form.js, yp-career.js, yp-skills.js, yp-workexp.js, yp-education.js and yp-certs.js ?v= queries

When pushing live, copy version.json into the live folder as well, then
run this script there (or copy the already-synced index.html and
version.json together) so live has its own version.json.
"""
from pathlib import Path
import json, re, sys

here = Path(__file__).resolve().parent
data = json.loads((here / "version.json").read_text())
v = str(data.get("v") or "").strip()
if not re.fullmatch(r"[A-Za-z0-9._-]+", v):
    sys.exit("version.json is missing a simple v value")

html_path = here / "index.html"
html = html_path.read_text()
html2, n1 = re.subn(
    r"window\.YP_BUILD\s*=\s*['\"][^'\"]+['\"]",
    "window.YP_BUILD=" + json.dumps(v),
    html,
    count=1,
)
html2, n2 = re.subn(
    r"(map-preview\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n3 = re.subn(
    r"(overture-layer\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n4 = re.subn(
    r"(player-market\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n5 = re.subn(
    r"(car-yard\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n6 = re.subn(
    r"(yp-notify\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n7 = re.subn(
    r"(yp-paycalc\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n8 = re.subn(
    r"(yp-budget\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n9 = re.subn(
    r"(yp-income-form\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n10 = re.subn(
    r"(yp-career\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n11 = re.subn(
    r"(yp-skills\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n12 = re.subn(
    r"(yp-workexp\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n13 = re.subn(
    r"(yp-education\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
html2, n14 = re.subn(
    r"(yp-certs\.js\?v=)[A-Za-z0-9._-]+",
    r"\1" + v,
    html2,
)
for extra_name in ['yp-share-rental.js', 'yp-co-ownership.js', 'yp-resume.js']:
    html2, extra_count = re.subn('(' + re.escape(extra_name) + r'[?]v=)[A-Za-z0-9._-]+', lambda m: m.group(1) + v, html2)
    if extra_count != 1:
        sys.exit('could not update ' + extra_name)

if n1 != 1 or n2 < 1 or n3 < 1 or n4 < 1 or n5 < 1 or n6 < 1 or n7 < 1 or n8 < 1 or n9 < 1 or n10 < 1 or n11 < 1 or n12 < 1 or n13 < 1 or n14 < 1:
    sys.exit(f"could not update index.html (YP_BUILD={n1}, map={n2}, overture={n3}, market={n4}, caryard={n5}, notify={n6}, paycalc={n7}, budget={n8}, incomeform={n9}, career={n10}, skills={n11}, workexp={n12}, education={n13}, certs={n14})")
viewer_path = here / "resume-view.html"
if viewer_path.exists():
    viewer = viewer_path.read_text()
    viewer2 = re.sub(r"(yp-resume\.js\?v=)[A-Za-z0-9._-]+", lambda m: m.group(1) + v, viewer)
    if viewer2 != viewer:
        viewer_path.write_text(viewer2)

if html2 != html:
    html_path.write_text(html2)
print(f"synced {v} into index.html")
