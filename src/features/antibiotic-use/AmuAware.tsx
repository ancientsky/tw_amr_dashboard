import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { fmtPct } from '../../data/format';
import type { AmuSetting } from '../../data/types';
import type { ChartParams } from '../../embed/charts/common';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { AWARE_ORDER, WHO_ACCESS_TARGET, awareShares, round1, type ShareSet } from './amuData';
import { AWARE_COLORS, panelBox, panelsHeight, useAmu } from './amuUi';

const SETTINGS: readonly AmuSetting[] = ['all', 'inpatient', 'outpatient'];

export interface AmuAwareProps extends ChartParams {
  /** hide the whole card when the AWaRe block is not in the data (page) */
  hideWhenEmpty?: boolean;
}

/**
 * WHO AWaRe shares (% of DDD, AWaRe 2023 as applied in the report) over time, one 100 % stacked
 * panel per setting (all settings, inpatient, outpatient); line = WHO ≥70 % Access target.
 */
export function AmuAware({ compact, link, fixtureFallback, years, hideWhenEmpty }: AmuAwareProps) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, setting, aware, source } = useAmu(fixtureFallback);

  const panels = useMemo(() => {
    if (!env) return [];
    return SETTINGS.map((s) => ({ setting: s, set: awareShares(env.records, s, years) })).filter((p) => p.set.cats.length);
  }, [env, years]);

  const cols = narrow || compact ? 1 : Math.min(3, panels.length || 1);
  const panelH = compact ? 170 : narrow ? 190 : 230;
  const top0 = narrow ? 64 : 36;
  const height = panelsHeight(panels.length, cols, panelH, top0);

  const option = useMemo<EChartsOption>(() => {
    if (!panels.length) return {};
    const tok = ct.tokens;
    const keys = AWARE_ORDER.filter((a) => panels.some((p) => p.set.cats.some((c) => c.key === a)));
    const grids: Record<string, unknown>[] = [];
    const titles: Record<string, unknown>[] = [];
    const xAxis: Record<string, unknown>[] = [];
    const yAxis: Record<string, unknown>[] = [];
    const series: Record<string, unknown>[] = [];
    panels.forEach((p, i) => {
      const box = panelBox(i, cols, { panelH, top: top0 });
      grids.push(box.grid);
      titles.push({ text: setting(p.setting), ...box.title, textStyle: { fontSize: 12.5, fontWeight: 650, color: tok.ink } });
      xAxis.push({ type: 'category', gridIndex: i, data: p.set.years.map(String), axisLabel: { fontSize: 10.5 } });
      yAxis.push({ type: 'value', gridIndex: i, max: 100, splitNumber: 2, axisLabel: { formatter: '{value}%', fontSize: 10.5 } });
      keys.forEach((key, ki) => {
        const cat = p.set.cats.find((c) => c.key === key);
        if (!cat) return;
        series.push({
          type: 'bar',
          name: aware(key),
          xAxisIndex: i,
          yAxisIndex: i,
          stack: `s${i}`,
          barMaxWidth: 22,
          data: cat.data.map((v) => (v === null ? null : { value: v, panel: i })),
          itemStyle: {
            color: AWARE_COLORS[ct.theme][key],
            borderColor: tok.surface,
            borderWidth: 1,
            borderRadius: ki === keys.length - 1 ? [3, 3, 0, 0] : 0,
          },
          emphasis: { focus: 'series' },
          markLine:
            key === 'Access'
              ? {
                  symbol: 'none',
                  silent: true,
                  lineStyle: { color: tok.ink, width: 1.5, type: 'dashed', opacity: 0.8 },
                  label: { show: i === 0, formatter: t('amu.aware.target', { target: WHO_ACCESS_TARGET }), position: 'insideEndTop', color: tok.ink, fontSize: 10.5, fontWeight: 600 },
                  data: [{ yAxis: WHO_ACCESS_TARGET }],
                }
              : undefined,
        });
      });
    });
    return {
      title: titles,
      legend: { top: 0, left: 0, data: keys.map((k) => aware(k)) },
      grid: grids,
      xAxis,
      yAxis,
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (p: unknown) => {
          const pp = p as { dataIndex: number; data: { panel: number } };
          const pn = panels[pp.data?.panel ?? -1];
          if (!pn) return '';
          const i = pp.dataIndex;
          const rows = keys
            .map((key) => ({ key, c: pn.set.cats.find((c) => c.key === key) }))
            .filter((r) => r.c && r.c.data[i] !== null);
          const est = rows.some((r) => r.c?.points.find((x) => x.year === pn.set.years[i])?.precision === 'chart_estimate');
          return (
            tipTitle(`${setting(pn.setting)} · ${pn.set.years[i]}`) +
            rows.map((r) => tipRow(AWARE_COLORS[ct.theme][r.key], aware(r.key), fmtPct(r.c!.data[i], t.locale), r.key === 'Access')).join('') +
            (est ? tipNote(t('amu.estNote')) : '')
          );
        },
      },
      series,
    } as EChartsOption;
  }, [panels, ct, cols, panelH, setting, aware, t, top0]);

  if (hideWhenEmpty && status === 'ready' && !panels.length) return null;
  const points = panels.flatMap((p) => p.set.cats.flatMap((c) => c.points));
  const allSet: ShareSet | undefined = panels.find((p) => p.setting === 'all')?.set;
  const access = allSet?.cats.find((c) => c.key === 'Access');
  const lastAccess = access?.points[access.points.length - 1];
  const title = t('amu.aware.title');
  const subtitle = t('amu.aware.subtitle', { target: WHO_ACCESS_TARGET });
  return (
    <ChartCard
      id="amu-aware"
      title={title}
      subtitle={subtitle}
      source={source(points)}
      dataset="antibiotic_use"
      precision={points}
      status={status === 'ready' && !panels.length ? 'empty' : status}
      chartRef={ref}
      tableRows={panels.flatMap((p) =>
        p.set.years.map((y, i) =>
          Object.fromEntries([
            [t('amu.col.setting'), setting(p.setting)],
            [t('common.year'), y],
            ...p.set.cats.map((c) => [aware(c.key), c.data[i] === null ? null : round1(c.data[i] as number)]),
          ]),
        ),
      )}
      fileName="twamr-amu-aware"
      link={link}
      embed={{ chart: 'amu-aware', params: {} }}
      keyNumber={lastAccess ? { value: fmtPct(lastAccess.value, t.locale), label: `${aware('Access')} · ${setting('all')} · ${lastAccess.year}` } : undefined}
      compact={compact}
      height={height}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
