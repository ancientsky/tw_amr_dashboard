import { useMemo } from 'react';
import { useHashQuery, useQueryParam } from '../../app/hooks/useHashQuery';
import { PageHeader, Section } from '../../components/layout/PageHeader';
import { Field } from '../../components/ui/Field';
import { RangeSlider } from '../../components/ui/RangeSlider';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Select } from '../../components/ui/Select';
import { extentYears } from '../../data/select';
import { LEVELS, type AmuRoute, type AmuSetting, type Level } from '../../data/types';
import { useT } from '../../i18n';
import { FilterBar } from '../international/kit/Kit';
import { useYearRangeParam } from '../international/kit/hooks';
import k from '../international/kit/kit.module.css';
import { AmuAccessTier } from './AmuAccessTier';
import { AmuAware } from './AmuAware';
import { AmuCorrelation } from './AmuCorrelation';
import { RANK_SETTINGS, REGION_GEOS, availability, inpatientSubjects, populationSubjects, routesFor } from './amuData';
import { AmuKpis } from './AmuKpis';
import { AmuLevels, type LevelsView } from './AmuLevels';
import { AmuMethodology } from './AmuMethodology';
import { AmuNonJ01 } from './AmuNonJ01';
import { AmuPopulation } from './AmuPopulation';
import { AmuRegions, REGION_SETTINGS } from './AmuRegions';
import { AmuStacked, type AmuBasis, type AmuMetric } from './AmuStacked';
import { AmuSubclass, SUBCLASS_SETTINGS } from './AmuSubclass';
import { AmuTop5 } from './AmuTop5';
import { useAmu } from './amuUi';
import s from './amu.module.css';

const ROUTE_OPTS: readonly AmuRoute[] = ['all', 'oral', 'parenteral'];
const AREAS = ['all', ...REGION_GEOS];

/**
 * Route "/antibiotic-use" — Taiwan CDC 臺灣抗生素使用量監視年報 2024 (data 2015–2024).
 * URL state: group, route, years (filter bar) · view (levels card) · basis, level, area, metric
 * (composition) · regionset, classset, rankset, agent (card-local) · chart (deep link).
 */
export default function AntibioticUsePage() {
  const t = useT();
  const q = useHashQuery();
  const { env, short, report, subjectOrder } = useAmu();
  const records = env?.records;
  const avail = useMemo(() => availability(env), [env]);
  const bounds = useMemo(() => (records?.length ? extentYears(records) : undefined), [records]);
  const groups = useMemo(() => (records ? inpatientSubjects(records, subjectOrder) : []), [records, subjectOrder]);
  const popSubjects = useMemo(() => (records ? populationSubjects(records) : []), [records]);

  const [group, setGroup] = useQueryParam<string>('group', 'J01', groups.length ? groups : undefined);
  const [route, setRoute] = useQueryParam<AmuRoute>('route', 'all', ROUTE_OPTS);
  const [view, setView] = useQueryParam<LevelsView>('view', 'level', ['level', 'route']);
  const [years, setYears] = useYearRangeParam('years', bounds);
  const [basis] = useQueryParam<AmuBasis>('basis', 'inpatient', ['inpatient', 'population']);
  const [level] = useQueryParam<Level>('level', 'all', LEVELS);
  const [area] = useQueryParam<string>('area', 'all', AREAS);
  const metricRaw = q.get('metric');
  const metric: AmuMetric = metricRaw === 'share' ? 'share' : 'abs';
  const [regionSet, setRegionSet] = useQueryParam<AmuSetting>('regionset', 'inpatient', REGION_SETTINGS);
  const [classSet, setClassSet] = useQueryParam<AmuSetting>('classset', 'all', SUBCLASS_SETTINGS);
  const [rankSet, setRankSet] = useQueryParam<AmuSetting>('rankset', 'all', RANK_SETTINGS);
  const [agent, setAgent] = useQueryParam<string>('agent', 'ABX', popSubjects.length ? popSubjects : undefined);
  const link = (chart: string) => q.link({ chart });

  const routes = useMemo(() => (records ? routesFor(records, group) : ROUTE_OPTS), [records, group]);
  const issues = env?.meta?.reportIssues?.inconsistencies ?? [];
  const j01Issue = issues.find((x) => /J01 ·/.test(x.series) && !/A07AA/.test(x.series));
  const penIssue = issues.find((x) => /penicillin/i.test(x.series));
  const j01Note = j01Issue ? t('amu.issue.j01', { years: j01Issue.years }) : undefined;
  const years0 = env?.meta?.coverage?.dataYears;
  const span = years0?.length ? `${Math.min(...years0)}–${Math.max(...years0)}` : bounds ? `${bounds[0]}–${bounds[1]}` : '2015–2024';

  return (
    <div className={`container ${k.page}`}>
      <PageHeader
        eyebrow={t('pages.antibioticUse.eyebrow')}
        title={t('pages.antibioticUse.title')}
        subtitle={t('pages.antibioticUse.subtitle')}
        aside={<AmuMethodology />}
      />
      <p className={s.provenance} role="note">
        {t('amu.provenance', { report, span })}
      </p>

      <FilterBar label={t('amu.filters')}>
        <Select
          showLabel
          label={t('amu.groupLabel')}
          value={group}
          onChange={(v) => setGroup(v)}
          minWidth={220}
          options={groups.map((g) => ({ value: g, label: short(g) }))}
        />
        <Field label={t('amu.routeLabel')}>
          <SegmentedControl<AmuRoute>
            label={t('amu.routeLabel')}
            value={route}
            onChange={setRoute}
            options={ROUTE_OPTS.map((r) => ({
              value: r,
              label: t(`amu.route.${r}`),
              title: routes.includes(r) ? undefined : t('amu.levels.noRoute', { group: short(group) }),
            }))}
          />
        </Field>
        {bounds && years && (
          <RangeSlider className={k.filterGrow} label={t('common.years')} min={bounds[0]} max={bounds[1]} value={years} onChange={setYears} />
        )}
      </FilterBar>

      <div className={k.stack}>
        <AmuKpis link={link('amu-kpis')} />
        <AmuLevels group={group} route={route} view={view} years={years} onViewChange={setView} link={link('amu-levels')} issueNote={j01Note} />
        <div className={k.grid2wide + ' ' + k.grid2}>
          <AmuStacked
            basis={basis}
            level={level}
            area={area}
            metric={metric}
            years={years}
            onChange={(p) =>
              q.set({
                ...(p.basis ? { basis: p.basis === 'inpatient' ? null : p.basis } : {}),
                ...(p.level ? { level: p.level === 'all' ? null : p.level } : {}),
                ...(p.area ? { area: p.area === 'all' ? null : p.area } : {}),
                ...(p.metric ? { metric: p.metric === 'share' ? 'share' : null } : {}),
              })
            }
            link={link('amu-stacked')}
          />
          <AmuNonJ01 basis={basis} level={level} area={area} years={years} link={link('amu-non-j01')} />
        </div>
        {avail.regions && (
          <AmuRegions
            setting={regionSet}
            onSetting={setRegionSet}
            group={group}
            route={route}
            years={years}
            link={link('amu-regions')}
            issueNote={j01Note}
          />
        )}
        {avail.population && (
          <AmuPopulation subject={popSubjects.includes(agent) ? agent : (popSubjects[0] ?? 'ABX')} subjects={popSubjects} onSubject={setAgent} years={years} link={link('amu-population')} />
        )}
      </div>

      {(avail.aware || avail.subclass || avail.top5) && (
        <Section title={t('amu.sectionStewardship')}>
          <div className={k.stack}>
            <AmuAware years={years} hideWhenEmpty link={link('amu-aware')} />
            <div className={k.grid2}>
              <AmuAccessTier years={years} link={link('amu-access-tier')} />
              <AmuTop5 setting={rankSet} onSetting={setRankSet} years={years} link={link('amu-top5')} />
            </div>
            <AmuSubclass
              setting={classSet}
              onSetting={setClassSet}
              years={years}
              link={link('amu-subclass')}
              issueNote={penIssue ? t('amu.issue.penicillin', { years: penIssue.years }) : undefined}
            />
          </div>
        </Section>
      )}

      {avail.correlation && (
        <Section title={t('amu.sectionResistance')}>
          <AmuCorrelation link={link('amu-correlation')} />
        </Section>
      )}
    </div>
  );
}
