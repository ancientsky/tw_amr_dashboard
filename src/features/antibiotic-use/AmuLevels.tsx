import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { CATEGORICAL, colorMap, LEVEL_ORDER } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import type { AmuRoute } from '../../data/types';
import type { ChartParams } from '../../embed/charts/common';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { hashParam, tipNote, tipRow, tipTitle } from '../international/kit/util';
import { LEVEL_GEOS, PATIENT_DAYS, inpatientByLevel, routesFor, type Point } from './amuData';
import { fmt1, panelBox, panelsHeight, param, useAmu } from './amuUi';

export type LevelsView = 'level' | 'route';
const VIEWS: readonly LevelsView[] = ['level', 'route'];
const ROUTE_LIST: readonly AmuRoute[] = ['all', 'oral', 'parenteral'];
const GEOS = ['all', ...LEVEL_GEOS];

export interface AmuLevelsProps extends ChartParams {
  group?: string;
  route?: AmuRoute;
  view?: LevelsView;
  onViewChange?: (v: LevelsView) => void;
  /** footnote for a known source-report inconsistency (shown for J01) */
  issueNote?: string;
}

/** Hollow marker = value read from the chart; filled = printed in the report text. */
function marker(p: Point | undefined, color: string, surface: string) {
  if (!p) return null;
  const est = p.precision === 'chart_estimate';
  return {
    value: p.value,
    precision: p.precision,
    itemStyle: { color: est ? surface : color, borderColor: color, borderWidth: 2 },
  };
}

/**
 * Inpatient use density (DDD/1000 patient-days) by hospital level for one ATC group:
 * lines per level + nationwide bar (printed separately, never a sum of levels), or an
 * oral/parenteral small-multiples comparison.
 */
export function AmuLevels(props: AmuLevelsProps) {
  const { compact, link, fixtureFallback, years, onViewChange, issueNote } = props;
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, long, geo, unit, unitShort, source } = useAmu(fixtureFallback);
  const records = env?.records;
  const groupCode = props.group ?? hashParam('group') ?? 'J01';
  const route = param<AmuRoute>(props.route, 'route', ROUTE_LIST, 'all');
  const view = param<LevelsView>(props.view, 'view', VIEWS, 'level');

  const available = useMemo(() => (records ? routesFor(records, groupCode) : []), [records, groupCode]);
  const effRoute: AmuRoute = available.includes(route) ? route : (available[0] ?? 'all');

  const model = useMemo(() => {
    if (!records) return null;
    if (view === 'level') return { kind: 'level' as const, set: inpatientByLevel(records, groupCode, effRoute, years) };
    const oral = inpatientByLevel(records, groupCode, 'oral', years);
    const par = inpatientByLevel(records, groupCode, 'parenteral', years);
    const ys = [...new Set([...oral.years, ...par.years])].sort((a, b) => a - b);
    return { kind: 'route' as const, oral, par, years: ys };
  }, [records, groupCode, effRoute, view, years]);

  const empty =
    !model ||
    (model.kind === 'level' ? Object.keys(model.set.byGeo).length === 0 : !Object.keys(model.oral.byGeo).length && !Object.keys(model.par.byGeo).length);

  const panelH = narrow ? 170 : 200;
  const cols = narrow || compact ? 1 : 2;
  const height = model?.kind === 'route' ? panelsHeight(GEOS.length, cols, panelH, 36) : compact ? 300 : narrow ? 340 : 380;

  const option = useMemo<EChartsOption>(() => {
    if (!model || empty) return {};
    const tok = ct.tokens;
    const color = colorMap([...LEVEL_ORDER], ct.theme);
    const fmt = (v: number) => fmt1(v, t.locale);
    if (model.kind === 'level') {
      const { years: ys, byGeo } = model.set;
      const at = (g: string, y: number) => byGeo[g]?.find((p) => p.year === y);
      const series: Record<string, unknown>[] = [];
      if (byGeo.all)
        series.push({
          type: 'bar',
          name: geo('all'),
          data: ys.map((y) => {
            const p = at('all', y);
            return p ? { value: p.value, itemStyle: { opacity: p.precision === 'text' ? 0.5 : 0.32 } } : null;
          }),
          barMaxWidth: 22,
          itemStyle: { color: color('all'), borderRadius: [4, 4, 0, 0] },
          z: 1,
        });
      for (const g of LEVEL_GEOS) {
        if (!byGeo[g]) continue;
        series.push({
          type: 'line',
          name: geo(g),
          data: ys.map((y) => marker(at(g, y), color(g), tok.surface)),
          symbol: 'circle',
          symbolSize: 8,
          showSymbol: true,
          lineStyle: { width: 2, color: color(g) },
          itemStyle: { color: color(g) },
          emphasis: { focus: 'series' },
          z: 3,
        });
      }
      return {
        grid: { left: 4, right: 12, top: narrow ? 92 : 64, bottom: 4, containLabel: true },
        legend: { top: 0, left: 0 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          formatter: (ps: unknown) => {
            const arr = ps as { dataIndex: number }[];
            const i = arr[0]?.dataIndex ?? -1;
            const y = ys[i];
            if (y === undefined) return '';
            const rows = GEOS.map((g) => ({ g, p: at(g, y) }))
              .filter((r): r is { g: string; p: Point } => Boolean(r.p))
              .sort((a, b) => b.p.value - a.p.value);
            const anyEst = rows.some((r) => r.p.precision === 'chart_estimate');
            return (
              tipTitle(`${y} · ${short(groupCode)} · ${t(`amu.route.${effRoute}`)}`) +
              rows.map((r) => tipRow(color(r.g), geo(r.g), `${r.p.precision === 'chart_estimate' ? '≈ ' : ''}${fmt(r.p.value)}`, r.g === 'all')).join('') +
              tipNote(`${unit(PATIENT_DAYS)}${anyEst ? ` · ${t('amu.estNote')}` : ''}`)
            );
          },
        },
        xAxis: { type: 'category', data: ys.map(String) },
        yAxis: { type: 'value', name: unitShort(PATIENT_DAYS), nameTextStyle: { align: 'left' } },
        series,
      } as EChartsOption;
    }
    // route view: one panel per geo, oral + parenteral stacked
    const ys = model.years;
    const routeColor = { oral: CATEGORICAL[ct.theme][1], parenteral: CATEGORICAL[ct.theme][2] };
    const geos = GEOS.filter((g) => model.oral.byGeo[g] || model.par.byGeo[g]);
    const val = (set: typeof model.oral, g: string, y: number) => set.byGeo[g]?.find((p) => p.year === y);
    let max = 0;
    for (const g of geos) for (const y of ys) max = Math.max(max, (val(model.oral, g, y)?.value ?? 0) + (val(model.par, g, y)?.value ?? 0));
    const grids: Record<string, unknown>[] = [];
    const titles: Record<string, unknown>[] = [];
    const xAxis: Record<string, unknown>[] = [];
    const yAxis: Record<string, unknown>[] = [];
    const series: Record<string, unknown>[] = [];
    geos.forEach((g, i) => {
      const box = panelBox(i, cols, { panelH, top: 36 });
      grids.push(box.grid);
      titles.push({ text: geo(g), ...box.title, textStyle: { fontSize: 12.5, fontWeight: 650, color: tok.ink } });
      xAxis.push({ type: 'category', gridIndex: i, data: ys.map(String), axisLabel: { fontSize: 10.5 } });
      yAxis.push({ type: 'value', gridIndex: i, max: Math.ceil(max / 50) * 50 || undefined, splitNumber: 3, axisLabel: { fontSize: 10.5 } });
      (['oral', 'parenteral'] as const).forEach((r, ri) => {
        const set = r === 'oral' ? model.oral : model.par;
        if (!set.byGeo[g]) return;
        series.push({
          type: 'bar',
          name: t(`amu.route.${r}`),
          xAxisIndex: i,
          yAxisIndex: i,
          stack: `g${i}`,
          barMaxWidth: 20,
          data: ys.map((y) => {
            const p = val(set, g, y);
            return p ? { value: p.value, geo: g, precision: p.precision } : null;
          }),
          itemStyle: { color: routeColor[r], borderColor: tok.surface, borderWidth: 1, borderRadius: ri === 1 ? [3, 3, 0, 0] : 0 },
          emphasis: { focus: 'series' },
        });
      });
    });
    return {
      title: titles,
      legend: { top: 0, left: 0, data: [t('amu.route.oral'), t('amu.route.parenteral')] },
      grid: grids,
      xAxis,
      yAxis,
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (p: unknown) => {
          const pp = p as { dataIndex: number; data: { geo: string } };
          const g = pp.data?.geo;
          const y = ys[pp.dataIndex];
          if (!g || y === undefined) return '';
          const o = val(model.oral, g, y);
          const pa = val(model.par, g, y);
          const est = (x?: Point) => (x?.precision === 'chart_estimate' ? '≈ ' : '');
          return (
            tipTitle(`${geo(g)} · ${y} · ${short(groupCode)}`) +
            (o ? tipRow(routeColor.oral, t('amu.route.oral'), `${est(o)}${fmt(o.value)}`) : '') +
            (pa ? tipRow(routeColor.parenteral, t('amu.route.parenteral'), `${est(pa)}${fmt(pa.value)}`) : '') +
            (o && pa ? tipRow(undefined, t('amu.levels.parenteralShare'), `${fmt1((pa.value / (o.value + pa.value)) * 100, t.locale)}%`, true) : '') +
            tipNote(unit(PATIENT_DAYS))
          );
        },
      },
      series,
    } as EChartsOption;
  }, [model, empty, ct, t, geo, short, unit, unitShort, groupCode, effRoute, cols, panelH, narrow]);

  const allPoints = useMemo(() => {
    if (!model) return [];
    if (model.kind === 'level') return Object.values(model.set.byGeo).flat();
    return [...Object.values(model.oral.byGeo).flat(), ...Object.values(model.par.byGeo).flat()];
  }, [model]);

  const csvRows = useMemo(() => {
    if (!model) return undefined;
    const rows: Record<string, string | number>[] = [];
    const push = (set: { byGeo: Record<string, Point[]> }, r: AmuRoute) => {
      for (const [g, pts] of Object.entries(set.byGeo))
        for (const p of pts)
          rows.push({ year: p.year, setting: 'inpatient', geo: g, route: r, subject: groupCode, value: p.value, unit: PATIENT_DAYS, precision: p.precision, figure: p.figure });
    };
    if (model.kind === 'level') push(model.set, effRoute);
    else {
      push(model.oral, 'oral');
      push(model.par, 'parenteral');
    }
    return rows.sort((a, b) => Number(a.year) - Number(b.year));
  }, [model, groupCode, effRoute]);

  const tableRows = useMemo(() => {
    if (!model) return undefined;
    if (model.kind === 'level') {
      return model.set.years.map((y) => {
        const row: Record<string, string | number | null> = { [t('common.year')]: y };
        for (const g of GEOS) if (model.set.byGeo[g]) row[geo(g)] = model.set.byGeo[g].find((p) => p.year === y)?.value ?? null;
        return row;
      });
    }
    return model.years.flatMap((y) =>
      GEOS.filter((g) => model.oral.byGeo[g] || model.par.byGeo[g]).map((g) => ({
        [t('common.year')]: y,
        [t('amu.col.geo')]: geo(g),
        [t('amu.route.oral')]: model.oral.byGeo[g]?.find((p) => p.year === y)?.value ?? null,
        [t('amu.route.parenteral')]: model.par.byGeo[g]?.find((p) => p.year === y)?.value ?? null,
      })),
    );
  }, [model, t, geo]);

  const nat = model?.kind === 'level' ? model.set.byGeo.all : undefined;
  const lastNat = nat?.[nat.length - 1];
  const title = view === 'route' ? t('amu.levels.titleRoute', { group: short(groupCode) }) : t('amu.levels.title', { group: short(groupCode) });
  const subtitle =
    view === 'route'
      ? t('amu.levels.subtitleRoute', { name: long(groupCode) })
      : t('amu.levels.subtitle', { name: long(groupCode), route: t(`amu.route.${effRoute}`) }) +
        (effRoute !== route ? ` · ${t('amu.levels.routeFallback', { route: t(`amu.route.${route}`) })}` : '');

  return (
    <ChartCard
      id="amu-levels"
      title={title}
      subtitle={subtitle}
      source={source(allPoints)}
      dataset="antibiotic_use"
      precision={allPoints}
      status={status}
      chartRef={empty ? undefined : ref}
      tableRows={empty ? undefined : tableRows}
      csvRows={empty ? undefined : csvRows}
      fileName={`twamr-amu-inpatient-levels-${groupCode}-${view === 'route' ? 'routes' : effRoute}`}
      link={link}
      embed={{
        chart: 'amu-levels',
        params: { group: groupCode !== 'J01' ? groupCode : null, route: effRoute !== 'all' ? effRoute : null, view: view !== 'level' ? view : null },
      }}
      keyNumber={lastNat ? { value: fmt1(lastNat.value, t.locale), label: `${geo('all')} · ${short(groupCode)} · ${lastNat.year}` } : undefined}
      compact={compact}
      height={height}
      actions={
        onViewChange ? (
          <div className={k.scrollX}>
            <SegmentedControl<LevelsView>
              size="sm"
              label={t('amu.levels.viewLabel')}
              value={view}
              onChange={onViewChange}
              options={[
                { value: 'level', label: t('amu.levels.viewLevel') },
                { value: 'route', label: t('amu.levels.viewRoute') },
              ]}
            />
          </div>
        ) : undefined
      }
      footer={
        !empty && view === 'level' ? (
          <span className={k.hint}>
            {t('amu.levels.markerNote')}
            {issueNote && groupCode === 'J01' ? ` ${issueNote}` : ''}
          </span>
        ) : undefined
      }
    >
      {empty ? (
        <EmptyState
          title={t('amu.levels.emptyTitle')}
          body={view === 'route' ? t('amu.levels.emptyRoute', { group: short(groupCode) }) : t('amu.levels.emptyBody', { group: short(groupCode) })}
        />
      ) : (
        <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
      )}
    </ChartCard>
  );
}

