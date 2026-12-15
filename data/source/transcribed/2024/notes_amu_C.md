# Block C: 肆-一 醫院層級別住院抗生素使用量密度 (圖 4-1-1A … 4-1-12A)

Source: 臺灣抗生素使用量監視年報 2024, PDF pages 57–83 (printed 47–73). Output: `amu_C.csv`.
Every chart has the same layout: a 全國 bar (`geo_type=national, geo=all`) and three lines, 醫學中心 / 區域醫院 / 地區醫院
(`geo_type=level`), for 2015–2024 (ROC 104–113). The unit is DDD/千住院人日 (`DDD_per_1000_patient_days`) and `setting=inpatient`.

## Coverage

27 charts × 4 series × 10 years = **1080 rows**: **60 `text`**, **1020 `chart_estimate`**, **0 `unreadable`**.

| figure | pdf p. | subject | route | rows | text rows |
|---|---|---|---|---|---|
| 4-1-1A | 57 | J01 | all | 40 | 8 (all 4 series, 2015 + 2024) |
| 4-1-2A / 2B / 2C | 58 / 59 / 60 | J01A | all / oral / parenteral | 40 each | 2 each (national 2015, 2024) |
| 4-1-3A / 3B / 3C | 61 / 62 / 63 | J01C | all / oral / parenteral | 40 each | 2 each |
| 4-1-4A / 4B / 4C | 64 / 65 / 66 | J01D | all / oral / parenteral | 40 each | 2 each |
| 4-1-5A / 5B / 5C | 67 / 68 / 69 | J01E | all / oral / parenteral | 40 each | 2 each |
| 4-1-6A / 6B / 6C | 70 / 71 / 72 | J01F | all / oral / parenteral | 40 each | 2 each |
| 4-1-7A / **7B** | 73 / 74 | J01G | all / **parenteral** | 40 each | 2 each |
| 4-1-8A / 8B / 8C | 75 / 76 / 77 | J01M | all / oral / parenteral | 40 each | 2 each |
| 4-1-9A | 78 | A07AA | all | 40 | 2 |
| 4-1-10A | 79 | P01AB | all | 40 | 2 |
| 4-1-11A / 11B / 11C | 80 / 81 / 82 | J02 | all / oral / parenteral | 40 each | 2 each |
| 4-1-12A | 83 | D01B | all | 40 | 2 |

Which charts exist:
- J01 has only chart A, with no oral or parenteral split.
- A07AA, P01AB and D01B also have only chart A.
- J01G has **no oral chart**. Its second chart is printed as **圖 4-1-7B** but captioned 注射劑型, so it is recorded as
  `figure=4-1-7B, route=parenteral`. Its narrative endpoints (22.9 → 13.1) are identical to 4-1-7A.

## Method

- Native chart images were extracted with `pdfimages -png` at 946–982 px wide (150 dpi, CMYK JPEG).
- Charts have no horizontal gridlines, so the y-axis is calibrated from two things:
  - the x-axis line (value 0), located to sub-pixel precision;
  - the spacing between y-tick labels, from a linear fit over the 6–11 label centres per chart. The bottom label centre
    agrees with the axis line to within 0.51 px on every chart.
- The tick step is the "nice" number closest to the step implied by the two text-stated national values. Every chart
  matched a nice step to within 1.1 %, and the top labels were confirmed visually (for example 1,200 / 50 / 6.0 / 3.0).
- 全國 bars: the yellow-fill and orange-outline columns give the bar edges, and so the year centres. The bar top is the
  centroid of the orange top outline, taken as the median over about 14 columns per bar that avoid the markers.
- Lines: colour masks (blue / orange-red / neutral grey) sampled at each year centre, using a 7×7 box score and a centroid.
- Overlays of every reading on a 2× enlargement were inspected visually for all 27 charts:
  `…/scratchpad/amuC/ov/pNN.png`.

### Calibration residuals vs text values

- Before correction, on the 60 text-stated points:
  - bar tops read **0.87 px low** (mean, sd 0.57, n = 54). This is the outline centroid against the true top.
  - line markers read **0.39 px low** (sd 0.08, n = 6). These are the 4-1-1A level endpoints, the only text-stated line
    values.
- Constant pixel offsets were therefore applied: +0.87 px for bars and +0.39 px for markers.
- After correction, the residual is **mean 0.00 px, sd 0.54 px**.
- On 4-1-1A, where 1 px ≈ 2.5 DDD so pixel error dominates, the 8 text points are reproduced to within
  **−0.24 … +0.40 DDD** (|Δ| ≤ 0.16 px).
- The largest pixel residuals are on fine-scale charts:
  - 4-1-12A 2015: +2.5 px, which is 0.02 DDD;
  - 4-1-10A 2015: −2.2 px, which is 0.04 DDD;
  - 4-1-9A 2024: −1.1 px.
  These residuals are just the 0.05 rounding of the printed one-decimal text value.
- The largest residual in value units is 4-1-4C 2024: chart 247.75 against text 248.2 (−0.45, i.e. 0.63 px).
- No point contradicts its narrative value beyond reading or rounding error.
- Full table: `…/scratchpad/amuC/checks.log`.

Precision: values are rounded to 0.1. The scale varies from 0.006 DDD/px (D01B) to 2.53 DDD/px (J01), so a ±1 px reading
error is about ±0.01–0.1 on most charts. It is larger on the high-scale charts:

| chart | ±1 px ≈ |
|---|---|
| J01 | ±2.5 |
| J01D-A | ±0.9 |
| J01D-C | ±0.7 |
| J01C-A | ±0.5 |

## Hidden / overlapping markers (all kept as `chart_estimate`)

Draw order is bar, then 醫學中心, then 區域醫院, then 地區醫院 (each series on top of the one before), so only blue and
orange markers can be hidden.

**醫學中心 marker fully covered by the 區域醫院 marker** (no blue pixels or rim): the value was set equal to 區域醫院, ±0.2.
- 4-1-7A and 4-1-7B, 2015 / 2016 / 2018: 22.1 / 20.5 / 16.2.
- The blue line is invisible under the orange line over 2015–2016, and enters the orange markers at 2016 and 2018.

**Only a rim of the blue marker visible**: the centre was placed at the visible edge ± the marker half-height (3–3.5 px).

| figure, year | visible part | 醫學中心 | 區域醫院 |
|---|---|---|---|
| 4-1-6A 2019 | top 2 rows above orange | 29.2 | 28.9 |
| 4-1-6B 2023 | bottom rows below orange | 18.6 | 18.7 |
| 4-1-8B 2024 | dark rim above orange | 50.5 | 50.3 |
| 4-1-12A 2016 | rim below orange | 0.3 (≈0.34, rounding boundary) | 0.4 (≈0.36) |

**Partial overlaps re-centred automatically** from the visible marker edge (correction ≤ 2.4 px):

| figure | year | series corrected |
|---|---|---|
| 4-1-2B | 2022 | 區域醫院 |
| 4-1-5B | 2020, 2022 | 區域醫院 |
| 4-1-6A | 2023 | 醫學中心 |
| 4-1-6B | 2018 | 醫學中心 |
| 4-1-8A | 2023 | 醫學中心 |
| 4-1-8C | 2017, 2018 | 醫學中心 and 區域醫院 |
| 4-1-12A | 2020 | 醫學中心 |

**Bar top covered by the 醫學中心 line** on 4-1-7A and 4-1-7B, 2023: the automatic detector failed. The outline centroid
was measured by hand over 18 columns, giving 13.9 (4-1-7A) and 13.8 (4-1-7B).

### 4-1-7A vs 4-1-7B (same series drawn twice; a check on reading noise)

The two charts agree on 35 of 40 points. The five differences are each 0.1–0.2:

| point | 4-1-7A | 4-1-7B |
|---|---|---|
| 全國 2023 | 13.9 | 13.8 |
| 醫學中心 2017 | 18.6 | 18.7 |
| 醫學中心 2019 | 16.0 | 16.1 |
| 醫學中心 2023 | 13.9 | 13.7 |
| 醫學中心 2024 | 13.3 | 13.4 |

The 醫學中心 2023 marker really sits about 2 px lower on p. 74 than on p. 73, so the two images are not pixel-identical.
Each chart keeps its own reading.

## Sanity checks

1. **全國 lies within [min, max] of the three levels** for every chart and year: **0 violations in 270**.
2. **oral + parenteral ≈ all**, checked for J01A/C/D/E/F/M and J02 × 4 geos × 10 years, plus J01G with oral = 0
   (n = 320). The residual `all − (oral + parenteral)` is:
   - mean −0.008, median 0.00, sd 0.14;
   - 271/320 within ±0.1, 298 within ±0.2, 318 within ±0.5, max |Δ| 0.9 (J01D, about 1 px on a 0.95 DDD/px axis);
   - relative: median 0.0 %, 306/320 within ±1 %, max 4.0 % (J02 地區醫院 2018: 5.0 vs 3.6 + 1.6, a 0.2 difference on a
     small value).
   Per group, the mean residual is between −0.08 and +0.08. There is no systematic positive residual, so "other" routes
   are negligible within reading error.
3. **Sum of charted J01 subgroups ≤ J01** (route = all). Only 7 J01 subgroups are charted (J01A, C, D, E, F, G, M);
   A07AA and P01AB are not J01, and J01B/J01R/J01X are not charted. The check holds for every geo and year. The remainder
   J01 − Σ grows over the period:

   | geo | remainder 2015 → 2023 (DDD) | share of J01 2015 → 2023 |
   |---|---|---|
   | 全國 | 45.2 → 68.3 (62.5 in 2024) | 7.2 % → 9.3 % |
   | 醫學中心 | 80 → 113 | |
   | 區域醫院 | 43 → 65 | |
   | 地區醫院 | 16 → 32 | |

Narrative cross-check:
- Every chart whose narrative says 「以醫學中心最高」 has 醫學中心 highest in all 10 years by the reading.
- So does every 「以地區醫院最高」 chart (地區醫院 highest): J01G 7A/7B and D01B.
- The four charts with no such claim are exactly the ones where another level is highest in some year:
  - J01F-A: 區域醫院 in 2024;
  - J01F-B: 區域醫院 in 2019, 2023, 2024;
  - J01M-B: 區域醫院 in 2023;
  - J01M-C: 區域醫院 in 2016–2018.

## Unreadable / caveats

- No point is unreadable.
- D01B (4-1-12A) values are small (0.3–2.4). The axis would support 0.01, but values are kept at 0.1 per the block brief.
  Several 4-1-12A values sit near a 0.x5 rounding boundary.
- The narrative for 4-1-10A says 「硝基咪唑衍生物抗生素量密度」, missing the word 使用. The text value itself is unaffected.

Helper scripts, extracted images and logs are in
`/tmp/claude-0/-home-user-tw-amr-dashboard/fbab6fb9-557b-5809-8623-3dd640c28c67/scratchpad/amuC/`:
- scripts: `extract.py`, `calib.py`, `build.py`, `make_csv.py`, `config.py`;
- `measure.json`;
- logs: `checks.log`, `calib.log`;
- images: `img/`, `ov/`, `zoom/`.
