import type { EChartsOption } from 'echarts';
import { useMemo, useRef } from 'react';
import { ChartCard } from '../../components/chart/ChartCard';
import { EChart, type EChartHandle } from '../../components/chart/EChart';
import { MUTED } from '../../components/chart/palette';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Select } from '../../components/ui/Select';
import { fmtPct } from '../../data/format';
import { LEVELS, type Level } from '../../data/types';
import type { ChartParams } from '../../embed/charts/common';
import { useT } from '../../i18n';
import { LegendSwatch } from '../international/kit/Kit';
import { useNarrow } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { tipNote, tipRow, tipTitle } from '../international/kit/util';
import {
  OTHER_J01,
  REGION_GEOS,
  composition,
  inpatientGeo,
  populationGeo,
  round1,
  toShares,
} from './amuData';
import { fmt1, groupColor, param, useAmu } from './amuUi';
import type { ThemeName } from '../../styles/tokens';

export type AmuMetric = 'abs' | 'share';
export type AmuBasis = 'inpatient' | 'population';
const AREAS = ['all', ...REGION_GEOS] as const;

export interface AmuStackedProps extends ChartParams {
  metric?: AmuMetric;
  basis?: AmuBasis;
  /** population-basis geo: all | NHI region */
  area?: string;
  onChange?: (patch: { metric?: AmuMetric; basis?: AmuBasis; level?: Level; area?: string }) => void;
}

/** Stack colour: fixed slot per ATC group (groupColor), derived "other" = muted grey. */
export function partColor(key: string, theme: ThemeName): string {
  return key === OTHER_J01 ? MUTED[theme] : groupColor(key, theme);
}

/**
 * ATC-group composition over time: stacked area of the charted J01 sub-groups plus a derived
 * "other J01" (= printed total − Σ charted groups), absolute or 100 % share.
 * Inpatient basis: DDD/1000 patient-days (national or hospital level, total = J01).
 * Population basis: all settings, DDD/1000 inhabitants/day (block B national/regional bars, total = ABX).
 */
export function AmuStacked(props: AmuStackedProps) {
  const { compact, link, fixtureFallback, years, onChange } = props;
  const t = useT();
  const ct = useChartTheme();
  const narrow = useNarrow();
  const ref = useRef<EChartHandle>(null);
  const { env, status, short, geo, unit, unitShort, source } = useAmu(fixtureFallback);
  const metric: AmuMetric = param<string>(props.metric, 'metric', ['share', 'abs', 'DID'], 'abs') === 'share' ? 'share' : 'abs';
  const basis = param<AmuBasis>(props.basis, 'basis', ['inpatient', 'population'], 'inpatient');
  const level: Level = param<Level>(props.level, 'level', LEVELS, 'all');
  const area = param<string>(props.area, 'area', AREAS, 'all');
  const inGeo = level !== 'all' ? level : area;
  const ref0 = basis === 'population' ? populationGeo(area) : inpatientGeo(inGeo);

  const model = useMemo(() => (env ? composition(env.records, ref0, years) : null), [env, ref0.setting, ref0.geo, ref0.geoType, years]); // eslint-disable-line react-hooks/exhaustive-deps
  const shares = useMemo(
    () => (model ? toShares(model.parts.map((p) => p.data), model.parts.some((p) => p.key === OTHER_J01) ? model.total : undefined) : []),
    [model],
  );
  const isShare = metric === 'share';
  const height = compact ? 300 : narrow ? 330 : 380;
  const geoName = basis === 'population' ? `${t('amu.setting.all')} · ${geo(area)}` : `${t('amu.setting.inpatient')} · ${geo(inGeo)}`;
  const label = (key: string) => (key === OTHER_J01 ? t('amu.stacked.other') : short(key));

  const option = useMemo<EChartsOption>(() => {
    if (!model || !model.parts.length) return {};
    const tok = ct.tokens;
    const ys = model.years;
    return {
      grid: { left: 4, right: 12, top: 32, bottom: 4, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (ps: unknown) => {
          const arr = ps as { dataIndex: number }[];
          const i = arr[0]?.dataIndex ?? -1;
          if (i < 0) return '';
          const rows = model.parts
            .map((p, kx) => ({ p, v: p.data[i], sh: shares[kx]?.[i] }))
            .filter((r) => r.v !== null)
            .reverse();
          return (
            tipTitle(`${ys[i]} · ${geoName}`) +
            (model.total[i] !== null
              ? tipRow(undefined, `${short(model.totalSubject)} ${t('amu.stacked.printed')}`, fmt1(model.total[i], t.locale), true)
              : '') +
            rows
              .map((r) => tipRow(partColor(r.p.key, ct.theme), label(r.p.key), `${fmt1(r.v, t.locale)} · ${fmtPct(r.sh ?? null, t.locale)}`))
              .join('') +
            tipNote(`${unit(ref0.unit)}${model.parts.some((p) => p.key === OTHER_J01) ? ` · ${t('amu.stacked.derivedNote', { total: model.totalSubject })}` : ''}`)
          );
        },
      },
      xAxis: { type: 'category', data: ys.map(String), boundaryGap: false },
      yAxis: {
        type: 'value',
        max: isShare ? 100 : undefined,
        axisLabel: { formatter: isShare ? '{value}%' : '{value}' },
        name: isShare ? undefined : unitShort(ref0.unit),
        nameTextStyle: { align: 'left' },
      },
      series: model.parts.map((p, kx) => {
        const c = partColor(p.key, ct.theme);
        return {
          id: p.key,
          name: label(p.key),
          type: 'line',
          stack: 'amu',
          data: (isShare ? shares[kx] : p.data).map((v) => (v === null || v === undefined ? null : round1(v))),
          showSymbol: false,
          symbolSize: 6,
          lineStyle: { width: 1.5, color: tok.surface },
          itemStyle: { color: c },
          areaStyle: { color: c, opacity: p.key === OTHER_J01 ? 0.75 : 0.92 },
          emphasis: { focus: 'series' },
        };
      }),
    } as EChartsOption;
  }, [model, shares, ct, isShare, t, short, unit, unitShort, geoName, ref0.unit]); // eslint-disable-line react-hooks/exhaustive-deps

  const points = useMemo(() => (model ? [...model.parts.flatMap((p) => p.points), ...model.totalPoints] : []), [model]);
  const tableRows = useMemo(() => {
    if (!model) return undefined;
    return model.years.map((y, i) => {
      const row: Record<string, string | number | null> = { [t('common.year')]: y };
      row[`${short(model.totalSubject)} ${t('amu.stacked.printed')}`] = model.total[i];
      model.parts.forEach((p, kx) => {
        row[label(p.key)] = isShare ? (shares[kx][i] === null ? null : round1(shares[kx][i] as number)) : p.data[i];
      });
      return row;
    });
  }, [model, shares, isShare, t, short]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = model && model.years.length ? model.years.length - 1 : -1;
  const lastTotal = last >= 0 ? model?.total[last] : null;
  const title = isShare ? t('amu.stacked.titleShare') : t('amu.stacked.title');
  const subtitle = t('amu.stacked.subtitle', { scope: geoName, unit: isShare ? '%' : unit(ref0.unit) });
  const hasOther = model?.parts.some((p) => p.key === OTHER_J01);

  const scopeValue = basis === 'population' ? `population:${area}` : `inpatient:${inGeo}`;
  const scopeOptions = [
    ...[...LEVELS, ...REGION_GEOS].map((l) => ({ value: `inpatient:${l}`, label: `${t('amu.setting.inpatient')} · ${geo(l)}` })),
    ...AREAS.map((a) => ({ value: `population:${a}`, label: `${t('amu.setting.all')} · ${geo(a)}` })),
  ];

  return (
    <ChartCard
      id="amu-stacked"
      title={title}
      subtitle={subtitle}
      source={source(points) + (basis === 'population' ? ` · ${t('amu.stacked.popSource')}` : '')}
      dataset="antibiotic_use"
      precision={points}
      status={status === 'ready' && model && !model.parts.length ? 'empty' : status}
      chartRef={ref}
      tableRows={tableRows}
      fileName={`twamr-amu-composition-${basis}-${basis === 'population' ? area : inGeo}-${metric}`}
      link={link}
      embed={{
        chart: 'amu-stacked',
        params: {
          basis: basis !== 'inpatient' ? basis : null,
          level: basis === 'inpatient' && level !== 'all' ? level : null,
          area: area !== 'all' && (basis === 'population' || level === 'all') ? area : null,
          metric: isShare ? 'share' : null,
        },
      }}
      keyNumber={
        lastTotal !== null && lastTotal !== undefined && model
          ? { value: fmt1(lastTotal, t.locale), label: `${short(model.totalSubject)} · ${geoName} · ${model.years[last]}` }
          : undefined
      }
      compact={compact}
      height={height}
      actions={
        onChange ? (
          <div className={k.actionsRow}>
            <Select
              label={t('amu.stacked.scopeLabel')}
              value={scopeValue}
              onChange={(v) => {
                const [b, g] = v.split(':');
                onChange(
                  b === 'population'
                    ? { basis: 'population', area: g, level: 'all' }
                    : (LEVELS as readonly string[]).includes(g)
                      ? { basis: 'inpatient', level: g as Level, area: 'all' }
                      : { basis: 'inpatient', level: 'all', area: g },
                );
              }}
              options={scopeOptions}
              minWidth={200}
            />
            <SegmentedControl<AmuMetric>
              size="sm"
              label={t('amu.stacked.metricLabel')}
              value={metric}
              onChange={(m) => onChange({ metric: m })}
              options={[
                { value: 'abs', label: t('amu.stacked.abs') },
                { value: 'share', label: t('amu.stacked.share') },
              ]}
            />
          </div>
        ) : undefined
      }
    >
      <EChart ref={ref} option={option} height={height} ariaLabel={`${title}. ${subtitle}`} notMerge />
      {!compact && model && (
        <div className={k.legend} style={{ padding: '8px 4px 0' }}>
          {model.parts.map((p) => (
            <LegendSwatch key={p.key} color={partColor(p.key, ct.theme)} label={label(p.key)} />
          ))}
        </div>
      )}
      {!compact && hasOther && (
        <p className={k.chartNote}>{t('amu.stacked.derivedNote', { total: model?.totalSubject ?? 'J01' })}</p>
      )}
    </ChartCard>
  );
}
