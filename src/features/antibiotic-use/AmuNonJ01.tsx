import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { CATEGORICAL } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import type { Level } from '../../data/types';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { NON_J01, align, inpatientGeo, populationGeo, series, unionYears, type Point } from './amuData';
import { fmt1, groupColor, useAmu } from './amuUi';
import type { AmuBasis } from './AmuStacked';

/** A07AA / P01AB keep their composition colours; antifungals take blue and violet. */
const colorOf = (key: string, theme: 'light' | 'dark') =>
  key === 'J02' ? CATEGORICAL[theme][1] : key === 'D01B' ? CATEGORICAL[theme][3] : groupColor(key, theme);

/**
 * Agents outside J01, shown separately (never stacked with J01): intestinal antibiotics (A07AA),
 * nitroimidazoles (P01AB) and the antifungals J02 / D01B. Same scope as the composition card.
 */
export function AmuNonJ01({ basis, level, area, years, link }: { basis: AmuBasis; level: Level; area: string; years?: YearRange; link?: string }) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, long, geo, unit, unitShort, source } = useAmu();
  const inGeo = level !== 'all' ? level : area;
  const g = basis === 'population' ? populationGeo(area) : inpatientGeo(inGeo);
  const scope = basis === 'population' ? `${t('amu.setting.all')} · ${geo(area)}` : `${t('amu.setting.inpatient')} · ${geo(inGeo)}`;

  const model = useMemo(() => {
    if (!env) return null;
    const list = NON_J01.map((s) => ({
      key: s as string,
      points: series(env.records, { setting: g.setting, geoType: g.geoType, geo: g.geo, route: 'all', subject: s, unit: g.unit }, years),
    })).filter((x) => x.points.length);
    const ys = unionYears(list.map((x) => x.points));
    return { list: list.map((x) => ({ ...x, data: align(x.points, ys) })), years: ys };
  }, [env, g.setting, g.geoType, g.geo, g.unit, years]);

  const height = narrow ? 400 : 380;
  const option = useMemo<EChartsOption>(() => {
    if (!model?.list.length) return {};
    const tok = ct.tokens;
    const ys = model.years;
    return {
      grid: { left: 4, right: narrow ? 12 : 64, top: narrow ? 132 : 76, bottom: 4, containLabel: true },
      legend: { top: 0, left: 0 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (ps: unknown) => {
          const i = (ps as { dataIndex: number }[])[0]?.dataIndex ?? -1;
          if (i < 0) return '';
          const at = (pts: Point[]) => pts.find((p) => p.year === ys[i]);
          return (
            tipTitle(`${ys[i]} · ${scope}`) +
            model.list
              .map((x) => {
                const p = at(x.points);
                return p ? tipRow(colorOf(x.key, ct.theme), short(x.key), `${p.precision === 'chart_estimate' ? '≈ ' : ''}${fmt1(p.value, t.locale)}`) : '';
              })
              .join('') +
            tipNote(unit(g.unit))
          );
        },
      },
      xAxis: { type: 'category', data: ys.map(String) },
      yAxis: { type: 'value', name: unitShort(g.unit), nameTextStyle: { align: 'left' } },
      series: model.list.map((x) => {
        const c = colorOf(x.key, ct.theme);
        return {
          type: 'line',
          name: short(x.key),
          data: x.data,
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { width: 2, color: c },
          itemStyle: { color: c, borderColor: tok.surface, borderWidth: 1 },
          endLabel: { show: !narrow, formatter: x.key, color: tok.ink2, fontSize: 11, fontWeight: 600 },
          emphasis: { focus: 'series' },
        };
      }),
    } as EChartsOption;
  }, [model, ct, narrow, scope, short, t, unit, unitShort, g.unit]);

  const points = model?.list.flatMap((x) => x.points) ?? [];
  const title = t('amu.nonJ01.title');
  const subtitle = t('amu.nonJ01.subtitle', { scope, unit: unit(g.unit) });
  return (
    <ChartCard
      id="amu-non-j01"
      title={title}
      subtitle={subtitle}
      source={source(points)}
      dataset="antibiotic_use"
      precision={points}
      status={status === 'ready' && model && !model.list.length ? 'empty' : status}
      chartRef={ref}
      tableRows={model?.years.map((y) => {
        const row: Record<string, string | number | null> = { [t('common.year')]: y };
        for (const x of model.list) row[long(x.key)] = x.points.find((p) => p.year === y)?.value ?? null;
        return row;
      })}
      fileName={`twamr-amu-non-j01-${basis}-${basis === 'population' ? area : inGeo}`}
      link={link}
      height={height}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
