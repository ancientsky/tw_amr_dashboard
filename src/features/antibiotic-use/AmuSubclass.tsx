import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { CATEGORICAL } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { fmtPct } from '../../data/format';
import type { AmuSetting } from '../../data/types';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { CEPHALOSPORIN_SUBCLASSES, PENICILLIN_SUBCLASSES, round1, subclassShares, type SubclassFamily } from './amuData';
import { SUBCLASS_SLOTS, panelBox, panelsHeight, useAmu } from './amuUi';

export const SUBCLASS_SETTINGS: readonly AmuSetting[] = ['all', 'inpatient', 'outpatient'];
const FAMILIES: SubclassFamily[] = ['penicillin', 'cephalosporin'];

/** Fixed colour per sub-class code (colour follows the entity within its family). */
function subColor(code: string, theme: 'light' | 'dark'): string {
  const list: readonly string[] = code.startsWith('J01C') ? PENICILLIN_SUBCLASSES : CEPHALOSPORIN_SUBCLASSES;
  const i = list.indexOf(code);
  return CATEGORICAL[theme][i >= 0 ? SUBCLASS_SLOTS[i] : 7];
}

/** Penicillin (J01CA/CE/CF/CR) and cephalosporin generation (J01DB…DI) shares as 100 % stacked bars. */
export function AmuSubclass({
  setting,
  onSetting,
  years,
  link,
  issueNote,
}: {
  setting: AmuSetting;
  onSetting?: (s: AmuSetting) => void;
  years?: YearRange;
  link?: string;
  issueNote?: string;
}) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, setting: settingName, source } = useAmu();
  const records = env?.records;
  const settings = useMemo(() => SUBCLASS_SETTINGS.filter((s) => records?.some((r) => r.subjectKind === 'subclass' && r.setting === s)), [records]);
  const eff = settings.includes(setting) ? setting : (settings[0] ?? setting);

  const panels = useMemo(
    () => (records ? FAMILIES.map((f) => ({ family: f, set: subclassShares(records, f, eff, years) })).filter((p) => p.set.cats.length) : []),
    [records, eff, years],
  );

  const cols = narrow ? 1 : Math.min(2, panels.length || 1);
  const panelH = narrow ? 230 : 270;
  const height = panelsHeight(panels.length, cols, panelH, 8, 44);

  const option = useMemo<EChartsOption>(() => {
    if (!panels.length) return {};
    const tok = ct.tokens;
    const grids: Record<string, unknown>[] = [];
    const titles: Record<string, unknown>[] = [];
    const legends: Record<string, unknown>[] = [];
    const xAxis: Record<string, unknown>[] = [];
    const yAxis: Record<string, unknown>[] = [];
    const series: Record<string, unknown>[] = [];
    panels.forEach((p, i) => {
      const box = panelBox(i, cols, { panelH, top: 8, gapY: 44, titleH: 44 });
      grids.push(box.grid);
      titles.push({ text: t(`amu.subclass.${p.family}`), ...box.title, textStyle: { fontSize: 12.5, fontWeight: 650, color: tok.ink } });
      legends.push({ data: p.set.cats.map((c) => c.key), left: box.title.left, top: box.title.top + 20, width: box.title.width, itemGap: 10, textStyle: { fontSize: 11 } });
      xAxis.push({ type: 'category', gridIndex: i, data: p.set.years.map(String), axisLabel: { fontSize: 10.5 } });
      yAxis.push({ type: 'value', gridIndex: i, max: 100, splitNumber: 2, axisLabel: { formatter: '{value}%', fontSize: 10.5 } });
      p.set.cats.forEach((c, ci) => {
        series.push({
          type: 'bar',
          name: c.key,
          xAxisIndex: i,
          yAxisIndex: i,
          stack: `f${i}`,
          barMaxWidth: 22,
          data: c.data.map((v) => (v === null ? null : { value: v, panel: i })),
          itemStyle: { color: subColor(c.key, ct.theme), borderColor: tok.surface, borderWidth: 1, borderRadius: ci === p.set.cats.length - 1 ? [3, 3, 0, 0] : 0 },
          emphasis: { focus: 'series' },
        });
      });
    });
    return {
      title: titles,
      legend: legends,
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
          const est = pn.set.cats.some((c) => c.points.find((x) => x.year === pn.set.years[i])?.precision === 'chart_estimate');
          return (
            tipTitle(`${t(`amu.subclass.${pn.family}`)} · ${settingName(eff)} · ${pn.set.years[i]}`) +
            pn.set.cats
              .filter((c) => c.data[i] !== null)
              .slice()
              .reverse()
              .map((c) => tipRow(subColor(c.key, ct.theme), short(c.key), fmtPct(c.data[i], t.locale)))
              .join('') +
            (est ? tipNote(t('amu.estNote')) : '')
          );
        },
      },
      series,
    } as EChartsOption;
  }, [panels, ct, cols, panelH, t, short, settingName, eff]);

  if (status === 'ready' && !panels.length && !settings.length) return null;
  const points = panels.flatMap((p) => p.set.cats.flatMap((c) => c.points));
  const title = t('amu.subclass.title');
  const subtitle = t('amu.subclass.subtitle', { setting: settingName(eff) });
  const showIssue = issueNote && eff === 'inpatient';
  return (
    <ChartCard
      id="amu-subclass"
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
            [t('amu.col.family'), t(`amu.subclass.${p.family}`)],
            [t('common.year'), y],
            ...p.set.cats.map((c) => [short(c.key), c.data[i] === null ? null : round1(c.data[i] as number)]),
          ]),
        ),
      )}
      fileName={`twamr-amu-subclass-${eff}`}
      link={link}
      height={height}
      actions={
        onSetting && settings.length > 1 ? (
          <div className={k.scrollX}>
            <SegmentedControl<AmuSetting>
              size="sm"
              label={t('amu.subclass.settingLabel')}
              value={eff}
              onChange={onSetting}
              options={settings.map((s) => ({ value: s, label: settingName(s) }))}
            />
          </div>
        ) : undefined
      }
      footer={showIssue ? <span className={k.hint}>{issueNote}</span> : undefined}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
