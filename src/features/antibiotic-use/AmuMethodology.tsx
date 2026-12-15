import { REPO_URL } from '../../app/url';
import { useChartTheme } from '../../components/chart/useChartTheme';
import { useT } from '../../i18n';
import { MethodDrawer } from '../international/kit/Kit';
import k from '../international/kit/kit.module.css';
import { AWARE_ORDER } from './amuData';
import { AMU_PDF_FILE, ATC_DDD_URL, AWARE_COLORS, AWARE_URL, TW_CDC_AMU_URL, awareKey, useAmu } from './amuUi';

const ATC_ROWS = ['ABX', 'J01', 'J01A', 'J01C', 'J01D', 'J01E', 'J01F', 'J01G', 'J01M', 'J01X', 'A07AA', 'P01AB', 'J02', 'D01B', 'CARBAPENEMS', 'GLYCOPEPTIDES'];
export const rawUrl = (file: string) => `${REPO_URL}/blob/main/${file.split('/').map(encodeURIComponent).join('/')}`;

/** Methodology drawer for the real 2024 antibiotic-use report. */
export function AmuMethodology() {
  const t = useT();
  const ct = useChartTheme();
  const { env, short, long, reportUrl } = useAmu();
  const issues = env?.meta?.reportIssues;
  const summary = env?.meta?.precisionSummary;
  return (
    <MethodDrawer label={t('amu.method.button')} title={t('amu.method.title')}>
      <h3>{t('amu.method.sourceTitle')}</h3>
      <p>{t('amu.method.source')}</p>
      {summary && (
        <p>
          {t('amu.method.precision', { text: summary.text ?? 0, chart: summary.chart_estimate ?? 0 })}
        </p>
      )}
      <h3>{t('amu.method.dddTitle')}</h3>
      <dl>
        <dt>DDD</dt>
        <dd>{t('amu.method.ddd')}</dd>
        <dt>{t('amu.unitShort.DDD_per_1000_patient_days')}</dt>
        <dd>{t('amu.method.patientDays')}</dd>
        <dt>{t('amu.unitShort.DDD_per_1000_inhabitants_day')}</dt>
        <dd>{t('amu.method.inhabitants')}</dd>
      </dl>
      <p>{t('amu.method.noMix')}</p>
      <h3>{t('amu.method.atcTitle')}</h3>
      <div className={k.tableWrap}>
        <table className={k.table}>
          <thead>
            <tr>
              <th scope="col">{t('amu.col.code')}</th>
              <th scope="col">{t('amu.col.group')}</th>
            </tr>
          </thead>
          <tbody>
            {ATC_ROWS.map((c) => (
              <tr key={c}>
                <th scope="row">{c}</th>
                <td>{c === 'ABX' || c === 'CARBAPENEMS' || c === 'GLYCOPEPTIDES' ? `${short(c)} — ${t(`amu.method.def.${c}`)}` : long(c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{t('amu.method.otherJ01')}</p>
      <h3>{t('amu.method.awareTitle')}</h3>
      <p>{t('amu.method.aware')}</p>
      <ul>
        {AWARE_ORDER.map((a) => (
          <li key={a}>
            <span className={k.swatch} style={{ display: 'inline-block', marginRight: 6, background: AWARE_COLORS[ct.theme][a] }} />
            <strong>{t(`amu.aware.${awareKey(a)}`)}</strong> — {t(`amu.method.aware${awareKey(a)}`)}
          </li>
        ))}
      </ul>
      <p>{t('amu.method.target')}</p>
      <h3>{t('amu.method.routesTitle')}</h3>
      <p>{t('amu.method.routes')}</p>
      <h3>{t('amu.method.geoTitle')}</h3>
      <p>{t('amu.method.levels')}</p>
      <p>{t('amu.method.tiers')}</p>
      <p>{t('amu.method.regions')}</p>
      <h3>{t('amu.method.precisionTitle')}</h3>
      <p>{t('amu.method.precisionBody')}</p>
      {issues && ((issues.excludedFigures?.length ?? 0) > 0 || (issues.inconsistencies?.length ?? 0) > 0) && (
        <>
          <h3>{t('amu.method.issuesTitle')}</h3>
          <p>{t('amu.method.issuesLead')}</p>
          {issues.excludedFigures?.length ? (
            <>
              <p>
                <strong>{t('amu.method.excludedTitle')}</strong>
              </p>
              <ul>
                {issues.excludedFigures.map((x) => (
                  <li key={x.figure}>
                    <strong>{t('amu.figure', { fig: x.figure })}</strong> — <span lang="en">{x.reason}</span>
                  </li>
                ))}
              </ul>
              <p>
                <a href={rawUrl('data/curated/amu_exclusions.json')} target="_blank" rel="noreferrer">
                  amu_exclusions.json ↗
                </a>
              </p>
            </>
          ) : null}
          {issues.inconsistencies?.length ? (
            <>
              <p>
                <strong>{t('amu.method.inconsistTitle')}</strong>
              </p>
              <ul>
                {issues.inconsistencies.map((x) => (
                  <li key={x.series + x.years}>
                    <strong lang="en">
                      {x.series} ({x.years})
                    </strong>{' '}
                    — {t('amu.method.published', { which: x.published })} <span lang="en">{x.detail}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <p className={k.hint}>{t('amu.method.issuesLang')}</p>
        </>
      )}
      <h3>{t('amu.method.linksTitle')}</h3>
      <ul>
        <li>
          <a href={rawUrl(AMU_PDF_FILE)} target="_blank" rel="noreferrer">
            {t('amu.method.linkPdf')} ↗
          </a>
        </li>
        {reportUrl && (
          <li>
            <a href={reportUrl} target="_blank" rel="noreferrer">
              {t('amu.method.linkCdcPdf')} ↗
            </a>
          </li>
        )}
        <li>
          <a href={TW_CDC_AMU_URL} target="_blank" rel="noreferrer">
            {t('amu.method.linkCdc')} ↗
          </a>
        </li>
        <li>
          <a href={AWARE_URL} target="_blank" rel="noreferrer">
            {t('amu.method.linkAware')} ↗
          </a>
        </li>
        <li>
          <a href={ATC_DDD_URL} target="_blank" rel="noreferrer">
            {t('amu.method.linkAtc')} ↗
          </a>
        </li>
      </ul>
    </MethodDrawer>
  );
}
