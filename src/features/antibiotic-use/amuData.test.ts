import { describe, expect, it } from 'vitest';
import type { AmuEnvelope, AmuRecord } from '../../data/types';
import real from '../../../public/data/antibiotic_use.json';
import {
  KPI_FILTERS,
  OTHER_J01,
  accessByTier,
  awareShares,
  composition,
  correlationKpi,
  fitLine,
  inpatientByLevel,
  inpatientGeo,
  kpi,
  linearFit,
  otherJ01,
  populationGeo,
  regionMatrix,
  series,
  shareSums,
  subclassShares,
  toShares,
  topGroups,
} from './amuData';

const env = real as unknown as AmuEnvelope;
const R = env.records;

const rec = (p: Partial<AmuRecord>): AmuRecord => ({
  year: 2024,
  setting: 'inpatient',
  geoType: 'national',
  geo: 'all',
  route: 'all',
  subjectKind: 'atc_group',
  subject: 'J01',
  unit: 'DDD_per_1000_patient_days',
  value: 1,
  precision: 'chart_estimate',
  figure: '4-1-1A',
  pdfPage: 57,
  reportYear: 2024,
  ...p,
});

describe('series', () => {
  it('prefers text over chart_estimate for the same year', () => {
    const s = series([rec({ value: 10 }), rec({ value: 11, precision: 'text' })], {
      setting: 'inpatient',
      geoType: 'national',
      geo: 'all',
      subject: 'J01',
    });
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ value: 11, precision: 'text' });
  });
});

describe('official 2024 inpatient J01 values', () => {
  it('reads the four printed values exactly', () => {
    const v = (g: string) => kpi(R, KPI_FILTERS.inpatientJ01(g))?.latest;
    expect(v('all')).toMatchObject({ year: 2024, value: 749, precision: 'text', figure: '4-1-1A', pdfPage: 57 });
    expect(v('medical_center')?.value).toBe(966.3);
    expect(v('regional')?.value).toBe(791.2);
    expect(v('district')?.value).toBe(463.1);
  });
  it('change since 2015 uses the printed endpoints', () => {
    const k = kpi(R, KPI_FILTERS.inpatientJ01('all'))!;
    expect(k.first).toMatchObject({ year: 2015, value: 625 });
    expect(k.changePct).toBeCloseTo(19.84, 1);
  });
  it('level series never contain a summed national value', () => {
    const set = inpatientByLevel(R, 'J01', 'all');
    expect(Object.keys(set.byGeo).sort()).toEqual(['all', 'district', 'medical_center', 'regional']);
    expect(set.byGeo.all.at(-1)?.value).toBe(749);
  });
});

describe('derived other J01', () => {
  it('is total minus parts, clamped at 0, null when a part is missing', () => {
    expect(otherJ01(749, [33.5, 177.9, 338.8, 12.8, 24.1, 13.1, 86.3])).toBe(62.5);
    expect(otherJ01(10, [6, 6])).toBe(0);
    expect(otherJ01(10, [6, null])).toBeNull();
    expect(otherJ01(null, [1])).toBeNull();
  });
  it('inpatient national 2024 composition stacks to the printed J01 total', () => {
    const c = composition(R, inpatientGeo('all'));
    expect(c.totalSubject).toBe('J01');
    const i = c.years.indexOf(2024);
    const other = c.parts.find((p) => p.key === OTHER_J01);
    expect(other?.data[i]).toBe(62.5);
    const sum = c.parts.reduce((a, p) => a + (p.data[i] ?? 0), 0);
    expect(sum).toBeCloseTo(749, 5);
  });
  it('population basis uses ABX as total and includes A07AA/P01AB', () => {
    const c = composition(R, populationGeo('all'));
    expect(c.totalSubject).toBe('ABX');
    expect(c.parts.map((p) => p.key)).toContain('A07AA');
    expect(c.parts.map((p) => p.key)).toContain(OTHER_J01);
  });
});

describe('shares', () => {
  it('toShares sums to 100 against the printed total when other is included', () => {
    const s = toShares([[30, 20], [50, 30], [20, 0]], [100, 50]);
    expect(s.map((x) => x[0]).reduce((a, b) => a! + b!, 0)).toBeCloseTo(100);
    expect(s[0][1]).toBeCloseTo(40);
  });
  it('AWaRe shares sum to ~100 for every setting and year', () => {
    for (const st of ['all', 'inpatient', 'outpatient'] as const) {
      const set = awareShares(R, st);
      expect(set.cats.length).toBeGreaterThan(2);
      for (const sum of shareSums(set)) expect(Math.abs(sum - 100)).toBeLessThan(2.6);
    }
  });
  it('sub-class shares stay within their family and sum to ~100', () => {
    const pen = subclassShares(R, 'penicillin', 'all');
    expect(pen.cats.every((c) => c.key.startsWith('J01C'))).toBe(true);
    for (const sum of shareSums(pen)) expect(Math.abs(sum - 100)).toBeLessThan(2.6);
    const ceph = subclassShares(R, 'cephalosporin', 'all');
    expect(ceph.cats.every((c) => c.key.startsWith('J01D'))).toBe(true);
  });
  it('Access by tier includes clinics and the national value', () => {
    const t = accessByTier(R);
    expect(t.map((x) => x.geo)).toEqual(expect.arrayContaining(['all', 'clinic', 'medical_center']));
  });
});

describe('rankings and regions', () => {
  it('top-5 ranks 1..5 per year without aggregates', () => {
    const set = topGroups(R, 'outpatient')!;
    expect(set.unit).toBe('DDD_per_1000_inhabitants_day');
    for (let i = 0; i < set.years.length; i++) {
      const ranks = set.ranks.map((r) => r.rank[i]).filter((x) => x !== null).sort();
      expect(ranks).toEqual([1, 2, 3, 4, 5].slice(0, ranks.length));
    }
    expect(set.ranks.some((r) => ['ABX', 'J01', 'J02'].includes(r.key))).toBe(false);
  });
  it('region matrix has six regions plus the printed national row', () => {
    const m = regionMatrix(R, 'inpatient', 'J01');
    expect(m.rows[0].geo).toBe('all');
    expect(m.rows).toHaveLength(7);
    expect(m.unit).toBe('DDD_per_1000_patient_days');
  });
});

describe('correlation fit', () => {
  it('linearFit recovers an exact line', () => {
    const f = linearFit([
      { x: 1, y: 3 },
      { x: 2, y: 5 },
      { x: 4, y: 9 },
    ])!;
    expect(f.slope).toBeCloseTo(2);
    expect(f.intercept).toBeCloseTo(1);
    expect(f.r2).toBeCloseTo(1);
    expect(fitLine(f, 0, 10)).toEqual([
      [0, 1],
      [10, 21],
    ]);
  });
  it('OLS on the transcribed points is close to the printed fit', () => {
    for (const c of env.meta?.correlations ?? []) {
      const f = linearFit(c.points)!;
      expect(c.fit).toBeTruthy();
      expect(Math.abs(f.slope - c.fit!.slope) / Math.abs(c.fit!.slope)).toBeLessThan(0.2);
      expect(Math.abs(f.r2 - c.fit!.r2)).toBeLessThan(0.1);
    }
  });
  it('carbapenem KPI comes from the correlation x values', () => {
    const k = correlationKpi(env, 'CARBAPENEMS')!;
    expect(k.latest).toMatchObject({ year: 2024, value: 33, precision: 'text', figure: '2-5-1' });
  });
});
