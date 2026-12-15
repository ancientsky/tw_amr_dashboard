import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { mix, textOn } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import type { AmuRoute, AmuSetting } from '../../data/types';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { regionMatrix, regionRoutes, regionSubjects } from './amuData';
import { fmt1, useAmu } from './amuUi';

export const REGION_SETTINGS: readonly AmuSetting[] = ['inpatient', 'all', 'outpatient'];

/**
 * Six NHI regions × years heat table for one ATC group: inpatient patient-day density
 * (block D) or population density for all settings / outpatient (block B). The nationwide row
 * is the separately printed national value, never a sum of regions.
 */
export function AmuRegions({
  setting,
  onSetting,
  group,
  route,
  years,
  link,
  issueNote,
}: {
  setting: AmuSetting;
  onSetting?: (s: AmuSetting) => void;
  group: string;
  route: AmuRoute;
  years?: YearRange;
  link?: string;
  issueNote?: string;
}) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, long, geo, unit, setting: settingName, source, subjectOrder } = useAmu();
  const records = env?.records;

  const settings = useMemo(() => REGION_SETTINGS.filter((s) => records?.some((r) => r.geoType === 'region' && r.setting === s)), [records]);
  const eff = settings.includes(setting) ? setting : (settings[0] ?? setting);
  const subjects = useMemo(() => {
    const list = records ? regionSubjects(records, eff) : [];
    return list.sort((a, b) => subjectOrder.indexOf(a) - subjectOrder.indexOf(b));
  }, [records, eff, subjectOrder]);
  const subject = subjects.includes(group) ? group : subjects.includes('J01') ? 'J01' : subjects.includes('ABX') ? 'ABX' : (subjects[0] ?? group);
  const routes = useMemo(() => (records ? regionRoutes(records, eff, subject) : []), [records, eff, subject]);
  const effRoute: AmuRoute = routes.includes(route) ? route : 'all';
  const m = useMemo(() => (records ? regionMatrix(records, eff, subject, effRoute, years) : null), [records, eff, subject, effRoute, years]);

  const rowsN = m?.rows.length ?? 7;
  const height = rowsN * (narrow ? 30 : 34) + 70;
  const option = useMemo<EChartsOption>(() => {
    if (!m?.rows.length) return {};
    const tok = ct.tokens;
    const vals = m.rows.flatMap((r) => r.data).filter((v): v is number => v !== null);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const accent = ct.theme === 'dark' ? '#3fb583' : '#0e7c5b';
    const low = ct.theme === 'dark' ? mix(tok.surface, accent, 0.12) : mix('#ffffff', accent, 0.08);
    const cats = m.rows.map((r) => geo(r.geo));
    const mid = mix(low, accent, 0.5);
    const colorAt = (v: number) => {
      const f = hi > lo ? (v - lo) / (hi - lo) : 0;
      return f <= 0.5 ? mix(low, mid, f * 2) : mix(mid, accent, (f - 0.5) * 2);
    };
    const data: { value: [number, number, number | null]; label?: { color: string } }[] = [];
    m.rows.forEach((r, yi) => r.data.forEach((v, xi) => data.push({ value: [xi, yi, v], label: v === null ? undefined : { color: textOn(colorAt(v)) } })));
    const digits = hi >= 100 ? 0 : 1;
    return {
      grid: { left: 4, right: 8, top: 8, bottom: 40, containLabel: true },
      tooltip: {
        confine: true,
        formatter: (p: unknown) => {
          const d = (p as { value: [number, number, number | null] }).value;
          const row = m.rows[d[1]];
          const pt = row?.points.find((x) => x.year === m.years[d[0]]);
          if (!row || !pt) return '';
          return (
            tipTitle(`${geo(row.geo)} · ${m.years[d[0]]}`) +
            tipRow(undefined, short(subject), `${pt.precision === 'chart_estimate' ? '≈ ' : ''}${fmt1(pt.value, t.locale)}`, true) +
            tipNote(`${unit(m.unit)} · ${t('amu.col.figure')} ${pt.figure}`)
          );
        },
      },
      xAxis: { type: 'category', data: m.years.map(String), splitArea: { show: false }, axisLine: { show: false } },
      yAxis: {
        type: 'category',
        data: cats,
        inverse: true,
        axisLine: { show: false },
        axisLabel: {
          color: tok.ink2,
          formatter: (v: string, i: number) => (m.rows[i]?.geo === 'all' ? `{b|${v}}` : v),
          rich: { b: { fontWeight: 700, color: tok.ink } },
        },
      },
      visualMap: {
        min: lo,
        max: hi,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemWidth: 10,
        itemHeight: 120,
        text: [fmt1(hi, t.locale), fmt1(lo, t.locale)],
        textStyle: { color: tok.ink3, fontSize: 10.5 },
        inRange: { color: [low, mid, accent] },
      },
      series: [
        {
          type: 'heatmap',
          data,
          itemStyle: { borderColor: tok.surface, borderWidth: 2, borderRadius: 4 },
          label: {
            show: !narrow,
            fontSize: 10,
            formatter: (p: { value: [number, number, number | null] }) =>
              p.value[2] === null ? '' : new Intl.NumberFormat(t.locale, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(p.value[2]),
          },
          emphasis: { itemStyle: { borderColor: tok.ink, borderWidth: 1 } },
        },
      ],
    } as EChartsOption;
  }, [m, ct, narrow, geo, short, subject, t, unit]);

  const points = m?.rows.flatMap((r) => r.points) ?? [];
  const title = t('amu.regions.title', { group: short(subject) });
  const subtitle =
    t('amu.regions.subtitle', { name: long(subject), setting: settingName(eff), route: t(`amu.route.${effRoute}`), unit: m ? unit(m.unit) : '' }) +
    (subject !== group ? ` · ${t('amu.regions.groupFallback', { group: short(group) })}` : '');
  const showIssue = issueNote && eff === 'inpatient' && subject === 'J01';
  return (
    <ChartCard
      id="amu-regions"
      title={title}
      subtitle={subtitle}
      source={source(points)}
      dataset="antibiotic_use"
      precision={points}
      status={status === 'ready' && m && !m.rows.length ? 'empty' : status}
      chartRef={ref}
      tableRows={m?.rows.map((r) => Object.fromEntries([[t('amu.col.geo'), geo(r.geo)], ...m.years.map((y, i) => [String(y), r.data[i]])]))}
      csvRows={m?.rows.flatMap((r) => r.points.map((p) => ({ year: p.year, setting: eff, geo: r.geo, route: effRoute, subject, value: p.value, unit: m.unit, precision: p.precision, figure: p.figure })))}
      fileName={`twamr-amu-regions-${eff}-${subject}-${effRoute}`}
      link={link}
      height={height}
      actions={
        onSetting && settings.length > 1 ? (
          <div className={k.scrollX}>
            <SegmentedControl<AmuSetting>
              size="sm"
              label={t('amu.regions.settingLabel')}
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
