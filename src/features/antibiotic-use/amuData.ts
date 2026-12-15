/**
 * Pure selectors for antibiotic_use.json (Taiwan CDC 臺灣抗生素使用量監視年報 2024, data 2015–2024).
 * No React. Every function tolerates missing blocks (the report is transcribed block by block),
 * returning empty arrays / undefined so cards can show an empty state or be omitted.
 *
 * Rules from docs/DATA.md: never add level/region rows to make a national value (the national
 * figure is printed separately); never mix `aware`/`subclass` percentages with densities.
 */
import type {
  AmuCorrelation,
  AmuEnvelope,
  AmuGeoType,
  AmuPrecision,
  AmuRecord,
  AmuRoute,
  AmuSetting,
  AmuUnit,
  AwareCategory,
} from '../../data/types';
import { inYearRange, type YearRange } from '../../data/select';

export const PATIENT_DAYS: AmuUnit = 'DDD_per_1000_patient_days';
export const POPULATION: AmuUnit = 'DDD_per_1000_inhabitants_day';
export const PERCENT: AmuUnit = 'percent';

export const LEVEL_GEOS = ['medical_center', 'regional', 'district'] as const;
export const TIER_GEOS = ['medical_center', 'regional', 'district', 'clinic'] as const;
export const REGION_GEOS = ['taipei', 'north', 'central', 'south', 'kaoping', 'east'] as const;
export const ROUTES: readonly AmuRoute[] = ['all', 'oral', 'parenteral'];

/** J01 sub-groups charted in the inpatient composition (report figures 4-1-2…4-1-8). */
export const J01_CHARTED = ['J01A', 'J01C', 'J01D', 'J01E', 'J01F', 'J01G', 'J01M'] as const;
/** Antibacterials outside J01 and antifungals — never stacked with J01. */
export const NON_J01 = ['A07AA', 'P01AB', 'J02', 'D01B'] as const;
export const OTHER_J01 = 'OTHER_J01';
/** Aggregates that are never ranked against their own components. */
export const AGGREGATES = new Set(['ABX', 'J01', 'ANTIFUNGAL', 'CARBAPENEMS', 'GLYCOPEPTIDES']);
export const ANTIFUNGALS = new Set(['J02', 'D01B', 'ANTIFUNGAL']);

export const RANK_SETTINGS: readonly AmuSetting[] = ['all', 'outpatient', 'inpatient', 'hospital_outpatient', 'clinic', 'dental_clinic'];
export const AWARE_ORDER: readonly AwareCategory[] = ['Access', 'Watch', 'Reserve', 'Not recommended', 'Other'];
export const WHO_ACCESS_TARGET = 70;
export const PENICILLIN_SUBCLASSES = ['J01CA', 'J01CE', 'J01CF', 'J01CR'] as const;
export const CEPHALOSPORIN_SUBCLASSES = ['J01DB', 'J01DC', 'J01DD', 'J01DE', 'J01DI'] as const;
export type SubclassFamily = 'penicillin' | 'cephalosporin';

export interface Point {
  year: number;
  value: number;
  precision: AmuPrecision;
  figure: string;
  pdfPage: number;
}

export interface SeriesFilter {
  setting: AmuSetting;
  geoType: AmuGeoType;
  geo: string;
  route?: AmuRoute;
  subject: string;
  unit?: AmuUnit;
  subjectKind?: AmuRecord['subjectKind'];
}

const PREC_RANK: Record<AmuPrecision, number> = { text: 0, chart_estimate: 1 };

function matches(r: AmuRecord, f: SeriesFilter): boolean {
  return (
    r.setting === f.setting &&
    r.geoType === f.geoType &&
    r.geo === f.geo &&
    r.route === (f.route ?? 'all') &&
    r.subject === f.subject &&
    (f.unit === undefined || r.unit === f.unit) &&
    (f.subjectKind === undefined || r.subjectKind === f.subjectKind)
  );
}

/** One series, one point per year (text beats chart_estimate, then newest report), sorted by year. */
export function series(records: readonly AmuRecord[], f: SeriesFilter, years?: YearRange): Point[] {
  const by = new Map<number, AmuRecord>();
  for (const r of records) {
    if (!matches(r, f) || !inYearRange(r.year, years)) continue;
    const cur = by.get(r.year);
    if (
      !cur ||
      PREC_RANK[r.precision] < PREC_RANK[cur.precision] ||
      (PREC_RANK[r.precision] === PREC_RANK[cur.precision] && r.reportYear > cur.reportYear)
    )
      by.set(r.year, r);
  }
  return [...by.values()]
    .sort((a, b) => a.year - b.year)
    .map((r) => ({ year: r.year, value: r.value, precision: r.precision, figure: r.figure, pdfPage: r.pdfPage }));
}

export function hasRows(records: readonly AmuRecord[], pred: (r: AmuRecord) => boolean): boolean {
  return records.some(pred);
}

/** Sorted distinct years in a list of point series. */
export function unionYears(list: readonly (readonly Point[])[]): number[] {
  return [...new Set(list.flatMap((s) => s.map((p) => p.year)))].sort((a, b) => a - b);
}

/** Values aligned to `years` (null where the series has no point). */
export function align(points: readonly Point[], years: readonly number[]): (number | null)[] {
  const m = new Map(points.map((p) => [p.year, p.value]));
  return years.map((y) => m.get(y) ?? null);
}

/** Distinct figure numbers in natural order (4-1-2A < 4-1-10A). */
export function figuresOf(points: readonly { figure?: string }[]): string[] {
  const set = [...new Set(points.map((p) => p.figure).filter((f): f is string => Boolean(f)))];
  return set.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/* ---------------- inpatient density by hospital level ---------------- */

export interface LevelSet {
  years: number[];
  /** geo → points; `all` is the nationwide value printed in the report */
  byGeo: Record<string, Point[]>;
}

export function inpatientByLevel(
  records: readonly AmuRecord[],
  subject: string,
  route: AmuRoute,
  years?: YearRange,
): LevelSet {
  const byGeo: Record<string, Point[]> = {};
  const nat = series(records, { setting: 'inpatient', geoType: 'national', geo: 'all', route, subject, unit: PATIENT_DAYS }, years);
  if (nat.length) byGeo.all = nat;
  for (const g of LEVEL_GEOS) {
    const s = series(records, { setting: 'inpatient', geoType: 'level', geo: g, route, subject, unit: PATIENT_DAYS }, years);
    if (s.length) byGeo[g] = s;
  }
  return { years: unionYears(Object.values(byGeo)), byGeo };
}

/** ATC groups that have inpatient (patient-day) rows, in dim order when given. */
export function inpatientSubjects(records: readonly AmuRecord[], order?: readonly string[]): string[] {
  const set = new Set(
    records.filter((r) => r.setting === 'inpatient' && r.unit === PATIENT_DAYS && r.subjectKind === 'atc_group').map((r) => r.subject),
  );
  const list = [...set];
  const idx = (c: string) => {
    const i = order?.indexOf(c) ?? -1;
    return i < 0 ? 999 : i;
  };
  return list.sort((a, b) => idx(a) - idx(b) || a.localeCompare(b));
}

/** Routes that exist for one inpatient subject. */
export function routesFor(records: readonly AmuRecord[], subject: string): AmuRoute[] {
  const set = new Set(
    records.filter((r) => r.setting === 'inpatient' && r.unit === PATIENT_DAYS && r.subject === subject).map((r) => r.route),
  );
  return ROUTES.filter((r) => set.has(r));
}

/* ---------------- composition: J01 sub-groups + derived "other J01" ---------------- */

export interface Composition {
  years: number[];
  /** J01 sub-group code (or OTHER_J01) → values aligned to years */
  parts: { key: string; data: (number | null)[]; points: Point[] }[];
  /** printed J01 total aligned to years (null when not printed) */
  total: (number | null)[];
  totalPoints: Point[];
  /** J01 (inpatient) or ABX (population basis) */
  totalSubject: string;
}

export interface GeoRef {
  setting: AmuSetting;
  geoType: AmuGeoType;
  geo: string;
  unit: AmuUnit;
}

export const populationGeo = (geo = 'all'): GeoRef => ({
  setting: 'all',
  geoType: geo === 'all' ? 'national' : 'region',
  geo,
  unit: POPULATION,
});

export const inpatientGeo = (geo: string): GeoRef => ({
  setting: 'inpatient',
  geoType: geo === 'all' ? 'national' : (REGION_GEOS as readonly string[]).includes(geo) ? 'region' : 'level',
  geo,
  unit: PATIENT_DAYS,
});

/**
 * Derived "other J01" (J01B, J01R, J01X …) = printed J01 − Σ charted J01 sub-groups.
 * Defined only for years where J01 and every charted sub-group are present; clamped at 0
 * (chart-read sub-groups can overshoot the printed total by rounding).
 */
export function otherJ01(total: number | null | undefined, parts: readonly (number | null | undefined)[]): number | null {
  if (total === null || total === undefined || parts.some((p) => p === null || p === undefined)) return null;
  const sum = parts.reduce<number>((a, b) => a + (b as number), 0);
  return Math.max(0, round1(total - sum));
}

/**
 * Stack of J01 sub-groups + derived "other J01". Total = printed J01 when the ref has it
 * (inpatient), else the printed ABX aggregate (population basis: ABX = J01 + A07AA + P01AB,
 * so A07AA and P01AB join the stack).
 */
export function composition(records: readonly AmuRecord[], ref: GeoRef, years?: YearRange): Composition {
  const base = { setting: ref.setting, geoType: ref.geoType, geo: ref.geo, unit: ref.unit, route: 'all' as AmuRoute };
  let totalSubject = 'J01';
  let totalPoints = series(records, { ...base, subject: 'J01' }, years);
  let keys: string[] = [...J01_CHARTED];
  if (!totalPoints.length) {
    const abx = series(records, { ...base, subject: 'ABX' }, years);
    if (abx.length) {
      totalSubject = 'ABX';
      totalPoints = abx;
      keys = [...J01_CHARTED, 'A07AA', 'P01AB'];
    }
  }
  const groupPts = keys.map((g) => ({ key: g, points: series(records, { ...base, subject: g }, years) }));
  const present = groupPts.filter((g) => g.points.length);
  const ys = unionYears([...present.map((g) => g.points), totalPoints]);
  const parts = present.map((g) => ({ key: g.key, points: g.points, data: align(g.points, ys) }));
  const total = align(totalPoints, ys);
  if (present.length === keys.length && totalPoints.length) {
    const data = ys.map((_, i) => otherJ01(total[i], parts.map((p) => p.data[i])));
    if (data.some((v) => v !== null)) parts.splice(J01_CHARTED.length, 0, { key: OTHER_J01, points: [], data });
  }
  return { years: ys, parts, total, totalPoints, totalSubject };
}

/**
 * 100 % shares per year. Denominator = printed total when given (then the derived "other"
 * part makes the shares sum to 100), else the sum of the parts.
 */
export function toShares(
  parts: readonly (readonly (number | null)[])[],
  total?: readonly (number | null)[],
): (number | null)[][] {
  const n = parts[0]?.length ?? 0;
  const out = parts.map(() => new Array<number | null>(n).fill(null));
  for (let i = 0; i < n; i++) {
    const sum = parts.reduce((a, p) => a + (p[i] ?? 0), 0);
    const den = total?.[i] ?? sum;
    if (!den) continue;
    parts.forEach((p, k) => {
      out[k][i] = p[i] === null ? null : ((p[i] as number) / den) * 100;
    });
  }
  return out;
}

/* ---------------- shares (AWaRe, sub-classes) ---------------- */

export interface ShareSet {
  years: number[];
  cats: { key: string; data: (number | null)[]; points: Point[] }[];
}

function shareSet(
  records: readonly AmuRecord[],
  kind: AmuRecord['subjectKind'],
  keys: readonly string[],
  setting: AmuSetting,
  geoType: AmuGeoType = 'national',
  geo = 'all',
  years?: YearRange,
): ShareSet {
  const extra = [
    ...new Set(
      records
        .filter((r) => r.subjectKind === kind && r.setting === setting && r.geoType === geoType && r.geo === geo && !keys.includes(r.subject))
        .map((r) => r.subject),
    ),
  ].sort();
  const all = [...keys, ...extra];
  const list = all
    .map((k) => ({ key: k, points: series(records, { setting, geoType, geo, route: 'all', subject: k, unit: PERCENT, subjectKind: kind }, years) }))
    .filter((c) => c.points.length);
  const ys = unionYears(list.map((c) => c.points));
  return { years: ys, cats: list.map((c) => ({ ...c, data: align(c.points, ys) })) };
}

export function awareShares(records: readonly AmuRecord[], setting: AmuSetting, years?: YearRange): ShareSet {
  return shareSet(records, 'aware', AWARE_ORDER, setting, 'national', 'all', years);
}

/** Sum of the share categories per year (should be ≈100; used by tests and as a QA hint). */
export function shareSums(set: ShareSet): number[] {
  return set.years.map((_, i) => round1(set.cats.reduce((a, c) => a + (c.data[i] ?? 0), 0)));
}

export interface TierAccess {
  geo: string;
  geoType: AmuGeoType;
  year: number;
  value: number;
  precision: AmuPrecision;
  figure: string;
}

/** Access share (%) per healthcare tier (+ national) in the latest year with data (≤ years end). */
export function accessByTier(records: readonly AmuRecord[], years?: YearRange): TierAccess[] {
  const out: TierAccess[] = [];
  const geos: [AmuGeoType, string][] = [['national', 'all'], ...TIER_GEOS.map((g) => ['tier', g] as [AmuGeoType, string])];
  for (const [geoType, geo] of geos) {
    const s = series(records, { setting: 'all', geoType, geo, route: 'all', subject: 'Access', unit: PERCENT, subjectKind: 'aware' }, years);
    const last = s[s.length - 1];
    if (last) out.push({ geo, geoType, year: last.year, value: last.value, precision: last.precision, figure: last.figure });
  }
  // a national Access share without any tier is shown by the AWaRe chart, not here
  return out.some((x) => x.geoType === 'tier') ? out : [];
}

export function subclassShares(
  records: readonly AmuRecord[],
  family: SubclassFamily,
  setting: AmuSetting,
  years?: YearRange,
): ShareSet {
  const keys = family === 'penicillin' ? PENICILLIN_SUBCLASSES : CEPHALOSPORIN_SUBCLASSES;
  const prefix = family === 'penicillin' ? 'J01C' : 'J01D';
  const set = shareSet(records, 'subclass', keys, setting, 'national', 'all', years);
  return { years: set.years, cats: set.cats.filter((c) => c.key.startsWith(prefix)) };
}

export function settingsWith(records: readonly AmuRecord[], pred: (r: AmuRecord) => boolean): AmuSetting[] {
  const order: AmuSetting[] = ['all', 'outpatient', 'inpatient', 'hospital_outpatient', 'clinic', 'dental_clinic'];
  const set = new Set(records.filter(pred).map((r) => r.setting));
  return order.filter((s) => set.has(s));
}

/* ---------------- top-5 rankings ---------------- */

export interface RankSet {
  setting: AmuSetting;
  unit: AmuUnit;
  years: number[];
  /** subject → rank per year (1–5, null outside the top 5 or missing) */
  ranks: { key: string; rank: (number | null)[]; value: (number | null)[] }[];
  figures: string[];
  points: Point[];
}

/**
 * Top-N ATC groups per year for one setting, ranked on the transcribed group densities
 * (national, all routes; aggregates and antifungals excluded). The unit follows the report's
 * ranking figure (圖 2-4-x) when one is present for the setting.
 */
export function topGroups(records: readonly AmuRecord[], setting: AmuSetting, n = 5, years?: YearRange): RankSet | null {
  const base = records.filter(
    (r) =>
      r.setting === setting &&
      r.geoType === 'national' &&
      r.geo === 'all' &&
      r.route === 'all' &&
      r.subjectKind === 'atc_group' &&
      !AGGREGATES.has(r.subject) &&
      !ANTIFUNGALS.has(r.subject) &&
      inYearRange(r.year, years),
  );
  const ranking = base.find((r) => r.figure.startsWith('2-4'));
  const unit: AmuUnit = ranking?.unit ?? (setting === 'inpatient' ? PATIENT_DAYS : POPULATION);
  const rows = base.filter((r) => r.unit === unit);
  const subjects = [...new Set(rows.map((r) => r.subject))];
  if (subjects.length < 2) return null;
  const per = subjects.map((s) => ({
    key: s,
    points: series(records, { setting, geoType: 'national', geo: 'all', route: 'all', subject: s, unit }, years),
  }));
  const ys = unionYears(per.map((p) => p.points));
  const values = per.map((p) => ({ key: p.key, value: align(p.points, ys) }));
  const rankArr = values.map(() => new Array<number | null>(ys.length).fill(null));
  ys.forEach((_, i) => {
    const order = values
      .map((v, k) => ({ k, v: v.value[i] }))
      .filter((x): x is { k: number; v: number } => x.v !== null)
      .sort((a, b) => b.v - a.v);
    order.slice(0, n).forEach((x, r) => (rankArr[x.k][i] = r + 1));
  });
  const ranks = values
    .map((v, k) => ({ key: v.key, rank: rankArr[k], value: v.value }))
    .filter((r) => r.rank.some((x) => x !== null))
    .sort((a, b) => (a.rank[a.rank.length - 1] ?? 99) - (b.rank[b.rank.length - 1] ?? 99));
  const points = per.flatMap((p) => p.points);
  return { setting, unit, years: ys, ranks, figures: figuresOf(points), points };
}

/* ---------------- regions ---------------- */

export interface RegionMatrix {
  years: number[];
  /** rows in REGION_GEOS order, plus `all` (national) first when printed */
  rows: { geo: string; data: (number | null)[]; points: Point[] }[];
  unit: AmuUnit;
}

export function regionRoutes(records: readonly AmuRecord[], setting: AmuSetting, subject: string): AmuRoute[] {
  const set = new Set(records.filter((r) => r.geoType === 'region' && r.setting === setting && r.subject === subject).map((r) => r.route));
  return ROUTES.filter((r) => set.has(r));
}

export function regionMatrix(
  records: readonly AmuRecord[],
  setting: AmuSetting,
  subject: string,
  route: AmuRoute = 'all',
  years?: YearRange,
): RegionMatrix {
  const unit = setting === 'inpatient' ? PATIENT_DAYS : POPULATION;
  const regions = REGION_GEOS.map((g) => ({
    geo: g as string,
    points: series(records, { setting, geoType: 'region', geo: g, route, subject, unit }, years),
  })).filter((r) => r.points.length);
  if (!regions.length) return { years: [], rows: [], unit };
  const nat = series(records, { setting, geoType: 'national', geo: 'all', route, subject, unit }, years);
  const list = nat.length ? [{ geo: 'all', points: nat }, ...regions] : regions;
  const ys = unionYears(list.map((r) => r.points));
  return { years: ys, rows: list.map((r) => ({ ...r, data: align(r.points, ys) })), unit };
}

export function regionSubjects(records: readonly AmuRecord[], setting: AmuSetting): string[] {
  return [...new Set(records.filter((r) => r.geoType === 'region' && r.setting === setting && r.subjectKind === 'atc_group').map((r) => r.subject))];
}

/* ---------------- correlations ---------------- */

export interface Fit {
  slope: number;
  intercept: number;
  r2: number;
}

/** Ordinary least squares y = a·x + b with R² (for checking the printed fit). */
export function linearFit(points: readonly { x: number; y: number }[]): Fit | undefined {
  const n = points.length;
  if (n < 2) return undefined;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const my = points.reduce((a, p) => a + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (sxx === 0) return undefined;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, intercept, r2 };
}

/** Two endpoints of a fit line across [x0, x1]. */
export function fitLine(fit: Fit, x0: number, x1: number): [[number, number], [number, number]] {
  return [
    [x0, fit.slope * x0 + fit.intercept],
    [x1, fit.slope * x1 + fit.intercept],
  ];
}

export function correlationsOf(env: AmuEnvelope | null | undefined): AmuCorrelation[] {
  return (env?.meta?.correlations ?? []).filter((c) => c.points?.length);
}

/* ---------------- KPIs ---------------- */

export interface KpiValue {
  latest: Point;
  first: Point;
  /** % change latest vs first year */
  changePct?: number;
  trend: number[];
  points: Point[];
}

export function kpi(records: readonly AmuRecord[], f: SeriesFilter): KpiValue | undefined {
  const pts = series(records, f);
  if (!pts.length) return undefined;
  const first = pts[0];
  const latest = pts[pts.length - 1];
  return {
    first,
    latest,
    changePct: first.year !== latest.year && first.value ? ((latest.value - first.value) / first.value) * 100 : undefined,
    trend: pts.map((p) => p.value),
    points: pts,
  };
}

export const KPI_FILTERS = {
  inpatientJ01: (geo: string): SeriesFilter => ({
    setting: 'inpatient',
    geoType: geo === 'all' ? 'national' : 'level',
    geo,
    route: 'all',
    subject: 'J01',
    unit: PATIENT_DAYS,
  }),
  abxPopulation: { setting: 'all', geoType: 'national', geo: 'all', route: 'all', subject: 'ABX', unit: POPULATION } as SeriesFilter,
  accessShare: { setting: 'all', geoType: 'national', geo: 'all', route: 'all', subject: 'Access', unit: PERCENT, subjectKind: 'aware' } as SeriesFilter,
  inpatientCarbapenems: {
    setting: 'inpatient',
    geoType: 'national',
    geo: 'all',
    route: 'all',
    subject: 'CARBAPENEMS',
    unit: PATIENT_DAYS,
  } as SeriesFilter,
};

/** KPI from a correlation figure's x values (inpatient carbapenem / glycopeptide density, 圖 2-5-x). */
export function correlationKpi(env: AmuEnvelope | null | undefined, xSubject: string): KpiValue | undefined {
  const c = correlationsOf(env).find((x) => x.xSubject === xSubject);
  if (!c) return undefined;
  const pts: Point[] = c.points
    .slice()
    .sort((a, b) => a.year - b.year)
    .map((p) => ({ year: p.year, value: p.x, precision: p.precision, figure: c.figure, pdfPage: c.pdfPage }));
  const first = pts[0];
  const latest = pts[pts.length - 1];
  return {
    first,
    latest,
    changePct: first.year !== latest.year && first.value ? ((latest.value - first.value) / first.value) * 100 : undefined,
    trend: pts.map((p) => p.value),
    points: pts,
  };
}

/* ---------------- population density: settings, healthcare tiers, routes ---------------- */

export interface PopulationSet {
  /** outpatient / inpatient split + all settings (national) */
  settings: Record<string, Point[]>;
  /** healthcare tier (incl. clinics) + national */
  tiers: Record<string, Point[]>;
  /** oral / parenteral (national, all settings) */
  routes: Record<string, Point[]>;
}

export function populationSet(records: readonly AmuRecord[], subject: string, years?: YearRange): PopulationSet {
  const pick = (setting: AmuSetting, geoType: AmuGeoType, geo: string, route: AmuRoute = 'all') =>
    series(records, { setting, geoType, geo, route, subject, unit: POPULATION }, years);
  const keep = (o: Record<string, Point[]>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.length));
  const all = pick('all', 'national', 'all');
  return {
    settings: keep({ all, outpatient: pick('outpatient', 'national', 'all'), inpatient: pick('inpatient', 'national', 'all') }),
    tiers: keep({ all, ...Object.fromEntries(TIER_GEOS.map((g) => [g, pick('all', 'tier', g)])) }),
    routes: keep({ oral: pick('all', 'national', 'all', 'oral'), parenteral: pick('all', 'national', 'all', 'parenteral') }),
  };
}

/** Subjects with tier rows on the population basis (ABX, ANTIFUNGAL). */
export function populationSubjects(records: readonly AmuRecord[]): string[] {
  const set = new Set(records.filter((r) => r.geoType === 'tier' && r.unit === POPULATION).map((r) => r.subject));
  return ['ABX', 'ANTIFUNGAL', ...[...set].filter((x) => x !== 'ABX' && x !== 'ANTIFUNGAL').sort()].filter((x) => set.has(x));
}

/* ---------------- section availability (blocks A/B/D land later) ---------------- */

export interface Availability {
  levels: boolean;
  composition: boolean;
  regions: boolean;
  aware: boolean;
  accessTier: boolean;
  subclass: boolean;
  top5: boolean;
  correlation: boolean;
  population: boolean;
  populationComposition: boolean;
}

export function availability(env: AmuEnvelope | null | undefined): Availability {
  const r = env?.records ?? [];
  return {
    levels: r.some((x) => x.geoType === 'level' && x.unit === PATIENT_DAYS),
    composition: r.some((x) => x.setting === 'inpatient' && x.subject === 'J01'),
    regions: r.some((x) => x.geoType === 'region'),
    aware: r.some((x) => x.subjectKind === 'aware' && x.geoType === 'national'),
    accessTier: r.some((x) => x.subjectKind === 'aware' && x.geoType === 'tier'),
    subclass: r.some((x) => x.subjectKind === 'subclass'),
    top5: RANK_SETTINGS.some((s) => (topGroups(r, s)?.ranks.length ?? 0) > 0),
    correlation: correlationsOf(env).length > 0,
    population: r.some((x) => x.geoType === 'tier' && x.unit === POPULATION),
    populationComposition: r.some((x) => x.setting === 'all' && x.geoType === 'national' && x.subject === 'J01C' && x.unit === POPULATION),
  };
}
