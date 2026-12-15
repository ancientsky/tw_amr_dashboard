# Notes — AMU 2024 block B (regional DID charts, 圖 3-1…3-11 and 圖 5-1…5-10)

Output: `data/source/transcribed/2024/amu_B.csv` (1470 rows). Source: 2024 Taiwan CDC antibiotic-use annual report, chapter 參「區域別門住診抗生素使用量密度」 (PDF pp. 46–56, setting=`all`) and chapter 伍「區域別門診抗生素使用量密度」 (PDF pp. 111–120, setting=`outpatient`). Every chart: 全國 bar (`geo_type=national, geo=all`) + six region lines (`geo_type=region`), 2015–2024, unit DDD/千人口人日, route=all, subject_kind=atc_group.

## Coverage

Chapter 伍 has **10** figures, not 11: there is no outpatient J01G chart, so the printed numbering is 5-1 J01A, 5-2 J01C, 5-3 J01D, 5-4 J01E, 5-5 J01F, **5-6 J01M**, 5-7 A07AA, 5-8 P01AB, 5-9 J02, 5-10 D01B (checked against the printed captions). Each figure has 70 rows: 10 national (2 `text` = 2015 and 2024 endpoints from the narrative, 8 `chart_estimate`) + 60 region (`chart_estimate`). Totals: 42 `text`, 1428 `chart_estimate`, 0 `unreadable`.

| figure | pdf p. | subject | setting | y-axis (step) | value / px | decimals | text 2015→2024 | bar read 2015 / 2024 | residual 2015 / 2024 |
|---|---|---|---|---|---|---|---|---|---|
| 3-1 | 46 | J01A | all | 1.5–4.5 (0.5) | 0.00632 | 2 | 2.43 → 3.60 | 2.4332 / 3.5957 | +0.0032 / -0.0043 |
| 3-2 | 47 | J01C | all | 3.5–8.5 (0.5) | 0.01053 | 2 | 5.13 → 7.75 | 5.1183 / 7.7504 | -0.0117 / +0.0004 |
| 3-3 | 48 | J01D | all | 3–6.5 (0.5) | 0.00737 | 2 | 3.97 → 5.31 | 3.9676 / 5.3057 | -0.0024 / -0.0043 |
| 3-4 | 49 | J01E | all | 0.2–1.2 (0.1) | 0.00211 | 2 | 0.42 → 0.52 | 0.4204 / 0.5173 | +0.0004 / -0.0027 |
| 3-5 | 50 | J01F | all | 0.5–2.5 (0.2) | 0.00421 | 2 | 1.16 → 1.85 | 1.1513 / 1.8464 | -0.0087 / -0.0036 |
| 3-6 | 51 | J01G | all | 0.04–0.16 (0.02) | 0.00025 | 3 | 0.11 → 0.07 | 0.1088 / 0.0708 | -0.0012 / +0.0008 |
| 3-7 | 52 | J01M | all | 0.7–1.7 (0.1) | 0.00211 | 2 | 1.18 → 1.36 | 1.1752 / 1.3606 | -0.0048 / +0.0006 |
| 3-8 | 53 | A07AA | all | 0.1–0.28 (0.02) | 0.00038 | 3 | 0.21 → 0.23 | 0.2133 / 0.2328 | +0.0033 / +0.0028 |
| 3-9 | 54 | P01AB | all | 0.1–0.22 (0.02) | 0.00025 | 3 | 0.15 → 0.18 | 0.1543 / 0.1768 | +0.0043 / -0.0032 |
| 3-10 | 55 | J02 | all | 0.1–0.8 (0.1) | 0.00147 | 2 | 0.28 → 0.42 | 0.2766 / 0.4211 | -0.0034 / +0.0011 |
| 3-11 | 56 | D01B | all | 0–0.8 (0.1) | 0.00170 | 2 | 0.35 → 0.57 | 0.3522 / 0.5729 | +0.0022 / +0.0029 |
| 5-1 | 111 | J01A | outpatient | 1.5–4.5 (0.5) | 0.00632 | 2 | 2.39 → 3.48 | 2.3886 / 3.4753 | -0.0014 / -0.0047 |
| 5-2 | 112 | J01C | outpatient | 3–8 (0.5) | 0.01053 | 2 | 4.55 → 7.10 | 4.5431 / 7.0979 | -0.0069 / -0.0021 |
| 5-3 | 113 | J01D | outpatient | 1.5–5 (0.5) | 0.00719 | 2 | 2.98 → 4.07 | 2.9709 / 4.0737 | -0.0091 / +0.0037 |
| 5-4 | 114 | J01E | outpatient | 0.1–1.1 (0.1) | 0.00204 | 2 | 0.39 → 0.47 | 0.3832 / 0.4716 | -0.0068 / +0.0016 |
| 5-5 | 115 | J01F | outpatient | 0.5–2.5 (0.2) | 0.00421 | 2 | 1.07 → 1.76 | 1.0607 / 1.7578 | -0.0093 / -0.0022 |
| 5-6 | 116 | J01M | outpatient | 0.6–1.2 (0.1) | 0.00122 | 2 | 0.91 → 1.05 | 0.9086 / 1.0467 | -0.0014 / -0.0033 |
| 5-7 | 117 | A07AA | outpatient | 0.05–0.23 (0.02) | 0.00037 | 3 | 0.18 → 0.20 | 0.1800 / 0.1965 | +0.0000 / -0.0035 |
| 5-8 | 118 | P01AB | outpatient | 0–0.2 (0.02) | 0.00042 | 3 | 0.14 → 0.16 | 0.1376 / 0.1589 | -0.0024 / -0.0011 |
| 5-9 | 119 | J02 | outpatient | 0–0.6 (0.1) | 0.00126 | 2 | 0.21 → 0.32 | 0.2131 / 0.3218 | +0.0031 / +0.0018 |
| 5-10 | 120 | D01B | outpatient | 0–0.8 (0.2) | 0.00166 | 2 | 0.35 → 0.57 | 0.3502 / 0.5708 | +0.0002 / +0.0008 |

## Method

- Native chart rasters extracted with `pdfimages -png` (946×618 … 978×639 px). Plot geometry detected automatically: bar edges from the orange bar outlines, y-tick label centres from the dark text left of the plot; a linear pixel→value map was fitted to all tick labels (max tick-label residual 0.7 px across all charts). Several axes do not start at 0 (e.g. 1.5–4.5, 3.5–8.5, 0.7–1.7, 0.10–0.28).
- 全國 bars: centre of the horizontal top outline (rows with ≥20 % of the bar width in outline orange, fill below / no fill above).
- Region markers: pixels classified to the six series by nearest legend colour (centroids re-estimated from marker cores; chapter 伍 uses a darker 臺北區 blue (86,128,177) vs 高屏區 (68,96,166), chapter 參 uses (96,145,199) vs (60,84,147); the two blues separate cleanly on the green channel). A 4-px-radius disc was fitted at each year column; when the visible fraction was <0.6 the value was cross-checked against straight-line extrapolation of the series' visible line segments on both sides (lines are straight between years, so a hidden vertex is recoverable from its segments). Every chart was then reviewed on 2.2×–4.5× annotated overlays and doubtful clusters on raw nearest-neighbour zooms; manual decisions are listed below.
- Draw order (bottom→top) is 臺北, 北, 中, 南, 高屏, 東, so a later series hides an earlier one at the same position.
- Precision: 0.01 for charts with a tick step ≥0.1; 0.001 for the five charts whose tick step is 0.02 (3-6, 3-8, 3-9, 5-7, 5-8), where 1 px ≈ 0.0003–0.0004. Typical reading uncertainty is ±1 px (see value/px column); hidden markers resolved by extrapolation ±1–2 px; the manual 5-4 bundle values ±0.01.

## Calibration vs narrative values

All 42 text endpoints were compared with the bar readings from the tick-fitted map (table above). 36/42 are within the ±0.005 rounding of the printed value; the 6 exceptions are all 2015 bars read slightly low: 3-2 (−0.012, 0.6 px beyond rounding), 3-5 (−0.009, 0.9 px), 5-2 (−0.007, 0.2 px), 5-3 (−0.009, 0.6 px), 5-4 (−0.007, 0.9 px), 5-5 (−0.009, 1.0 px). Every residual is ≤1 px beyond rounding and the 2024 endpoints show no bias, so no extra offset was applied; the CSV carries the printed text value for 2015/2024 national rows.

Narrative 2024 highest/lowest regions vs the transcribed 2024 values: all 21 consistent except the near-ties noted below.

- **5-7 (outpatient A07AA)**: narrative says 中區 is highest in 2024; on the chart the 南區 marker (0.219) sits about 1.5 px above the partly hidden 中區 marker (0.218). Both are 0.22 at the printed precision. Chart readings kept.
- 3-9 (P01AB, all settings): narrative names 高屏區 and 東區 jointly lowest; the chart shows 高屏區 0.156 and 東區 0.159, both 0.16 at the printed precision. Consistent.
- 3-3: lowest 高屏區 4.68 vs 北區 4.74; 5-3: highest 臺北區 4.57 vs 東區 4.52; 3-2: highest 臺北區 8.14 vs 北區 8.12; 5-2: highest 北區 7.58 vs 臺北區 7.55. These are close, but the order matches the narrative.

## Other observations

- 圖 5-10 (outpatient D01B) matches 圖 3-11 (all-settings D01B): narrative endpoints are the same (0.35 → 0.57) and the region values agree within ≈0.005. This is plausible because D01B (oral terbinafine and similar) is used almost only in outpatient settings, so it is not a transcription error. Both are transcribed independently.
- 圖 5-4 national bar 2018: the bar top outline is hidden under the bundle of five region lines (0.34–0.36). Fill begins just below the bundle (0.342), so the top lies in about 0.345–0.36. Recorded as 0.35 `chart_estimate`, ±0.01.
- Chapter 伍 page footers read "Annual Report, Taiwan 2023". This is a template typo in the source and does not affect the data.

## Hidden / overlapping markers and how they were resolved

Methods: **seg** = marker hidden; value from extrapolating the visible adjacent line segment(s). **manual** = resolved by inspecting raw zooms (reason given). **rim** = marker mostly covered; disc fitted to the visible rim. "under" lists the series drawn on top within about 1 marker radius. Partly covered markers (35–60 % of the disc visible) where the disc fit and segment extrapolation agree within 2.5 px are listed in summary at the end.

| figure | year | region | value | method | under | note |
|---|---|---|---|---|---|---|
| 3-1 | 2021 | taipei | 3.16 | seg | central |  |
| 3-1 | 2016 | north | 2.13 | seg | east |  |
| 3-1 | 2021 | north | 2.79 | seg | south |  |
| 3-2 | 2021 | taipei | 5.28 | manual | north, central, east | hidden behind central (5.31) and east (5.24) markers; mean of left/right segment extrapolations 5.30/5.26 |
| 3-2 | 2024 | taipei | 8.14 | seg | north |  |
| 3-2 | 2015 | north | 4.90 | seg | south, east |  |
| 3-2 | 2016 | north | 5.17 | seg | south, east |  |
| 3-2 | 2018 | north | 5.85 | seg | central |  |
| 3-2 | 2019 | north | 6.31 | seg | central |  |
| 3-2 | 2020 | north | 5.73 | seg | central, east |  |
| 3-2 | 2021 | north | 5.23 | seg | east |  |
| 3-2 | 2022 | north | 5.95 | seg | central |  |
| 3-2 | 2023 | north | 6.92 | seg | central |  |
| 3-2 | 2019 | south | 5.81 | seg | kaoping |  |
| 3-2 | 2020 | south | 5.19 | seg | kaoping |  |
| 3-2 | 2021 | south | 4.81 | seg | kaoping |  |
| 3-2 | 2022 | south | 5.33 | seg | kaoping |  |
| 3-3 | 2022 | central | 4.45 | seg | south |  |
| 3-4 | 2017 | taipei | 0.40 | seg | central, south |  |
| 3-4 | 2018 | taipei | 0.40 | seg | central |  |
| 3-4 | 2019 | taipei | 0.41 | manual | central | hidden behind central marker; extrapolated from 2019-2020 segment |
| 3-4 | 2020 | taipei | 0.37 | manual | south, kaoping | hidden behind kaoping marker; extrapolated from adjacent segments 0.366/0.367 |
| 3-4 | 2015 | north | 0.41 | seg | central, south |  |
| 3-4 | 2017 | north | 0.38 | seg | kaoping |  |
| 3-4 | 2018 | north | 0.38 | seg | south, kaoping |  |
| 3-4 | 2021 | central | 0.38 | seg | east |  |
| 3-4 | 2019 | south | 0.39 | seg | kaoping |  |
| 3-4 | 2023 | south | 0.40 | seg | kaoping |  |
| 3-5 | 2016 | north | 0.98 | seg | kaoping |  |
| 3-5 | 2020 | central | 1.29 | seg | east |  |
| 3-6 | 2015 | taipei | 0.104 | rim | north | equal to the covering marker within ~1 px |
| 3-6 | 2017 | taipei | 0.091 | seg | north |  |
| 3-6 | 2018 | taipei | 0.087 | manual | north | hidden behind north marker; right-segment extrapolation 0.087 (left segment 0.090, few pixels) |
| 3-6 | 2024 | taipei | 0.071 | seg | central, south |  |
| 3-6 | 2016 | central | 0.115 | seg | east |  |
| 3-6 | 2024 | central | 0.070 | seg | south |  |
| 3-6 | 2023 | south | 0.069 | seg | kaoping |  |
| 3-7 | 2015 | taipei | 1.21 | seg | south |  |
| 3-7 | 2024 | taipei | 1.38 | seg | south |  |
| 3-7 | 2016 | north | 1.16 | seg | kaoping |  |
| 3-7 | 2016 | central | 1.41 | rim | east | equal to the covering marker within ~1 px |
| 3-7 | 2021 | south | 1.00 | seg | kaoping |  |
| 3-8 | 2015 | taipei | 0.232 | seg | south |  |
| 3-8 | 2022 | central | 0.239 | seg | south |  |
| 3-9 | 2019 | north | 0.152 | seg | south, east |  |
| 3-9 | 2021 | north | 0.151 | seg | south, east |  |
| 3-9 | 2019 | south | 0.152 | seg | east |  |
| 3-9 | 2020 | south | 0.155 | seg | east |  |
| 3-9 | 2021 | south | 0.151 | seg | east |  |
| 3-10 | 2018 | taipei | 0.35 | seg | central |  |
| 3-10 | 2016 | south | 0.22 | seg | kaoping |  |
| 3-11 | 2017 | taipei | 0.44 | seg | south |  |
| 3-11 | 2021 | central | 0.51 | seg | south |  |
| 3-11 | 2022 | central | 0.51 | rim | south | equal to the covering marker within ~1 px |
| 3-11 | 2023 | central | 0.56 | manual | south | hidden behind south marker; central right segment (flat to 2024) enters south marker at 0.565 |
| 3-11 | 2015 | south | 0.39 | seg | east |  |
| 5-1 | 2021 | taipei | 3.07 | seg | central |  |
| 5-1 | 2020 | north | 2.70 | seg | south |  |
| 5-2 | 2021 | taipei | 4.79 | manual | north | mostly hidden behind north marker (4.80); blue rim visible ~1.5 px below |
| 5-2 | 2022 | taipei | 5.47 | seg | north |  |
| 5-2 | 2024 | taipei | 7.55 | manual | north | mostly hidden behind north marker (7.58); blue rim visible ~3 px below |
| 5-2 | 2019 | south | 5.19 | seg | east |  |
| 5-2 | 2020 | south | 4.61 | seg | kaoping |  |
| 5-2 | 2021 | south | 4.23 | seg | kaoping |  |
| 5-2 | 2022 | south | 4.76 | seg | kaoping, east |  |
| 5-2 | 2016 | kaoping | 4.27 | seg | east |  |
| 5-2 | 2017 | kaoping | 4.46 | manual | east | hidden behind east marker (4.44); left/right segment extrapolations 4.48/4.455 |
| 5-2 | 2018 | kaoping | 4.83 | seg | east |  |
| 5-2 | 2022 | kaoping | 4.71 | seg | east |  |
| 5-2 | 2023 | kaoping | 5.68 | seg | east |  |
| 5-4 | 2017 | taipei | 0.36 | manual | north, central, south | hidden in 2017 line bundle behind south/central markers; extrapolated from visible 2016-2017 taipei segment |
| 5-4 | 2018 | taipei | 0.35 | seg | north, central, south, kaoping |  |
| 5-4 | 2019 | taipei | 0.36 | seg | central, south, kaoping |  |
| 5-4 | 2023 | taipei | 0.37 | seg | south, kaoping |  |
| 5-4 | 2024 | taipei | 0.38 | seg | south |  |
| 5-4 | 2017 | north | 0.35 | seg | central, south |  |
| 5-4 | 2018 | north | 0.35 | seg | central, south, kaoping |  |
| 5-4 | 2017 | central | 0.36 | manual | south | central line flat at 0.356-0.358 through 2016-2019 (traced); marker partly hidden by north/south lines |
| 5-4 | 2018 | central | 0.36 | manual | south, kaoping | hidden in bundle; central line traced flat at ~0.357 |
| 5-4 | 2020 | central | 0.34 | manual | south, kaoping | hidden behind south marker; grey edge runs along underside of south line 2020-2021; +/-0.01 |
| 5-4 | 2021 | central | 0.33 | manual | south | top of central marker visible above south marker |
| 5-4 | 2022 | central | 0.33 | manual | south, kaoping, east | hidden behind east/south markers; central line traced entering at ~0.33 |
| 5-4 | 2018 | south | 0.35 | seg | kaoping |  |
| 5-4 | 2019 | south | 0.35 | seg | kaoping |  |
| 5-4 | 2021 | south | 0.32 | seg | east |  |
| 5-4 | 2023 | south | 0.36 | seg | kaoping |  |
| 5-4 | 2015 | kaoping | 0.34 | seg | east |  |
| 5-4 | 2022 | kaoping | 0.32 | seg | east |  |
| 5-5 | 2021 | taipei | 0.93 | rim | east | equal to the covering marker within ~1 px |
| 5-5 | 2017 | north | 0.88 | seg | kaoping |  |
| 5-5 | 2018 | north | 0.93 | seg | kaoping |  |
| 5-5 | 2019 | north | 1.02 | seg | kaoping |  |
| 5-5 | 2020 | north | 0.86 | seg | kaoping |  |
| 5-5 | 2015 | south | 1.09 | seg | east |  |
| 5-5 | 2022 | south | 1.02 | seg | east |  |
| 5-6 | 2020 | taipei | 0.80 | rim | central | equal to the covering marker within ~1 px |
| 5-6 | 2023 | north | 0.95 | seg | south |  |
| 5-6 | 2019 | south | 0.94 | seg | kaoping |  |
| 5-6 | 2021 | south | 0.73 | seg | kaoping |  |
| 5-7 | 2017 | taipei | 0.190 | seg | kaoping |  |
| 5-7 | 2024 | central | 0.218 | seg | south |  |
| 5-8 | 2015 | taipei | 0.143 | rim | central | equal to the covering marker within ~1 px |
| 5-8 | 2016 | north | 0.143 | seg | central |  |
| 5-8 | 2021 | kaoping | 0.124 | seg | east |  |
| 5-9 | 2015 | taipei | 0.24 | seg | north, central |  |
| 5-9 | 2015 | north | 0.24 | seg | central |  |
| 5-9 | 2022 | north | 0.27 | seg | east |  |
| 5-9 | 2018 | central | 0.27 | seg | east |  |
| 5-9 | 2015 | south | 0.15 | seg | kaoping |  |
| 5-10 | 2017 | taipei | 0.44 | rim | south | equal to the covering marker within ~1 px |
| 5-10 | 2022 | central | 0.51 | rim | south | equal to the covering marker within ~1 px |
| 5-10 | 2023 | central | 0.56 | manual | south | hidden behind south marker; central right segment (flat to 2024) enters south marker at 0.565 |

Partly covered markers (76), read by disc fit and confirmed by segments: 3-1 2015 taipei 2.55; 3-1 2020 taipei 3.23; 3-1 2019 north 2.54; 3-2 2022 taipei 6.04; 3-2 2017 north 5.40; 3-2 2024 north 8.12; 3-3 2015 taipei 4.12; 3-3 2016 taipei 4.26; 3-4 2022 taipei 0.35; 3-4 2016 north 0.41; 3-4 2017 central 0.40; 3-4 2022 central 0.38; 3-4 2018 south 0.38; 3-4 2021 south 0.36; 3-4 2015 kaoping 0.38; 3-5 2015 taipei 1.28; 3-5 2018 north 1.01; 3-5 2020 north 0.94; 3-5 2021 north 0.79; 3-5 2022 south 1.08; 3-6 2022 taipei 0.070; 3-6 2019 north 0.091; 3-6 2021 kaoping 0.089; 3-6 2024 kaoping 0.065; 3-8 2023 north 0.197; 3-8 2024 central 0.247; 3-9 2023 taipei 0.171; 3-9 2024 taipei 0.175; 3-10 2020 north 0.31; 3-10 2022 north 0.34; 3-11 2016 taipei 0.43; 3-11 2022 taipei 0.62; 3-11 2016 central 0.47; 3-11 2020 central 0.51; 5-1 2020 taipei 3.16; 5-1 2021 north 2.73; 5-1 2020 south 2.72; 5-1 2022 south 2.78; 5-1 2023 south 3.06; 5-2 2017 north 4.88; 5-2 2018 south 4.98; 5-2 2023 south 5.74; 5-2 2019 kaoping 5.12; 5-3 2020 central 3.09; 5-3 2019 south 3.19; 5-3 2021 south 2.96; 5-3 2022 south 3.19; 5-4 2016 taipei 0.40; 5-4 2020 taipei 0.32; 5-4 2019 central 0.36; 5-4 2023 central 0.39; 5-4 2022 south 0.33; 5-4 2021 kaoping 0.31; 5-5 2020 taipei 1.14; 5-5 2023 south 1.25; 5-6 2022 north 0.78; 5-6 2023 south 0.96; 5-6 2016 kaoping 0.87; 5-7 2020 taipei 0.194; 5-7 2020 north 0.181; 5-7 2022 central 0.210; 5-8 2017 taipei 0.147; 5-8 2023 taipei 0.152; 5-8 2016 south 0.126; 5-8 2018 south 0.126; 5-8 2018 kaoping 0.125; 5-9 2017 taipei 0.26; 5-9 2019 taipei 0.28; 5-9 2017 south 0.18; 5-9 2024 south 0.26; 5-10 2015 taipei 0.37; 5-10 2016 taipei 0.43; 5-10 2020 central 0.51; 5-10 2021 central 0.51; 5-10 2015 south 0.38; 5-10 2018 south 0.45.

## Unreadable

None. Every point could be placed, either directly or because its own line segments enter the covering marker. The least certain points are the 5-4 (outpatient J01E) 2017–2022 cluster around 0.30–0.36, where five lines overlap within about 0.03 (≈15 px): 臺北/中/北/南 2017–2019 and 中 2020–2022, ±0.01. Also 3-2 臺北區 2021 (5.28 ±0.02) and 5-2 高屏區 2017 (4.46 ±0.02).

Helper scripts and overlays: `/tmp/claude-0/-home-user-tw-amr-dashboard/fbab6fb9-557b-5809-8623-3dd640c28c67/scratchpad/amuB/` (read.py, pass2.py, pass3.py, seg.py, assemble.py, overrides.json, build.py, validate.py; overlays y_*.png).
