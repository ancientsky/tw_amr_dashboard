import snapshot from '../../../data/source/transcribed/2024/amu_j01_inpatient.json';
import { Section } from '../../components/layout/PageHeader';
import { useT } from '../../i18n';
import k from '../international/kit/kit.module.css';

/** Official snapshot stays separate from provisional filters, charts, and exports. */
export function AmuOfficialSnapshot() {
  const t = useT();
  const { source, year, atc, records } = snapshot;
  const number = new Intl.NumberFormat(t.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const title = t('amu.official.title', { year, atc });
  return (
    <Section id="amu-official" title={title}>
      <p id="amu-official-scope">{t('amu.official.scope')}</p>
      <div className={k.tableWrap}>
        <table className={k.table} aria-label={title} aria-describedby="amu-official-scope">
          <thead>
            <tr>
              <th scope="col">{t('common.level')}</th>
              <th scope="col" className={k.num}>
                {t('amu.official.unit')}
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map(({ level, value }) => (
              <tr key={level}>
                <th scope="row">{t(level === 'all' ? 'amu.official.national' : `levels.${level}`)}</th>
                <td className={k.num}>{number.format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <a href={`${source.url}#page=${source.pdfPage}`} target="_blank" rel="noreferrer">
          {t('amu.official.source', { year: snapshot.reportYear, page: source.printedPage, figure: source.figure })}
        </a>
      </p>
    </Section>
  );
}
