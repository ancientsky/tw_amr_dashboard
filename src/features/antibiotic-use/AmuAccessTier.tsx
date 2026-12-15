import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { fmtPct } from '../../data/format';
import type { AmuGeoType } from '../../data/types';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { PERCENT, TIER_GEOS, WHO_ACCESS_TARGET, align, series, unionYears } from './amuData';
import { geoColor, useAmu } from './amuUi';

const GEOS: [AmuGeoType, string][] = [['national', 'all'], ...TIER_GEOS.map((g) => ['tier', g] as [AmuGeoType, string])];

/** Access share of all-setting use per healthcare tier (incl. clinics) over time vs the WHO ≥70 % target. */
export function AmuAccessTier({ years, link }: { years?: YearRange; link?: string }) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, geo, aware, source } = useAmu();

  const model = useMemo(() => {
    if (!env) return null;
    const list = GEOS.map(([geoType, g]) => ({
      geo: g,
      points: series(env.records, { setting: 'all', geoType, geo: g, route: 'all', subject: 'Access', unit: PERCENT, subjectKind: 'aware' }, years),
    })).filter((x) => x.points.length);
    if (!list.some((x) => x.geo !== 'all')) return { list: [], years: [] };
    const ys = unionYears(list.map((x) => x.points));
    return { list: list.map((x) => ({ ...x, data: align(x.points, ys) })), years: ys };
  }, [env, years]);

  const height = narrow ? 320 : 360;
  const option = useMemo<EChartsOption>(() => {
    if (!model?.list.length) return {};
    const tok = ct.tokens;
    const color = (g: string) => geoColor(g, ct.theme);
    const vals = model.list.flatMap((x) => x.data).filter((v): v is number => v !== null);
    const min = Math.max(0, Math.floor((Math.min(...vals, WHO_ACCESS_TARGET) - 5) / 10) * 10);
    return {
      grid: { left: 4, right: narrow ? 12 : 130, top: narrow ? 96 : 48, bottom: 4, containLabel: true },
      legend: { top: 0, left: 0 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (ps: unknown) => {
          const i = (ps as { dataIndex: number }[])[0]?.dataIndex ?? -1;
          if (i < 0) return '';
          const rows = model.list.filter((x) => x.data[i] !== null).sort((a, b) => (b.data[i] ?? 0) - (a.data[i] ?? 0));
          return (
            tipTitle(`${model.years[i]} · ${aware('Access')}`) +
            rows.map((x) => tipRow(color(x.geo), geo(x.geo), fmtPct(x.data[i], t.locale), x.geo === 'all')).join('') +
            tipNote(t('amu.tier.note', { target: WHO_ACCESS_TARGET }))
          );
        },
      },
      xAxis: { type: 'category', data: model.years.map(String), boundaryGap: false },
      yAxis: { type: 'value', min, max: 100, axisLabel: { formatter: '{value}%' } },
      series: model.list.map((x, i) => ({
        type: 'line',
        name: geo(x.geo),
        data: x.data,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: x.geo === 'all' ? 3 : 2, color: color(x.geo), },
        itemStyle: { color: color(x.geo), borderColor: tok.surface, borderWidth: 1 },
        endLabel: { show: !narrow, formatter: geo(x.geo), color: tok.ink2, fontSize: 11, fontWeight: 600 },
        labelLayout: { moveOverlap: 'shiftY' },
        emphasis: { focus: 'series' },
        markLine:
          i === 0
            ? {
                symbol: 'none',
                silent: true,
                lineStyle: { color: tok.ink, width: 1.5, type: 'dashed' },
                label: { formatter: t('amu.aware.target', { target: WHO_ACCESS_TARGET }), position: 'insideStartTop', color: tok.ink, fontSize: 10.5, fontWeight: 600 },
                data: [{ yAxis: WHO_ACCESS_TARGET }],
              }
            : undefined,
      })),
    } as EChartsOption;
  }, [model, ct, narrow, geo, aware, t]);

  if (status === 'ready' && model && !model.list.length) return null;
  const points = model?.list.flatMap((x) => x.points) ?? [];
  const title = t('amu.tier.title');
  const subtitle = t('amu.tier.subtitle', { target: WHO_ACCESS_TARGET });
  return (
    <ChartCard
      id="amu-access-tier"
      title={title}
      subtitle={subtitle}
      source={source(points)}
      dataset="antibiotic_use"
      precision={points}
      status={status}
      chartRef={ref}
      tableRows={model?.years.map((y, i) => Object.fromEntries([[t('common.year'), y], ...model.list.map((x) => [geo(x.geo), x.data[i]])]))}
      fileName="twamr-amu-access-by-tier"
      link={link}
      height={height}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
