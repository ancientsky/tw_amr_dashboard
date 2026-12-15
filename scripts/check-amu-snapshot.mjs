// Run against the production preview: node scripts/check-amu-snapshot.mjs [base URL].
import assert from 'node:assert/strict';
import { launchChromium } from './launch-browser.mjs';

const base = process.argv[2] ?? 'http://localhost:4173/tw_amr_dashboard/';
const browser = await launchChromium({ args: ['--no-sandbox'] });
const expected = ['749.0', '966.3', '791.2', '463.1'];
const cases = [
  { lang: 'zh-TW', width: 390, nation: '全國', unit: '每千住院人日 DDD', notice: '模型估計值' },
  { lang: 'en', width: 1280, nation: 'Nationwide', unit: 'DDD per 1,000 inpatient days', notice: 'Model estimates' },
  { lang: 'ja', width: 390, nation: '全国', unit: '入院患者延べ1,000人日当たりのDDD', notice: '暫定' },
];

try {
  for (const { lang, width, nation, unit, notice } of cases) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const path = `${base}#/antibiotic-use?lang=${lang}`;
    const snapshot = page.locator('#amu-official');
    const table = snapshot.getByRole('table');
    await page.goto(path);
    await table.waitFor();
    const actual = await table.locator('tbody td').allTextContents();
    assert.deepEqual(actual, expected);
    assert.equal(await table.locator('tbody th').first().textContent(), nation);
    assert.equal(await table.locator('thead th').last().textContent(), unit);
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.match(await snapshot.getByRole('link').getAttribute('href'), /^https:\/\/www\.cdc\.gov\.tw\/Uploads\/files\/[^/]+\.pdf#page=57$/);
    assert.match(await page.locator('main').innerText(), new RegExp(notice));
    const bounds = await table.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, `${lang} table overflows viewport`);
    await page.goto(`${path}&level=district&metric=share&years=2019-2020`);
    await table.waitFor();
    assert.deepEqual(await table.locator('tbody td').allTextContents(), expected, 'model filters must not affect official figures');
    assert.deepEqual(errors, []);
    console.log(`${lang} (${width}px): exact values, provenance, scope, provisional notice, and filter isolation OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
