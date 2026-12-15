# Block D: 區域別住院抗生素使用量密度 (chapter 肆-二), 2024 AMU report

Source: PDF pages 84–110 (printed 74–100), figures 圖 4-2-1A … 4-2-12A. Output: `amu_D.csv`.
All rows: `setting=inpatient`, `unit=DDD_per_1000_patient_days`, `subject_kind=atc_group`, data years 2015–2024 (ROC 104–113).

## Coverage

27 figures, one per page. Each has a 全國 bar (`geo_type=national, geo=all`) and six region lines (`geo_type=region`), giving 7 series × 10 years = 70 rows per figure and **1890 rows** in all.

| subject | A = all routes | B | C |
|---|---|---|---|
| J01 | 4-2-1A p84 | none | none |
| J01A | 4-2-2A p85 | 4-2-2B oral p86 | 4-2-2C parenteral p87 |
| J01C | 4-2-3A p88 | 4-2-3B oral p89 | 4-2-3C parenteral p90 |
| J01D | 4-2-4A p91 | 4-2-4B oral p92 | 4-2-4C parenteral p93 |
| J01E | 4-2-5A p94 | 4-2-5B oral p95 | 4-2-5C parenteral p96 |
| J01F | 4-2-6A p97 | 4-2-6B oral p98 | 4-2-6C parenteral p99 |
| J01G | 4-2-7A p100 | **4-2-7B = parenteral** p101 (no oral chart) | none |
| J01M | 4-2-8A p102 | 4-2-8B oral p103 | 4-2-8C parenteral p104 |
| A07AA | 4-2-9A p105 | none | none |
| P01AB | 4-2-10A p106 | none | none |
| J02 | 4-2-11A p107 | 4-2-11B oral p108 | 4-2-11C parenteral p109 |
| D01B | 4-2-12A p110 | none | none |

Read methods: **58 text**, **1832 chart_estimate**, 0 unreadable.
- The 54 text rows are the national 2015 and 2024 values for all 27 figures.
- The other 4 text rows are from 4-2-1A: 北區 642.5 → 807.3 and 東區 428.9 → 503.6.

## Method

1. **Images.** Extracted the native chart images with `pdfimages` (150 ppi, 947–979 px wide). Helper scripts and images are in the scratchpad folder `amuD/`.
2. **Y axis.** For each chart I took the tick-label rows (the vertical centres of the label text), typed in the label values and fitted a linear pixel→value map. The maximum residual on the tick labels was ≤0.71 px. The bar baseline maps to the axis minimum within 1.5 px. Several axes do not start at 0, for example 350, 100, 150, 40, 8 and 2.5.
3. **Bar tops.** I took the row of the orange top outline across the bar width, then refined it to sub-pixel precision on the blue-channel minimum.
4. **Region markers.** I classified each pixel against prototype colours sampled from the chart:
   - 臺北 (85,133,182), light blue
   - 北 (192,92,50)
   - 中 (136,138,140)
   - 南 (12,12,10)
   - 高屏 (63,97,170), dark, saturated blue
   - 東 (92,148,62)

   Each marker was then located by matching a disc template at the year column. A marker counted as clean when its disc score was ≥33 of 37 pixels, or ≥28 and agreeing with the line geometry. That covers 1445 of 1620 region points.
5. **Hidden or partly hidden markers (175 points).** Excel draws the series in legend order, so 臺北 is underneath everything and 東 is on top. Most problem points are therefore 臺北 hidden under 高屏/北區, or 中區/北區 hidden under 南區/高屏區/東區. I resolved them as follows:
   - **L2 (54 points):** extrapolated the visible line segments from both neighbouring markers into the hidden column, and both sides agreed within 2 px.
   - **L1 (27 points):** a one-sided extrapolation agreed with an independent RANSAC line fit.
   - **M (94 points):** read by hand from 6–8× zooms with a pixel ruler, cross-checked against the extrapolation. Where a marker is fully covered, the value comes from line geometry and is uncertain by about ±1.5 px. The table below gives that in value units.

   Every chart was re-plotted with the final picks overlaid and checked by eye.
6. **Calibration offset.** Against the text values, the raw readings were consistently about 0.8 px too low, for both bars and markers. This is a constant bias from using the label centre as the tick position.
   - I estimated one global correction of **0.823 px** from the 14 national text endpoints of the charts where the text's 0.05 rounding is under 0.5 px (pages 84, 88, 90, 91, 92, 93, 102) plus the 4 regional text values on page 84. The residual SD after correction is 0.24 px.
   - The correction was applied to every reading.
7. **Rounding.**
   - Values are rounded to 0.1, except **4-2-12A (D01B)**, which is kept to **0.01**. Its values are 0.2–1.0 at 61 px per unit, and its source data are visibly not quantised to 0.1 (for example 東區 0.86, 0.83). 0.1 would collapse most regions into ties.
   - In 4-2-5C (J01E parenteral, 140 px per unit) and largely in 4-2-5B and 4-2-6C, the plotted points sit on exact 0.1 multiples. The source series there were evidently rounded to 0.1 before charting.

## Calibration residuals (chart estimate after offset minus text)

National endpoints, all 54:
- |residual| ≤ 0.05 for 49 of them.
- Largest: 4-2-1A 2015 +0.28 (620.0 text vs 620.28 chart), 4-2-4A +0.13/+0.15, 4-2-4C −0.13/+0.13. On those axes 0.15 is 0.3 px or less.
- On the charts with high pixel density (4-2-5C, 4-2-6C, 4-2-10A, 4-2-12A) the residuals are within the ±0.05 rounding of the printed text. For example, 4-2-10A 2015 reads 4.554 against text 4.6, which is consistent with 4.55 printed as 4.6.

Regional, 4-2-1A:

| region | year | text | chart | residual |
|---|---|---|---|---|
| 北區 | 2015 | 642.5 | 642.68 | +0.18 |
| 北區 | 2024 | 807.3 | 807.03 | −0.27 |
| 東區 | 2015 | 428.9 | 428.46 | −0.44 |
| 東區 | 2024 | 503.6 | 503.27 | −0.33 |

At 0.88 px per unit, these are all under 0.4 px.

**Expected accuracy:**
- Clean markers and bars: about ±0.3 px, which is ±0.35 units on 4-2-1A and ±0.02 or better on the small-scale charts.
- Hidden markers: about ±1.5 px. That is ±1.7 on 4-2-1A, ±0.3 on 4-2-3A, ±0.1 on most others and ±0.025 on 4-2-12A.

## Narrative and chart contradictions

- **J01 national 2015.** Block D text (p84) says **620.0**. Block C text (p57, 圖 4-1-1A) says **625.0**. The chart on p84 reads **620.3**; 625 would be 4.4 px higher and clearly off.
  - The CSV keeps 620.0 (text, as printed in this block).
  - The two blocks disagree. The p84 chart supports 620.0.
- **A07AA national 2024.** Block D text says 10.0 and block C text (p78) says 10.1. The chart reads 10.01. The CSV keeps 10.0 (text).
- **J01C parenteral (4-2-3C).** The narrative says the national value 「介於 107.9 至 117.4」 ("ranges between"). The chart and block C (「自 107.9 上升至 117.4」) show these are the 2015 and 2024 endpoints, and they are recorded as such. In fact the series dips to 106.5 in 2020, below the stated "range".
- **Highest/lowest statements.** Every statement in the narratives matches the chart readings:
  - All 2024 highest/lowest statements in the 27 narratives.
  - The 4-2-1A sequence: 南區 highest 2015–2019, 北區 2020, 臺北區 2021–2023, 北區 2024.
  - Near-ties:
    - 4-2-1A 2019: 南區 716.5 vs 北區 716.4, with 北 hidden under 南.
    - 4-2-3A 2024: 中區 184.8 vs 北區 184.5.
    - 4-2-8B 2024: 臺北區 = 北區 = 50.8. The 臺北 marker is fully hidden under 北, which matches the text 「以臺北區、北區最高」.
- Figure 4-2-7B is labelled 注射劑型 even though it is the "B" chart. It is recorded as `route=parenteral`.

## Sanity checks

- **National inside the regional range.** The national value lies within the min–max of the six regions for every figure and year: 270 of 270.
- **Oral + parenteral vs all routes, national series.**

  | subject | all − (oral + parenteral) per year |
  |---|---|
  | J01A | 0.0 |
  | J01C | within ±0.1 |
  | J01D | −0.3 to +0.2 |
  | J01E | 0.0 |
  | J01F | within ±0.1 |
  | J01M | within ±0.1 |
  | J02 | within ±0.1 |

  For regions the mean difference is ≤0.07 with a worst case of ±0.6 (J01D, axis 2–2.5 px per unit). The small remainder is expected: other dosage forms exist and readings are rounded.
- **J01G.** 4-2-7A (all) and 4-2-7B (parenteral) are nearly identical charts. all − parenteral is 0.0–0.1 for every point, which is consistent with no oral aminoglycosides.

## Bars with partly hidden tops

The top outline was largely covered by lines on these bars. The values were checked and accepted, or fixed by hand:
- 4-2-1A 2017: 643.8, only 3 px of the outline visible; consistent with the zoom.
- 4-2-3A 2021, 4-2-5A 2016, 4-2-7A 2020/2021, 4-2-7B 2021: readings consistent.
- 4-2-7B 2020: corrected by hand to the visible outline, 15.9, matching 7A (15.9).
- 4-2-12A 2018 (0.57) and **2023**: the automatic pick (0.70) had locked onto a line, so I re-read 2023 by hand from the orange outline at 0.64.

## Hidden or overlapping markers and how they were resolved

Codes: M = read by hand from the zoom, or line geometry for a fully hidden marker; L2 = two-sided line extrapolation; L1 = one-sided extrapolation plus a RANSAC fit. All other region points are clean markers.

- 4-2-1A: north 2019=716.4 (M); north 2020=714.1 (M); north 2021=715.8 (M); north 2022=718.8 (M); north 2023=761.8 (M); taipei 2016=656.4 (M); taipei 2020=709.5 (L1); taipei 2021=720.9 (M). The 臺北/北/南 markers overlap in 2019–2022, within 1–2 marker radii.
- 4-2-2A: central 2023=21.1 (L2); central 2024=26.9 (M); kaoping 2023=22.0 (M); north 2016=11.2 (L1); north 2017=11.7 (L1); north 2022=18.3 (L2); taipei 2017=15.6 (M)
- 4-2-2B: central 2017=8.7 (M); central 2021=14.5 (M); central 2022=13.9 (M); kaoping 2024=20.1 (M); north 2015=5.7 (M, under 東區); north 2016=7.6 (L2); north 2020=14.2 (L2); taipei 2018=12.3 (M, fully under 高屏); taipei 2019=14.5 (M)
- 4-2-2C: central 2018=2.9 (L2); north 2016=3.5 (L1); north 2017=3.9 (L1); north 2023=6.3 (L2); north 2024=8.1 (M, under 東/中); taipei 2016=4.5 (L2)
- 4-2-3A: central 2019=171.6 (L1); central 2021=166.1 (L2); north 2024=184.5 (L1); south 2023=169.3 (L2); taipei 2016=166.2 (L1); taipei 2018=169.1 (L2); taipei 2020=166.8 (L2); taipei 2022=162.7 (M); taipei 2023=170.4 (M)
- 4-2-3B: kaoping 2023=43.9 (M, under 東); north 2021=54.6 (M, under 中); north 2024=64.4 (L1, fully under 中); south 2015=49.2 (M); south 2016=52.1 (L2)
- 4-2-3C: north 2019=107.9 (L1); north 2024=120.1 (M); taipei 2017=106.3 (M); taipei 2018=107.9 (M, fully under 北/南); taipei 2019=112.1 (M); taipei 2021=105.2 (M); taipei 2022=104.4 (M)
- 4-2-4A: taipei 2015=276.6 (M, under 高屏); taipei 2017=288.3 (L2); taipei 2024=352.7 (M, under 北)
- 4-2-4B: central 2017=69.8 (L2); taipei 2020=88.4 (L2)
- 4-2-4C: north 2017=225.1 (M); north 2021=240.0 (L1); taipei 2022=241.4 (M, fully under 北); taipei 2023=251.4 (L1)
- 4-2-5A: north 2016=8.9 (L2); north 2018=9.9 (L2); north 2020=10.8 (L2); south 2020=9.9 (L2); taipei 2015=10.1 (M, under 高屏); taipei 2019=12.5 (M); taipei 2020=12.9 (M)
- 4-2-5B: kaoping 2020=9.0 (M); north 2020=8.7 (L2); south 2019=8.5 (L2); south 2023=8.7 (L2); taipei 2016=9.2 (L1); taipei 2017=9.1 (L1)
- 4-2-5C: kaoping 2017=1.2 (M); kaoping 2018=1.3 (M), both fully under 東; south 2016=1.1 (L1); south 2017=1.2 (L1); taipei 2020=2.2 (M, under 北)
- 4-2-6A: taipei 2022=21.9 (M); taipei 2024=25.5 (M)
- 4-2-6B: south 2024=17.1 (L1); taipei 2018=20.9 (M, under 中); taipei 2022=17.2 (L2)
- 4-2-6C: kaoping 2021=3.1 (M, under 東); taipei 2021=4.9 (L2)
- 4-2-7A: central 2019=15.8 (M); central 2020=15.9 (M); central 2021=15.4 (M); central 2022=13.9 (M), with 中區 under 高屏 2019–2022; north 2017=22.3 (L2); south 2024=11.6 (L1); taipei 2023=13.3 (L2)
- 4-2-7B: same pattern as 7A. central 2019=15.7, 2020=15.9, 2021=15.4, 2022=13.9 (M); north 2017=22.3 (L2); south 2024=11.6 (L1); taipei 2023=13.3 (L2)
- 4-2-8A: central 2019=70.6 (L2); south 2023=82.4 (L2); taipei 2015=76.8 (M); taipei 2018=89.3 (M, under 北); taipei 2023=95.9 (L2)
- 4-2-8B: central 2016=40.0 (L1); central 2017=40.3 (L1); central 2023=42.0 (L2); south 2017=45.8 (L2); taipei 2017=46.4 (M); taipei 2021=47.6 (M); taipei 2022=48.8 (M); taipei 2023=50.8 (M); taipei 2024=50.8 (M, fully under 北, ±0.15)
- 4-2-8C: central 2020=29.2 (L2); north 2016=40.0 (L1); south 2020=35.0 (L2); taipei 2017=38.4 (L2); taipei 2019=41.1 (M)
- 4-2-9A: central 2021=8.2 (L2); north 2016=4.4 (L2); north 2021=4.7 (L2); south 2017=8.8 (L2); south 2019=8.9 (L2)
- 4-2-10A: central 2016=4.2 (L2); central 2023=4.6 (L2); taipei 2022=5.3 (M)
- 4-2-11A: central 2016=17.5 (L2); central 2018=17.7 (L2); central 2023=22.4 (L2); central 2024=22.0 (M); north 2017=17.0 (L2); north 2018=17.8 (M); north 2019=19.0 (M); north 2020=20.4 (L1)
- 4-2-11B: central 2015=7.7 (L1); central 2024=9.6 (L1); kaoping 2019=8.1 (M); kaoping 2023=9.6 (M); north 2018=6.6 (L2); north 2023=9.8 (L2); taipei 2017=8.6 (L2); taipei 2019=9.7 (M); taipei 2020=10.5 (M, under 南)
- 4-2-11C: central 2022=12.8 (L2); central 2024=12.4 (L1); north 2015=9.4 (M, under 高屏); north 2016=9.8 (L1); north 2019=12.3 (L2); north 2022=14.9 (L2); taipei 2015=12.1 (M)
- **4-2-12A (D01B), the least certain figure.** 臺北, 高屏, 中區 and partly 北區 overlap in a 0.25–0.5 band, 4–6 px apart at 61 px per unit. I read them from a per-pixel colour map, separating 臺北 from 高屏 by green-channel level (light vs dark blue).
  - Readings: central 2015=0.45, 2016=0.32, 2018=0.34, 2019=0.34, 2020=0.37, 2022=0.47; north 2015=0.42, 2016=0.39, 2017=0.43, 2018=0.48, 2023=0.76, 2024=0.68; south 2017=0.47 (L2), 2022=0.76, 2023=0.75; taipei 2015=0.28, 2016=0.35, 2017=0.35, 2018=0.37, 2019=0.36, 2020=0.40, 2021=0.50, 2022=0.43, 2023=0.64, 2024=0.72. All are M except south 2017.
  - Treat 臺北 and 高屏 in 2015–2020 as ±0.03. North 2015 and 2016 are fully hidden: ±0.03.
  - The 東區 spike (1.40 → 3.15 → **7.46** in 2017 → 3.70 → 1.11) is real as drawn. It is the only reason the national 2017 bar (0.70) is above every other region.

Nothing was left unreadable.
