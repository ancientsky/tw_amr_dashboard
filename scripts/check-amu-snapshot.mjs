// Run against the production preview: node scripts/check-amu-snapshot.mjs [base URL].
// Asserts that the four printed 2024 inpatient J01 densities of the Taiwan CDC antibiotic-use report
// (nationwide 749.0, medical centres 966.3, regional 791.2, district 463.1 DDD/1,000 patient-days)
// appear exactly in the KPI row of #/antibiotic-use, carry the "from report text" badge and the
// source link to PDF page 57, and do not change when page filters are applied.
import assert from 'node:assert/strict';
import { launchChromium } from './launch-browser.mjs';

const base = process.argv[2] ?? 'http://localhost:4173/tw_amr_dashboard/';
const browser = await launchChromium({ args: ['--no-sandbox'] });
const GEOS = ['all', 'medical_center', 'regional', 'district'];
const expected = ['749.0', '966.3', '791.2', '463.1'];
const cases = [
  { lang: 'zh-TW', width: 390, nation: '全國住院', badge: '取自內文' },
  { lang: 'en', width: 1280, nation: 'Inpatient, nationwide', badge: 'From report text' },
  { lang: 'ja', width: 390, nation: '全国・入院', badge: '本文から引用' },
];
const FILTERS = '&group=J01M&route=oral&years=2019-2020&view=route&basis=population&level=district&metric=share&regionset=outpatient';

async function officialValues(page) {
  const box = page.locator('#amu-official');
  await box.locator('[data-amu-official="district"]').waitFor();
  // AnimatedNumber exposes its final value as aria-label (the visible text tweens)
  return Promise.all(GEOS.map((g) => box.locator(`[data-amu-official="${g}"] [aria-label]`).first().getAttribute('aria-label')));
}

try {
  for (const { lang, width, nation, badge } of cases) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const path = `${base}#/antibiotic-use?lang=${lang}`;
    await page.goto(path);
    assert.deepEqual(await officialValues(page), expected, `${lang}: official values`);
    const box = page.locator('#amu-official');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.match(await box.locator('[data-amu-official="all"]').innerText(), new RegExp(nation));
    for (const g of GEOS) {
      const tile = await box.locator(`[data-amu-official="${g}"]`).innerText();
      assert.ok(tile.includes(badge), `${lang} ${g}: precision badge "${badge}" missing`);
      assert.ok(tile.includes('2024'), `${lang} ${g}: year missing`);
    }
    const card = page.locator('#amu-kpis');
    const href = await card.locator('a[href*="cdc.gov.tw"]').first().getAttribute('href');
    assert.match(href, /^https:\/\/www\.cdc\.gov\.tw\/Uploads\/files\/[^/]+\.pdf#page=57$/);
    const bounds = await box.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, `${lang} KPI row overflows viewport`);
    assert.doesNotMatch(await page.locator('main').innerText(), /模型估計|Model estimate|暫定モデル|provisional model/i, `${lang}: stale provisional notice`);

    await page.goto(`${path}${FILTERS}`);
    await page.waitForTimeout(300);
    assert.deepEqual(await officialValues(page), expected, `${lang}: filters must not change the official figures`);
    assert.deepEqual(errors, []);
    console.log(`${lang} (${width}px): exact values, precision badges, source link (p. 57) and filter isolation OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
