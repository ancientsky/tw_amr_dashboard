import { useMemo } from 'react';
import { PrecisionBadge } from '../../components/chart/badges';
import { ChartCard } from '../../components/chart/ChartCard';
import { colorMap, LEVEL_ORDER } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { Kpi } from '../../components/ui/Kpi';
import { useT } from '../../i18n';
import { KPI_FILTERS, correlationKpi, LEVEL_GEOS, PATIENT_DAYS, POPULATION, WHO_ACCESS_TARGET, kpi, round1, type KpiValue, type Point } from './amuData';
import { AWARE_COLORS, fmt1, useAmu } from './amuUi';
import s from './amu.module.css';

interface Tile {
  id: string;
  /** data-amu-official marker for the four printed 2024 values (national + 3 levels) */
  official?: string;
  label: string;
  caption: string;
  v: KpiValue;
  unit?: string;
  isShare?: boolean;
  accent?: string;
}

/**
 * KPI row. Always the latest year of each series — page filters (years, group, route…)
 * never change these numbers. The first four tiles are the report's printed 2024 inpatient
 * J01 densities (formerly the separate "official snapshot" table).
 */
export function AmuKpis({ link }: { link?: string }) {
  const t = useT();
  const ct = useChartTheme();
  const { env, status, geo, unit, source, reportUrl } = useAmu();
  const records = env?.records;

  const tiles = useMemo<Tile[]>(() => {
    if (!records) return [];
    const color = colorMap([...LEVEL_ORDER], ct.theme);
    const out: Tile[] = [];
    for (const g of ['all', ...LEVEL_GEOS]) {
      const v = kpi(records, KPI_FILTERS.inpatientJ01(g));
      if (v)
        out.push({
          id: `inpatient-${g}`,
          official: g,
          label: g === 'all' ? t('amu.kpi.inpatientNational') : geo(g),
          caption: t('amu.kpi.j01Caption', { unit: unit(PATIENT_DAYS) }),
          v,
          accent: color(g),
        });
    }
    const abx = kpi(records, KPI_FILTERS.abxPopulation);
    if (abx) out.push({ id: 'abx', label: t('amu.kpi.abx'), caption: t('amu.kpi.abxCaption', { unit: unit(POPULATION) }), v: abx });
    const access = kpi(records, KPI_FILTERS.accessShare);
    if (access)
      out.push({
        id: 'access',
        label: t('amu.kpi.access'),
        caption: t('amu.kpi.accessCaption', { target: WHO_ACCESS_TARGET }),
        v: access,
        isShare: true,
        accent: AWARE_COLORS[ct.theme].Access,
      });
    const carb = kpi(records, KPI_FILTERS.inpatientCarbapenems) ?? correlationKpi(env, 'CARBAPENEMS');
    if (carb) out.push({ id: 'carb', label: t('amu.kpi.carb'), caption: t('amu.kpi.carbCaption', { unit: unit(PATIENT_DAYS) }), v: carb });
    return out;
  }, [records, env, ct.theme, t, geo, unit]);

  const points: Point[] = tiles.flatMap((x) => [x.v.latest]);
  const nat = tiles.find((x) => x.official === 'all');
  const anchor = nat?.v.latest;
  const year = anchor?.year ?? tiles[0]?.v.latest.year;

  const rows = tiles.map((x) => ({
    [t('amu.col.indicator')]: x.label,
    [t('common.year')]: x.v.latest.year,
    [t('common.value')]: x.v.latest.value,
    [t('amu.col.unit')]: x.isShare ? '%' : x.caption,
    [t('amu.col.firstYear')]: x.v.first.year,
    [t('amu.col.firstValue')]: x.v.first.value,
    [t('amu.col.change')]: x.isShare
      ? round1(x.v.latest.value - x.v.first.value)
      : x.v.changePct === undefined
        ? null
        : round1(x.v.changePct),
    [t('amu.col.precision')]: t(`precision.${x.v.latest.precision}`),
    [t('amu.col.figure')]: x.v.latest.figure,
  }));

  return (
    <ChartCard
      id="amu-kpis"
      aliases={['amu-official']}
      title={t('amu.kpi.title')}
      subtitle={t('amu.kpi.subtitle', { year: year ?? '—' })}
      source={source(points)}
      dataset="antibiotic_use"
      status={status === 'ready' && !tiles.length ? 'empty' : status}
      tableRows={rows}
      fileName="twamr-amu-kpis"
      link={link}
      keyNumber={
        anchor ? { value: fmt1(anchor.value, t.locale), label: `${t('amu.kpi.inpatientNational')} · J01 · ${anchor.year}` } : undefined
      }
      toolbar={{ fullscreen: false }}
      height={190}
    >
      <div id="amu-official" className={s.kpiGridWide}>
        {tiles.map((x) => {
          const { latest, first, changePct } = x.v;
          const delta = x.isShare ? latest.value - first.value : changePct;
          return (
            <div key={x.id} data-amu-official={x.official} data-amu-kpi={x.id} className={s.kpiCell}>
              <Kpi
                label={x.label}
                value={latest.value}
                format={(v) => fmt1(v, t.locale)}
                unit={x.isShare ? '%' : undefined}
                delta={first.year !== latest.year ? delta : undefined}
                deltaUnit={x.isShare ? t('kpi.pp') : '%'}
                deltaLabel={t('amu.kpi.since', { year: first.year })}
                goodDirection={x.isShare ? 'up' : 'none'}
                trend={x.v.trend}
                accent={x.accent}
                badge={<PrecisionBadge precision={latest.precision} showExact />}
                caption={`${x.caption} · ${latest.year}`}
              />
            </div>
          );
        })}
      </div>
      {anchor && (
        <p className={s.kpiSource}>
          {reportUrl ? (
            <a href={`${reportUrl}#page=${anchor.pdfPage}`} target="_blank" rel="noreferrer">
              {t('amu.kpi.sourceLink', { page: anchor.pdfPage - 10, figure: anchor.figure })} ↗
            </a>
          ) : (
            t('amu.kpi.sourceLink', { page: anchor.pdfPage - 10, figure: anchor.figure })
          )}{' '}
          <span>{t('amu.kpi.filterNote')}</span>
        </p>
      )}
    </ChartCard>
  );
}
