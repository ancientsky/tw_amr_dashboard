# Block A: transcription notes (AMU annual report 2024, chapter 貳, PDF pp. 18–45)

Outputs: `amu_A.csv` (1190 rows), `amu_correlation.csv` (27 rows), `amu_correlation_fits.csv` (3 rows).
Source images: the native chart rasters from `pdfimages -png -f N -l N` (one image per page). Pages 18, 19, 23, 27–29 and 31–36 are
palette-indexed with crisp edges. Pages 20–22, 24–26, 30 and 37–42 are CMYK JPEGs, so they are noisier. Helper scripts, crops and
overlays are in `scratchpad/amuA/work/`.

## Coverage

| figure | page | content | rows | text | chart_estimate | unreadable |
|---|---|---|---|---|---|---|
| 2-1-1 | 18 | ABX by ATC group, stacked (J01A…P01AB), all settings | 120 | 4 | 101 | 15 |
| 2-1-2 | 19 | ABX outpatient / inpatient, stacked (population DID) | 20 | 4 | 16 | 0 |
| 2-1-3 | 20 | ABX by region (national bar + 6 region lines) | 70 | 2 | 68 | 0 |
| 2-1-4 | 21 | ABX by tier (national bar + 4 tier lines) | 50 | 2 | 48 | 0 |
| 2-1-5 | 22 | ABX by route (oral / parenteral / other) | 30 | 4 | 16 | 10 |
| 2-1-6 | 23 | Antifungal outpatient / inpatient | 20 | 4 | 16 | 0 |
| 2-1-7 | 24 | Antifungal by region | 70 | 2 | 68 | 0 |
| 2-1-8 | 25 | Antifungal by tier | 50 | 2 | 48 | 0 |
| 2-1-9 | 26 | Antifungal by route | 30 | 2 | 18 | 10 |
| 2-2-1 | 27 | AWaRe shares, all settings | 50 | 6 | 44 | 0 |
| 2-2-2 | 28 | AWaRe shares, inpatient | 50 | 6 | 44 | 0 |
| 2-2-3 | 29 | AWaRe shares, outpatient | 50 | 6 | 36 | 8 |
| 2-2-4 | 30 | Access share by tier (lines) | 40 | 4 | 36 | 0 |
| 2-3-1/2/3 | 31–33 | Penicillin subclass shares, all / inpatient / outpatient | 120 | 20 | 89 | 11 |
| 2-3-4/5/6 | 34–36 | Cephalosporin subclass shares, all / inpatient / outpatient | 130 | 16 | 106 | 8 |
| 2-4-1/2/3/5/6/7 | 37–42 | Top-5 ATC group lines, by setting | 290 | 58 | 232 | 0 |
| **total** | | | **1190** | **142** | **986** | **62** |

- **There is no 圖 2-4-4.** The report's list of figures and its captions go straight from 2-4-3 to 2-4-5 (醫院門診). So 2-4-5 is
  hospital_outpatient, 2-4-6 is clinic and 2-4-7 is dental_clinic. 2-4-7 is a top-4 chart (J01C, J01D, J01F, J01A).
- 2-3-6 (cephalosporins, outpatient) has rows for J01DB, J01DC and J01DD only. No J01DE or J01DI pixels are drawn in any outpatient bar.
- Mapping. 2-1-2 and 2-1-6 split by setting (outpatient/inpatient), still in population DID. 2-1-3 and 2-1-7 use
  `geo_type=region`, and their 全國 bar is `national/all`. 2-1-4, 2-1-8 and 2-2-4 use `geo_type=tier`, and their 全國 bar is `national/all`
  (2-2-4 has no national series). 2-4-2 is in `DDD_per_1000_patient_days`. Every other density is `DDD_per_1000_inhabitants_day`.
- Rounding: DID below 10 to 0.01, DID of 10 or more to 0.1, inpatient DDD/1000 patient-days to 0.1, percent to 0.1 (1 px is
  0.15–0.25 percentage points on these axes). Text values keep the printed precision.

## Method and calibration

- **Stacked bars** (2-1-1, 2-1-2, 2-1-6, 2-2-x, 2-3-x). Each bar was profiled down its centre column and every run was classified to the
  nearest legend colour. Boundaries are run edges. Where segments are separated by a white border (2-1-1: 3 px, 2-1-2: 2 px), the
  boundary is the middle of the white gap. Zero is the centre of the x-axis line, and the scale comes from the y tick-label spacing. Share
  charts were normalised by the bar's own coloured height, so each share is its pixels divided by the bar's total pixels. AWaRe "Other" is
  hatched in two greys; both greys were merged into Other. The JPEG stacked charts (2-1-5, 2-1-9) used sub-pixel crossings of a colour
  feature.
- **Line charts** (2-1-4, 2-1-8, 2-2-4, 2-4-x). The marker centre is the middle of the vertical colour run in the year column, and the
  marker diameter D comes from unoccluded markers. A marker partly covered by a later series was located from its visible edge (edge ± D/2).
- **Label offset correction.** In these Excel renders the tick labels sit about 1.3–2 px above their gridline. For each line chart I
  took the mean residual against that chart's text-stated values and added it to every reading in the chart:
  2-4-1 +0.017, 2-4-2 +0.881, 2-4-3 +0.030, 2-4-5 +0.0035, 2-4-6 +0.0115, 2-4-7 +0.006, 2-2-4 +0.43 pp, 2-1-3 +0.034, 2-1-4 +0.056.
  The scatter y-axes were corrected the same way: CRAB +0.113, CRE +0.042, VRE +0.094. No correction was needed for 2-1-8 or the stacked
  charts.
- **Region charts** (2-1-3, 2-1-7). These are JPEGs with six lines. Taipei, south and east are similar blues, and east/south use `+` and
  `*` markers. Each point was read two ways: the centre of the marker run, from a nearest-colour profile of each year column, and the
  vertex position extrapolated from straight-line fits of each adjacent segment, 9–30 px to either side. The two agreed within about
  1 px nearly everywhere, and the reconciled values were checked on overlays.

**Residuals (text minus final chart reading, before the printed value replaced it):**
- Densities. 2-1-1: J01C −0.02 / +0.05, J01A −0.02 / +0.01. 2-1-2: −0.05, 0.00, +0.01, −0.01. 2-1-3 national: ±0.02.
  2-1-4 clinic: −0.04 / +0.02. 2-1-5: −0.02, −0.01, −0.04. 2-1-6: ≤0.006. 2-1-8: ≤0.002. 2-1-9: ≤0.004.
- Rankings after the offset. 2-4-1: |r| ≤ 0.06. 2-4-2: |r| ≤ 0.35 DDD/1000 pd. 2-4-3, 2-4-5, 2-4-6, 2-4-7: |r| ≤ 0.013.
- Shares. Almost all residuals are ≤ 0.5 pp, which is within the integer rounding of the text. The largest consistent ones are 2-2-2
  Reserve 2015 (text 1 vs chart 1.5), 2-3-6 J01DD 2024 (text 11 vs chart 11.6) and 2-3-4 J01DB 2024 (64 vs 63.5).
- The full residual list is printed by `work/build.py`. The flat 0.6 / 1.0 pins for 2-1-7 national are one-decimal roundings of the
  chart's 0.63 / 0.995.

## Contradictions and anomalies (chart readings kept in the CSV)

1. **2-1-1 and 2-4-1 (門住診 = all settings) look shifted one year left, and the last year is duplicated.**
   - In both charts the 112 and 113 bars/markers are pixel-identical.
   - The 2-1-1 bar totals at x-label Y equal the 2-1-2 / 2-1-3 national totals for Y+1:
     - 2-1-1 at 104…113: 15.60, 15.81, 16.57, 17.47, 16.15, 15.24, 16.75, 19.48, 21.19, 21.19.
     - 2-1-2 for 2015…2024: 15.04, 15.59, 15.82, 16.61, 17.46, 16.15, 15.27, 16.77, 19.48, 21.22.
   - 2-4-1 J01C has its COVID dip at 109 and its peak at 107. The outpatient J01C in 2-4-3 dips at 110 and peaks at 108. Inpatient J01C
     converted to population DID (about 0.6–0.7) added to outpatient J01C reproduces the 2-4-1 values only when it is shifted one year.
   - The narrative's "2015" figures for 2-1-1 and 2-4-1 (J01C 5.4, J01D 4.1, J01A 2.5, J01F 1.2, J01M 1.3) match the chart's first
     position, which is probably 2016 data.
   - The narrative's national total of **15.0 for 2015 contradicts the 2-1-1 first bar (15.6)**. It matches 2-1-2 and 2-1-3.
   - The CSV keeps the printed x-labels as `data_year`, as the contract requires. Consumers should treat 2-1-1 and 2-4-1 2015–2023 as
     suspect, probably one year late, and 2024 as a duplicate of the 2023 position. For this reason I did not add a 2-1-1 ABX total row
     despite the stated 15.0 / 21.2.
2. **2-3-2 (penicillins, inpatient), 2024 narrative vs chart.**
   - Text: J01CA 8, J01CF 16, J01CR 86. These sum to 110.5 with J01CE 0.5, so the text is internally inconsistent.
   - Chart 2024 bar: J01CA 7.3, J01CF 14.1, J01CR 78.1.
   - The text's J01CA and J01CF match the chart's **2023** bar (7.9 / 16.0). "86" is probably a typo for about 76, the 2023 J01CR of 75.5.
     The executive summary on p.121 repeats "住院 J01CA+CF 35%→24%", which also matches the 2023 bar (23.9) rather than 2024 (21.4).
   - The CSV keeps the chart readings for 2024 (chart_estimate). Only the consistent text values were used: 2015 values and J01CE 0.5.
3. **2-1-5, 2024.** The bar is clipped at the 20 DID axis maximum. The oral boundary is readable (19.2 = text). Parenteral 2024 is the
   text value 2.0 because the top is not drawn.
4. **2-3-3, 2024 J01CF.** The text says 1. Using it with the other text values (66 + 0.02 + 1 + 34) makes the bar sum 101.02, so I kept
   the chart value 0.8 for this one point. The bar now sums to 100.8.

## Unreadable, hidden or overlapping points

- **2-1-1 small segments.** J01B and J01G have no visible colour. Their height was taken from the extra width of the white gap where they
  sit, minus the standard 3 px border:
  - J01G: 2–3 px = 0.06–0.09 in all years.
  - J01B: 0.06 in 2016–2018 and 2023–2024. In the other years it is unreadable (under 1 px, below 0.03).
  - J01R is unreadable in every year (no extra gap).
  - J01X, A07AA and P01AB are only 4–6 px tall, so they are good to ±0.03.
- **Route "other"** (2-1-5, 2-1-9). It is a sub-pixel dark edge on top of the bars and is unreadable in all years. In 2-1-5 that edge is
  included in the parenteral reading, so add up to about 0.03.
- **AWaRe Reserve, outpatient (2-2-3).** It is sub-pixel (text: 0.02–0.05%). 2015 and 2024 use the text values. 2016–2023 are unreadable;
  a 1-px red line in 2022–2023 would overstate it as 0.15.
- **Thin subclass segments.** These are unreadable when no pixel is drawn:
  - J01CE in 2-3-1 (2016, 2021, 2024; 2024 is text 0.1).
  - J01CE in 2-3-3 (all years; 2015 and 2024 are text).
  - J01DI in 2-3-4 and 2-3-5 for 2015–2018.
  - Where these segments are drawn they are 1–3 px, ±0.15 pp.
- **Hidden line markers.** Where a value was taken from a covering marker it can be off by up to D/2.
  - 2-4-1 J01F 2017, 2018, 2019, 2021: partly under J01M and read from the visible edge. 2021 is almost fully hidden; it is the mean of the
    edge estimate (1.175) and the line extrapolation (1.204), giving 1.19.
  - 2-4-3 J01A 2021: fully under J01D, so it is set equal to J01D (2.94). The green line on both sides passes through the same y.
  - 2-4-3 J01A 2020: edge read.
  - 2-4-5 J01A 2016: fully under J01M, so it is set equal to J01M (0.46). J01A 2015 and 2017–2019 and J01F 2017–2019 are edge reads.
  - 2-4-7 J01A, all years: its markers sit just below J01F at 0.02–0.03 and were read from the visible lower edge (about ±0.003).
  - 2-1-3 north 2019–2020 (under kaoping) and 2021 (partly under kaoping): line extrapolation, 16.14 / 15.16 / 14.30 raw.
  - 2-1-3 central/east 2015–2018: overlapping, separated by line extrapolation.
  - 2-1-3 taipei 2023: hidden under the central marker. Set to about 20.5 (≈ central), which agrees with the text that central was
    highest in 2022–2023.
  - 2-1-3 taipei and central 2024: 22.53 vs 22.46 raw; both round to 22.5 (the text says Taipei was highest).
  - 2-1-7 taipei/central/east 2018 and central/east 2019 and 2023: overlapping, separated by line extrapolation.
- **Narrative ranking checks for 2-1-3, all satisfied by the readings.** Taipei highest in 2015–2019 and 2024. East highest in 2020–2021
  (east 17.12 vs taipei 17.05 in 2020, a close call). Central highest in 2022–2023. North lowest in 2015–2018 and 2021. Kaoping lowest in
  2019–2020 and 2022–2024.
- **Other narrative checks.** 2-1-7 2024: Taipei highest and Kaoping lowest. 2-2-4: regional and district each fall 11.3% (relative) from
  2015 to 2024 and clinics fall 0.6% (text: 0.8%).

## Correlation figures (2-5-1 … 2-5-3)

- **Reading.** All 9 points per figure were detected as colour blobs, with centroids mapped by linear fits to the x and y tick labels
  (tick residuals ≤ 0.03).
  - x needed no correction: residuals against the text endpoints were ≤ 0.04.
  - y was shifted by the mean text residual: CRAB +0.11, CRE +0.04, VRE +0.09. After that the 2016 and 2024 endpoints match the text
    within ±0.012.
- **Matching points to years.** The report has no yearly CARBAPENEMS or GLYCOPEPTIDES series in block A, or anywhere else in the text, so
  the points were matched as follows:
  - **2024:** the point at the text-stated endpoint (carbapenems 33.0 with CRAB 61.9 or CRE 11.6; glycopeptides 35.0 with VRE 26.5).
  - **2016:** the lowest-x point, which matches the stated 2016 values in all three figures.
  - **Carbapenems 2017–2023:** the remaining 8 points in ascending x, assuming carbapenem use rose every year from 2016 to 2023 and fell in
    2024 (2024's 33.0 is not the maximum).
  - **Cross-checks for that ordering.** CRAB and CRE share identical x values, so they pair one-to-one. With this order CRE rises
    monotonically (6.4→11.6), and CRAB peaks in 2022 and falls in 2023–2024. Both shapes match the national AMR-report trends already in
    `mdro_trends.csv` (CRE rising; CRAB peaking in 2022). Swapping 2022 and 2023 would make CRE non-monotonic.
  - **Glycopeptides:** ascending x for 2016–2024, with 2024 the maximum as stated. VRE then peaks in 2022 and declines, again matching the
    AMR trend.
  - **Uncertainty.** The year assignment of the interior points rests on these assumptions, not on printed labels.
- **Re-fits from the transcribed points agree with the printed fits:**
  - CRAB: y = 1.2413x + 23.284, R² 0.8950 (printed: 1.24x + 23.3, R² 0.8954).
  - CRE: y = 0.5596x − 8.018, R² 0.9214 (printed: 0.5591x − 8.0134, R² 0.9208).
  - VRE: y = 0.5602x + 9.896, R² 0.6452 (printed: 0.559x + 9.9221, R² 0.6443).
- `amu_correlation_fits.csv` stores the printed fits exactly.

## Validation (`work/validate.py`)

- The header is exact and all vocabularies are valid.
- `data_year` is within 2015–2024 (2016–2024 for the correlations).
- There are no duplicate keys `(data_year, figure, setting, geo_type, geo, route, subject_kind, subject)`.
- Every unreadable row has an empty `value`.
- All 90 share bars sum to between 99.5 and 100.8.
