import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { CATEGORICAL } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { POPULATION, TIER_GEOS, populationSet, unionYears, type Point } from './amuData';
import { fmt1, geoColor, panelBox, panelsHeight, useAmu } from './amuUi';

const TIER_ORDER = ['all', ...TIER_GEOS];

/**
 * Population density (DDD/1000 inhabitants/day) for the report's headline aggregates (ABX,
 * antifungals): outpatient vs inpatient split, healthcare tier incl. clinics, and route.
 */
export function AmuPopulation({
  subject,
  subjects,
  onSubject,
  years,
  link,
}: {
  subject: string;
  subjects: string[];
  onSubject?: (s: string) => void;
  years?: YearRange;
  link?: string;
}) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, long, geo, unit, setting, source } = useAmu();
  const set = useMemo(() => (env ? populationSet(env.records, subject, years) : null), [env, subject, years]);

  const panels = useMemo(() => {
    if (!set) return [];
    const p: { id: 'settings' | 'tiers' | 'routes'; title: string }[] = [];
    if (set.settings.outpatient || set.settings.inpatient) p.push({ id: 'settings', title: t('amu.pop.bySetting') });
    if (Object.keys(set.tiers).some((g) => g !== 'all')) p.push({ id: 'tiers', title: t('amu.pop.byTier') });
    if (set.routes.oral || set.routes.parenteral) p.push({ id: 'routes', title: t('amu.pop.byRoute') });
    return p;
  }, [set, t]);

  const cols = narrow ? 1 : Math.min(3, panels.length || 1);
  const panelH = narrow ? 240 : 280;
  const height = panelsHeight(panels.length, cols, panelH, 8, 48);

  const option = useMemo<EChartsOption>(() => {
    if (!set || !panels.length) return {};
    const tok = ct.tokens;
    const tierColor = (g: string) => geoColor(g, ct.theme);
    const settingColor: Record<string, string> = { outpatient: CATEGORICAL[ct.theme][5], inpatient: CATEGORICAL[ct.theme][3] };
    const routeColor: Record<string, string> = { oral: CATEGORICAL[ct.theme][1], parenteral: CATEGORICAL[ct.theme][2] };
    const grids: Record<string, unknown>[] = [];
    const titles: Record<string, unknown>[] = [];
    const xAxis: Record<string, unknown>[] = [];
    const yAxis: Record<string, unknown>[] = [];
    const legends: Record<string, unknown>[] = [];
    const series: Record<string, unknown>[] = [];
    const ys = unionYears([...Object.values(set.settings), ...Object.values(set.tiers), ...Object.values(set.routes)]);
    const val = (pts: Point[] | undefined, y: number) => pts?.find((p) => p.year === y);
    panels.forEach((pn, i) => {
      const box = panelBox(i, cols, { panelH, top: 8, gapY: 48, titleH: 64 });
      grids.push(box.grid);
      titles.push({ text: pn.title, ...box.title, textStyle: { fontSize: 12.5, fontWeight: 650, color: tok.ink } });
      xAxis.push({ type: 'category', gridIndex: i, data: ys.map(String), axisLabel: { fontSize: 10.5 } });
      yAxis.push({ type: 'value', gridIndex: i, splitNumber: 3, axisLabel: { fontSize: 10.5 } });
      const names: string[] = [];
      const base = { xAxisIndex: i, yAxisIndex: i, panel: pn.id };
      if (pn.id === 'settings') {
        (['outpatient', 'inpatient'] as const).forEach((s, si) => {
          if (!set.settings[s]) return;
          names.push(setting(s));
          series.push({
            ...base,
            type: 'bar',
            name: setting(s),
            stack: `p${i}`,
            barMaxWidth: 18,
            data: ys.map((y) => val(set.settings[s], y)?.value ?? null),
            itemStyle: { color: settingColor[s], borderColor: tok.surface, borderWidth: 1, borderRadius: si === 1 ? [3, 3, 0, 0] : 0 },
          });
        });
      } else if (pn.id === 'tiers') {
        for (const g of TIER_ORDER) {
          if (!set.tiers[g]) continue;
          names.push(geo(g));
          series.push(
            g === 'all'
              ? { ...base, type: 'bar', name: geo(g), barMaxWidth: 18, data: ys.map((y) => val(set.tiers[g], y)?.value ?? null), itemStyle: { color: tierColor(g), opacity: 0.4, borderRadius: [3, 3, 0, 0] } }
              : {
                  ...base,
                  type: 'line',
                  name: geo(g),
                  data: ys.map((y) => val(set.tiers[g], y)?.value ?? null),
                  symbol: 'circle',
                  symbolSize: 6,
                  lineStyle: { width: 2, color: tierColor(g) },
                  itemStyle: { color: tierColor(g) },
                },
          );
        }
      } else {
        (['oral', 'parenteral'] as const).forEach((r, ri) => {
          if (!set.routes[r]) return;
          names.push(t(`amu.route.${r}`));
          series.push({
            ...base,
            type: 'bar',
            name: t(`amu.route.${r}`),
            stack: `p${i}`,
            barMaxWidth: 18,
            data: ys.map((y) => val(set.routes[r], y)?.value ?? null),
            itemStyle: { color: routeColor[r], borderColor: tok.surface, borderWidth: 1, borderRadius: ri === 1 ? [3, 3, 0, 0] : 0 },
          });
        });
      }
      legends.push({ data: names, left: box.title.left, top: box.title.top + 20, width: box.title.width, itemGap: 10, textStyle: { fontSize: 11 } });
    });
    return {
      title: titles,
      legend: legends,
      grid: grids,
      xAxis,
      yAxis,
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (ps: unknown) => {
          const arr = ps as { dataIndex: number; seriesName: string; value: number | null; color: string }[];
          if (!arr.length) return '';
          const y = ys[arr[0].dataIndex];
          return (
            tipTitle(`${y} · ${short(subject)}`) +
            arr.filter((p) => p.value !== null && p.value !== undefined).map((p) => tipRow(p.color, p.seriesName, fmt1(p.value, t.locale))).join('') +
            tipNote(unit(POPULATION))
          );
        },
      },
      series,
    } as EChartsOption;
  }, [set, panels, ct, cols, panelH, geo, setting, short, subject, t, unit]);

  const points = set ? [...Object.values(set.settings), ...Object.values(set.tiers), ...Object.values(set.routes)].flat() : [];
  const tableRows = useMemo(() => {
    if (!set) return undefined;
    const cols2: [string, Point[]][] = [
      ...Object.entries(set.settings).map(([s, p]) => [setting(s), p] as [string, Point[]]),
      ...Object.entries(set.tiers).filter(([g]) => g !== 'all').map(([g, p]) => [geo(g), p] as [string, Point[]]),
      ...Object.entries(set.routes).map(([r, p]) => [t(`amu.route.${r}`), p] as [string, Point[]]),
    ];
    const ys = unionYears(cols2.map((c) => c[1]));
    return ys.map((y) => Object.fromEntries([[t('common.year'), y], ...cols2.map(([n, p]) => [n, p.find((x) => x.year === y)?.value ?? null])]));
  }, [set, setting, geo, t]);

  const title = t('amu.pop.title', { subject: short(subject) });
  const subtitle = t('amu.pop.subtitle', { name: long(subject), unit: unit(POPULATION) });
  return (
    <ChartCard
      id="amu-population"
      title={title}
      subtitle={subtitle}
      source={source(points)}
      dataset="antibiotic_use"
      precision={points}
      status={status === 'ready' && !panels.length ? 'empty' : status}
      chartRef={ref}
      tableRows={tableRows}
      fileName={`twamr-amu-population-${subject}`}
      link={link}
      height={height}
      actions={
        onSubject && subjects.length > 1 ? (
          <div className={k.scrollX}>
            <SegmentedControl<string>
              size="sm"
              label={t('amu.pop.subjectLabel')}
              value={subject}
              onChange={onSubject}
              options={subjects.map((s) => ({ value: s, label: short(s) }))}
            />
          </div>
        ) : undefined
      }
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
