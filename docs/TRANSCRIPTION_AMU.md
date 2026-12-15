# AMU report → CSV transcription contract

Source: `raw/臺灣抗生素使用量監視年報(2024年).pdf` — Taiwan CDC 《臺灣抗生素使用量監視年報》2024 edition
(published 2025-12, data years ROC 104–113 = **2015–2024**; CE = ROC + 1911). 132 PDF pages.
SHA-256 `b07954656b1df8237891b964c10a86d20b2d1c40b4dc084c838cc72d6de6db4f`.
Printed page N = PDF page N + 10 (printed 8 → PDF 18; printed 47 → PDF 57).

Working copies (do not commit): text dump `…/scratchpad/amu2024/report.txt` (pages split by `\f`, page index = PDF page),
150-dpi page renders `…/scratchpad/amu2024/pages/p-NNN.png` (NNN = PDF page), the PDF itself `…/scratchpad/amu2024/report.pdf`
(`pdfimages -png -f N -l N` extracts the native-resolution chart image, which is sharper than the render).
Scratchpad root: `/tmp/claude-0/-home-user-tw-amr-dashboard/fbab6fb9-557b-5809-8623-3dd640c28c67/scratchpad/`.

Charts are raster images **without data labels**. Every figure is preceded by narrative text that states exact values
(usually the 2015 and 2024 endpoints, sometimes others). Use those with `read_method=text`; read everything else from the
chart against the gridlines (`read_method=chart_estimate`), calibrating your pixel→value mapping on the text-stated points
(report the residuals in your notes). Never invent a value: unreadable → empty `value`, `read_method=unreadable`.

## Output 1 — `data/source/transcribed/2024/amu_<block>.csv` (one file per block A/B/C/D)

Exact header:
`report_year,data_year,figure,pdf_page,setting,geo_type,geo,route,subject_kind,subject,value,unit,read_method`

| column | values |
|---|---|
| report_year | `2024` |
| data_year | 2015–2024 (CE) |
| figure | as printed, normalised: `2-1-1`, `4-1-2A`, `3-1`, `5-10` … |
| pdf_page | PDF page index of the chart |
| setting | `all` (門住診) · `inpatient` (住院) · `outpatient` (門診) · `hospital_outpatient` (醫院門診) · `clinic` (西醫診所) · `dental_clinic` (牙醫診所) |
| geo_type | `national` · `tier` (院所層級: 醫學中心/區域醫院/地區醫院/診所, population denominator) · `level` (醫院層級, inpatient) · `region` |
| geo | `all` (全國) · `medical_center` · `regional` · `district` · `clinic` (診所) · `taipei` (臺北區) · `north` (北區) · `central` (中區) · `south` (南區) · `kaoping` (高屏區) · `east` (東區) |
| route | `all` (全部投藥途徑) · `oral` (口服劑型) · `parenteral` (注射劑型) · `other` (其他劑型, only if charted) |
| subject_kind | `atc_group` · `aware` · `subclass` |
| subject | atc_group: `ABX` (= J01+A07AA+P01AB, the report's "抗生素（J01 類、A07AA 類、P01AB 類）"), `J01`, `J01A`, `J01B`, `J01C`, `J01D`, `J01E`, `J01F`, `J01G`, `J01M`, `J01R`, `J01X`, `A07AA`, `P01AB`, `J02`, `D01B`, `ANTIFUNGAL` (= J02+D01B), `CARBAPENEMS` (J01DH02/03/04/51), `GLYCOPEPTIDES` (A07AA09/J01XA01/J01XA02). aware: `Access`, `Watch`, `Reserve`, `Other`, `Not recommended`. subclass: penicillins `J01CA`, `J01CE`, `J01CF`, `J01CR`; cephalosporins as printed in the legend of 圖 2-3-4…6 (e.g. `J01DB`, `J01DC`, `J01DD`, `J01DE`, `J01DI`) |
| value | number, no units/commas |
| unit | `DDD_per_1000_inhabitants_day` (DDD/千人口人日) · `DDD_per_1000_patient_days` (DDD/千住院人日) · `percent` |
| read_method | `text` · `chart_estimate` · `unreadable` |

Rules
- One row per data point. Stacked bars → one row per segment (do not add a separate total row unless the total is stated in text or drawn as its own series).
- Line charts with a 全國 bar + level/region lines → the bar is `geo=all`, each line its own `geo`.
- Ranking figures 圖 2-4-x (top-5 ATC groups as lines per setting) → `subject_kind=atc_group`, the group code, `geo_type=national`.
- Share charts (AWaRe, subclasses) → `unit=percent`, values 0–100 as drawn; segments of one bar should sum to ~100 (check it).
- Precision: densities to 0.1 (inpatient) / 0.01 (population DID below 10) / percent to 0.5 unless the axis allows finer. Text values keep their printed precision.
- Validate with Python before finishing: exact header, years 2015–2024, unit/subject vocab, no duplicate keys
  (data_year,figure,setting,geo_type,geo,route,subject_kind,subject), stacked shares sum 99–101.

## Output 2 (block A only) — `data/source/transcribed/2024/amu_correlation.csv`
`report_year,figure,pdf_page,data_year,x_subject,x_value,x_unit,y_phenotype,y_value,read_method`
(圖 2-5-1 CARBAPENEMS×CRAB, 2-5-2 CARBAPENEMS×CRE, 2-5-3 GLYCOPEPTIDES×VRE; data years 2016–2024; inpatient DID vs inpatient-isolate %R).
Points are unlabelled — match each point to a year using the separately transcribed yearly series when available
(the narrative gives the 2016 and 2024 endpoints) and say in notes how you matched them. Also record each figure's printed
fit (`y = a x + b`, `R²`) in `amu_correlation_fits.csv`: `figure,x_subject,y_phenotype,slope,intercept,r2`.

## Output 3 — `data/source/transcribed/2024/notes_amu_<block>.md`
Coverage (figures × rows), calibration residuals vs text values, every unreadable/ambiguous point, hidden/overlapping
markers and how you resolved them, any narrative/chart contradictions (keep the chart reading in the CSV, report the text).
