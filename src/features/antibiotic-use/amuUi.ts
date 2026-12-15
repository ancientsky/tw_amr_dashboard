import { useMemo } from 'react';
import { CATEGORICAL, MUTED } from '../../components/chart/palette';
import { localized } from '../../data/format';
import { useDataset } from '../../data/load';
import type { AmuEnvelope, AmuUnit, AwareCategory } from '../../data/types';
import { hashParam } from '../international/kit/util';
import type { ThemeName } from '../../styles/tokens';
import { useT } from '../../i18n';
import { figuresOf } from './amuData';

/** Report PDF in the repository (raw/) and the Taiwan CDC landing page. */
export const AMU_PDF_FILE = 'raw/臺灣抗生素使用量監視年報(2024年).pdf';
export const TW_CDC_AMU_URL = 'https://www.cdc.gov.tw/Category/Page/tx7G1t-G3lyodZ8m8uoYMA';
export const AWARE_URL = 'https://www.who.int/publications/i/item/WHO-MHP-HPS-EML-2023.04';
export const ATC_DDD_URL = 'https://atcddd.fhi.no/atc_ddd_index/';

/**
 * AWaRe colour families (semantic green / amber / red + violet for "not recommended";
 * "Other" uses the muted context grey). dataviz validator: light CVD ΔE 8.3 PASS,
 * dark worst ΔE 7.0 (6–8 band → always with legend, table view and 2px gaps).
 */
export const AWARE_COLORS: Record<ThemeName, Record<AwareCategory, string>> = {
  light: { Access: '#16946a', Watch: '#b97a0a', Reserve: '#c43a4d', 'Not recommended': '#7d5ce5', Other: MUTED.light },
  dark: { Access: '#139466', Watch: '#c08410', Reserve: '#e04a5c', 'Not recommended': '#8262ec', Other: '#5d7268' },
};

/** i18n-safe key for an AWaRe category ("Not recommended" → NotRecommended). */
export const awareKey = (c: string) => (c === 'Not recommended' ? 'NotRecommended' : c.replace(/\s+/g, ''));

/** Shared data + naming helpers for every antibiotic-use card. */
export function useAmu(fixtureFallback?: boolean) {
  const t = useT();
  const { data, status, isFixture } = useDataset('antibiotic_use', { fixtureFallback });
  const env = data as AmuEnvelope | null;
  const helpers = useMemo(() => {
    const subjects = env?.dims?.subjects ?? [];
    const subjectOrder = subjects
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((d) => d.code);
    const has = (key: string) => t(key) !== key;
    /** Short legend name, e.g. "Penicillins (J01C)". */
    const short = (code: string) => {
      const k = `amu.short.${code}`;
      if (has(k)) return t(k);
      const d = subjects.find((s) => s.code === code);
      return d ? localized(d.name, t.locale) : code;
    };
    /** Long name from the report's dims (falls back to the short name). */
    const long = (code: string) => {
      const d = subjects.find((s) => s.code === code);
      return d ? localized(d.name, t.locale) : short(code);
    };
    const geo = (code: string) => (has(`amu.geo.${code}`) ? t(`amu.geo.${code}`) : code);
    const setting = (code: string) => (has(`amu.setting.${code}`) ? t(`amu.setting.${code}`) : code);
    const unit = (u: AmuUnit | string) => (has(`amu.unit.${u}`) ? t(`amu.unit.${u}`) : u);
    const unitShort = (u: AmuUnit | string) => (has(`amu.unitShort.${u}`) ? t(`amu.unitShort.${u}`) : u);
    const aware = (c: string) => t(`amu.aware.${awareKey(c)}`);
    const report = env?.sources?.[0] ? localized(env.sources[0].title, t.locale) : t('amu.reportTitle');
    const reportUrl = env?.sources?.[0]?.url;
    /** "Taiwan CDC Antimicrobial Use … 2024, Fig. 4-1-1A, 4-1-2A" */
    const source = (points?: readonly { figure?: string }[], extraFigures: string[] = []) => {
      const figs = [...new Set([...figuresOf(points ?? []), ...extraFigures])].sort((a, b) =>
        a.localeCompare(b, 'en', { numeric: true }),
      );
      if (!figs.length) return report;
      const list = figs.length > 4 ? `${figs[0]} … ${figs[figs.length - 1]}` : figs.join(t('amu.figSep'));
      return t('amu.source', { report, figs: list });
    };
    return { subjectOrder, short, long, geo, setting, unit, unitShort, aware, report, reportUrl, source };
  }, [env, t]);
  return { env, status, isFixture, ...helpers };
}

/** Extra embed/page param read from props first, then the hash (embed.html#/?chart=…&group=J01). */
export function param<T extends string>(value: T | undefined, key: string, allowed: readonly T[], fallback: T): T {
  if (value && allowed.includes(value)) return value;
  const h = hashParam(key) as T | undefined;
  return h && allowed.includes(h) ? h : fallback;
}

export function fmt1(v: number | null | undefined, locale: string): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
}

/** Position of panel i in an ECharts small-multiples layout (grid + panel title). */
export function panelBox(
  i: number,
  cols: number,
  o: { panelH: number; top: number; gapY?: number; titleH?: number },
): { grid: Record<string, unknown>; title: { left: string; top: number; width: string } } {
  const gapY = o.gapY ?? 40;
  const titleH = o.titleH ?? 22;
  const c = i % cols;
  const r = Math.floor(i / cols);
  const leftPct = (c * 100) / cols;
  const left = `${leftPct + (c ? 3 : 0.5)}%`;
  const top = o.top + r * (o.panelH + gapY);
  return {
    grid: { left, width: `${100 / cols - 4}%`, top: top + titleH, height: o.panelH - titleH, containLabel: true },
    title: { left, top, width: `${100 / cols - 5}%` },
  };
}

export const panelsHeight = (n: number, cols: number, panelH: number, top: number, gapY = 40) =>
  top + Math.ceil(Math.max(1, n) / cols) * (panelH + gapY) - gapY + 8;

/**
 * Fixed categorical slot per ATC group (colour follows the entity in every chart). Slots 2 (amber)
 * and 4 (ochre) are close in hue, so groups that sit next to each other never share that pair.
 */
const GROUP_SLOT: Record<string, number> = { J01A: 0, J01C: 1, J01D: 2, J01E: 3, J01F: 5, J01G: 7, J01M: 6, A07AA: 4 };
export function groupColor(code: string, theme: ThemeName): string {
  const i = GROUP_SLOT[code];
  if (i !== undefined) return CATEGORICAL[theme][i];
  if (code === 'P01AB') return theme === 'dark' ? '#6f8a7d' : '#7c8f86';
  return MUTED[theme];
}

/** Hospital level / healthcare tier slots (clinic skips the ochre slot next to regional amber). */
const GEO_SLOT: Record<string, number> = { all: 0, medical_center: 1, regional: 2, district: 3, clinic: 5 };
export const geoColor = (geo: string, theme: ThemeName): string => CATEGORICAL[theme][GEO_SLOT[geo] ?? 7];

/** Sub-class slots within a family (five at most: jade, blue, amber, violet, teal). */
export const SUBCLASS_SLOTS = [0, 1, 2, 3, 5];
