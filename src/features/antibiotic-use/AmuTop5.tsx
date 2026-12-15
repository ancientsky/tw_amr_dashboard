import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { Select } from '../../components/ui/Select';
import type { AmuSetting } from '../../data/types';
import type { YearRange } from '../../data/select';
import { useT } from '../../i18n';
import { useNarrow } from '../international/kit/hooks';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import { RANK_SETTINGS, topGroups } from './amuData';
import { fmt1, groupColor, useAmu } from './amuUi';


/** Top-5 ATC groups per setting over time, as a bump chart (rank 1 on top). */
export function AmuTop5({ setting, onSetting, years, link }: { setting: AmuSetting; onSetting?: (s: AmuSetting) => void; years?: YearRange; link?: string }) {
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, long, setting: settingName, unit, source } = useAmu();
  const records = env?.records;
  const settings = useMemo(() => (records ? RANK_SETTINGS.filter((s) => (topGroups(records, s)?.ranks.length ?? 0) > 0) : []), [records]);
  const eff = settings.includes(setting) ? setting : (settings[0] ?? setting);
  const set = useMemo(() => (records ? topGroups(records, eff, 5, years) : null), [records, eff, years]);

  const height = narrow ? 320 : 340;
  const option = useMemo<EChartsOption>(() => {
    if (!set?.ranks.length) return {};
    const tok = ct.tokens;
    const last = set.years.length - 1;
    return {
      grid: { left: 8, right: narrow ? 64 : 200, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (p: unknown) => {
          const pp = p as { data: { key: string; year: number; rank: number; v: number | null } };
          const d = pp.data;
          if (!d) return '';
          return (
            tipTitle(`${long(d.key)}`) +
            tipRow(groupColor(d.key, ct.theme), `${d.year} · ${t('amu.top5.rank')}`, `#${d.rank}`, true) +
            tipRow(undefined, t('common.value'), fmt1(d.v, t.locale)) +
            tipNote(unit(set.unit))
          );
        },
      },
      xAxis: { type: 'category', data: set.years.map(String), boundaryGap: false, axisLine: { show: false }, splitLine: { show: true, lineStyle: { color: tok.grid } } },
      yAxis: { type: 'value', inverse: true, min: 1, max: 5, interval: 1, axisLabel: { formatter: '#{value}' }, splitLine: { show: false } },
      series: set.ranks.map((r) => {
        const c = groupColor(r.key, ct.theme);
        return {
          type: 'line',
          name: short(r.key),
          data: set.years.map((y, i) => (r.rank[i] === null ? null : { value: r.rank[i], key: r.key, year: y, rank: r.rank[i], v: r.value[i] })),
          connectNulls: false,
          smooth: 0.25,
          symbol: 'circle',
          symbolSize: 9,
          lineStyle: { color: c, width: 3 },
          itemStyle: { color: c, borderColor: tok.surface, borderWidth: 2 },
          endLabel: { show: r.rank[last] !== null, formatter: narrow ? r.key : short(r.key), color: tok.ink2, fontSize: 11, fontWeight: 600, distance: 8 },
          emphasis: { focus: 'series', lineStyle: { width: 4.5 } },
          blur: { lineStyle: { opacity: 0.15 }, itemStyle: { opacity: 0.15 } },
        };
      }),
    } as EChartsOption;
  }, [set, ct, narrow, short, long, t, unit]);

  if (status === 'ready' && !settings.length) return null;
  const top = set?.ranks[0];
  const title = t('amu.top5.title');
  const subtitle = t('amu.top5.subtitle', { setting: settingName(eff), unit: set ? unit(set.unit) : '' });
  return (
    <ChartCard
      id="amu-top5"
      title={title}
      subtitle={subtitle}
      source={source(set?.points)}
      dataset="antibiotic_use"
      precision={set?.points}
      status={status === 'ready' && !set?.ranks.length ? 'empty' : status}
      chartRef={ref}
      tableRows={set?.ranks.map((r) => Object.fromEntries([[t('amu.col.group'), long(r.key)], ...set.years.map((y, i) => [String(y), r.rank[i]])]))}
      csvRows={set?.ranks.flatMap((r) => set.years.map((y, i) => ({ year: y, setting: eff, subject: r.key, rank: r.rank[i], value: r.value[i], unit: set.unit })))}
      fileName={`twamr-amu-top5-${eff}`}
      link={link}
      keyNumber={top && set ? { value: short(top.key), label: `#1 · ${settingName(eff)} · ${set.years[set.years.length - 1]}` } : undefined}
      height={height}
      actions={
        onSetting && settings.length > 1 ? (
          <Select
            label={t('amu.top5.settingLabel')}
            value={eff}
            onChange={onSetting}
            options={settings.map((s) => ({ value: s, label: settingName(s) }))}
            minWidth={180}
          />
        ) : undefined
      }
      footer={<span>{t('amu.top5.note')}</span>}
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
    </ChartCard>
  );
}
