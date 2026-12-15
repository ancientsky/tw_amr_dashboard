import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { CATEGORICAL } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { correlationsOf, fitLine, linearFit, type Fit } from './amuData';
import { fmt1, panelBox, panelsHeight, useAmu } from './amuUi';

const nf = (v: number, locale: string, d: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: d, minimumFractionDigits: d }).format(v);

/**
 * The report's use-vs-resistance scatter plots (圖 2-5-1…3): yearly inpatient carbapenem /
 * glycopeptide density vs CRAB / CRE / VRE, with year labels and the printed linear fit.
 */
export function AmuCorrelation({ link }: { link?: string }) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, unitShort, report } = useAmu();
  const list = useMemo(() => correlationsOf(env), [env]);

  const panels = useMemo(
    () =>
      list.map((c) => {
        const printed = c.fit ?? undefined;
        const computed = linearFit(c.points);
        return { c, fit: (printed ?? computed) as Fit | undefined, printed: Boolean(printed), computed };
      }),
    [list],
  );
  const cols = narrow ? 1 : Math.min(3, panels.length || 1);
  const panelH = narrow ? 240 : 280;
  const height = panelsHeight(panels.length, cols, panelH, 8, 48);

  const option = useMemo<EChartsOption>(() => {
    if (!panels.length) return {};
    const tok = ct.tokens;
    const dot = CATEGORICAL[ct.theme][0];
    const grids: Record<string, unknown>[] = [];
    const titles: Record<string, unknown>[] = [];
    const xAxis: Record<string, unknown>[] = [];
    const yAxis: Record<string, unknown>[] = [];
    const series: Record<string, unknown>[] = [];
    panels.forEach(({ c, fit, printed }, i) => {
      const box = panelBox(i, cols, { panelH, top: 8, gapY: 48, titleH: 40 });
      grids.push({ ...box.grid, height: panelH - 40 - 26 });
      const xs = c.points.map((p) => p.x);
      const ysV = c.points.map((p) => p.y);
      const pad = (a: number[], f: number) => {
        const lo = Math.min(...a);
        const hi = Math.max(...a);
        const d = (hi - lo || 1) * f;
        return [Math.floor(lo - d), Math.ceil(hi + d)];
      };
      const [x0, x1] = pad(xs, 0.12);
      const [y0, y1] = pad(ysV, 0.15);
      titles.push({
        text: t('amu.corr.panel', { x: short(c.xSubject), y: `${c.yPhenotype} %R` }),
        subtext: fit ? `y = ${nf(fit.slope, t.locale, 3)}x ${fit.intercept < 0 ? '−' : '+'} ${nf(Math.abs(fit.intercept), t.locale, 2)} · R² = ${nf(fit.r2, t.locale, 3)}${printed ? '' : ` (${t('amu.corr.computed')})`}` : undefined,
        ...box.title,
        textStyle: { fontSize: 12.5, fontWeight: 650, color: tok.ink },
        subtextStyle: { fontSize: 11, color: tok.ink3 },
        itemGap: 4,
      });
      xAxis.push({
        type: 'value',
        gridIndex: i,
        min: x0,
        max: x1,
        name: `${short(c.xSubject)} (${unitShort(c.xUnit)})`,
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { fontSize: 11 },
        axisLabel: { fontSize: 10.5 },
      });
      yAxis.push({ type: 'value', gridIndex: i, min: y0, max: y1, axisLabel: { fontSize: 10.5 } });
      if (fit)
        series.push({
          type: 'line',
          xAxisIndex: i,
          yAxisIndex: i,
          silent: true,
          symbol: 'none',
          data: fitLine(fit, x0, x1),
          lineStyle: { color: tok.ink2, width: 1.5, type: 'dashed' },
          tooltip: { show: false },
          z: 1,
        });
      series.push({
        type: 'scatter',
        xAxisIndex: i,
        yAxisIndex: i,
        symbolSize: 10,
        data: c.points.map((p) => ({
          value: [p.x, p.y],
          year: p.year,
          panel: i,
          precision: p.precision,
          itemStyle: { color: p.precision === 'text' ? dot : tok.surface, borderColor: dot, borderWidth: 2 },
        })),
        label: { show: true, formatter: (p: { data: { year: number } }) => String(p.data.year), position: 'right', fontSize: 10, color: tok.ink3, distance: 4 },
        labelLayout: { hideOverlap: true },
        z: 3,
      });
    });
    return {
      title: titles,
      grid: grids,
      xAxis,
      yAxis,
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (p: unknown) => {
          const d = (p as { data: { value: [number, number]; year: number; panel: number; precision: string } }).data;
          const pn = panels[d?.panel ?? -1];
          if (!pn) return '';
          return (
            tipTitle(`${d.year} · ${t('amu.corr.figure', { fig: pn.c.figure })}`) +
            tipRow(dot, `${short(pn.c.xSubject)} (${unitShort(pn.c.xUnit)})`, fmt1(d.value[0], t.locale)) +
            tipRow(undefined, `${pn.c.yPhenotype} %R`, `${fmt1(d.value[1], t.locale)}%`) +
            tipNote(d.precision === 'text' ? t('precision.text') : `${t('amu.estNote')} · ${t('amu.corr.yearInferred')}`)
          );
        },
      },
      series,
    } as EChartsOption;
  }, [panels, ct, cols, panelH, short, unitShort, t]);

  if (status === 'ready' && !panels.length) return null;
  const points = panels.flatMap((p) => p.c.points.map((x) => ({ ...x, figure: p.c.figure })));
  const figs = panels.map((p) => p.c.figure).join(t('amu.figSep'));
  const title = t('amu.corr.title');
  const subtitle = t('amu.corr.subtitle');
  return (
    <ChartCard
      id="amu-correlation"
      title={title}
      subtitle={subtitle}
      source={figs ? t('amu.source', { report, figs }) : report}
      dataset="antibiotic_use"
      precision={points}
      status={status}
      chartRef={ref}
      tableRows={panels.flatMap(({ c, fit, printed, computed }) =>
        c.points.map((p) => ({
          [t('amu.col.figure')]: c.figure,
          [t('common.year')]: p.year,
          [`x: ${short(c.xSubject)}`]: p.x,
          [`y: ${c.yPhenotype} %R`]: p.y,
          [t('amu.col.precision')]: t(`precision.${p.precision}`),
          [t('amu.corr.fitCol')]: fit ? `${printed ? t('amu.corr.printed') : t('amu.corr.computed')} R² ${fit.r2.toFixed(3)}` : '—',
          [t('amu.corr.olsCol')]: computed ? `R² ${computed.r2.toFixed(3)}` : '—',
        })),
      )}
      fileName="twamr-amu-use-vs-resistance"
      link={link}
      height={height}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
      <div className={k.chartNote}>
        <span>{t('amu.corr.caveat')}</span>
        <span>{t('amu.corr.yearsNote')}</span>
        <a href="#/resistance?phenotype=CRAB,CRE,VRE">{t('amu.corr.resistanceLink')} →</a>
      </div>
    </ChartCard>
  );
}
