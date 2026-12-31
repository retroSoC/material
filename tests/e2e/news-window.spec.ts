import {expect,test,type Page} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

const query=(page:Page)=>new URL(page.url()).searchParams;
const rows=(page:Page)=>page.locator('.directory [data-entry]:visible');
const week='period=week&until=2026-12-24';

for(const lang of languages){
  test(lang+' · publication windows count distinct reports, related events and archive starts',async({page})=>{
    await page.goto(lang+'/news/?'+week);
    await expect(rows(page)).toHaveCount(13);
    await expect(page.locator('[data-span]')).toContainText('2026-12-18 – 2026-12-24');
    await expect(page.locator('[data-tally]')).toContainText(/13\D+14/);
    await expect(page.locator('[data-start-count]')).toContainText('22');
    await page.locator('[name=view][value=events]').check();
    await expect(page.locator('[data-coverage]')).toHaveCount(14);
    await page.locator('[data-news-period=month]').click();
    await page.locator('[data-until]').fill('2026-12-31');
    await expect(page.locator('[data-coverage]')).toHaveCount(29);
    await expect(page.locator('[data-tally]')).toContainText(/25\D+29/);
    await expect(page.locator('[data-start-count]')).toContainText('67');
    await page.locator('[data-news-period=day]').click();
    await page.locator('[data-until]').fill('2026-12-22');
    await expect(page.locator('[data-coverage]')).toHaveCount(5);
    await expect(page.locator('[data-start-count]')).toContainText('9');
    await page.locator('[name=view][value=""]').check();
    await expect(rows(page)).toHaveCount(5);
    await page.reload();
    await expect(rows(page)).toHaveCount(5);
    await expect(page.locator('[data-until]')).toHaveValue('2026-12-22');
    await page.locator('[data-later]').click();
    await expect(page.locator('[data-until]')).toHaveValue('2026-12-23');
    await page.goBack();
    await expect(page.locator('[data-until]')).toHaveValue('2026-12-22');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('empty week stays empty, navigation skips gaps and preserves project filters',async({page})=>{
  await page.goto('zh/news/?period=week&until=2026-12-31');
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('[data-window-note]')).toBeVisible();
  await expect(page.locator('[data-later]')).toBeDisabled();
  await page.locator('[data-earlier]').press('Enter');
  await expect(rows(page)).toHaveCount(13);
  await page.locator('[name=project]').selectOption('ysyx');
  await expect(page.locator('[data-earlier]')).toBeEnabled();
  await page.locator('[data-earlier]').click();
  expect(query(page).get('project')).toBe('ysyx');
  await expect(rows(page).first()).toBeVisible();
  await page.locator('.filter-panel .reset').click();
  await expect(page).toHaveURL(/\/zh\/news\/$/);
  await expect(rows(page)).toHaveCount(198);
  await page.locator('[data-latest-week]').click();
  await expect(rows(page)).toHaveCount(13);
  await page.locator('[name=year]').selectOption('2024');
  expect(query(page).toString()).toBe('year=2024');
});

test('event date scope, grouped links and language return round-trip the same selection',async({page})=>{
  await page.goto('en/news/?view=events&period=month&until=2024-02-29');
  await page.locator('[name=yearBasis][value=event]').check();
  const row=page.locator('[data-coverage=openlane2-preview]');
  await expect(row.locator('a[href*="/news/librelane-news/"]')).toBeVisible();
  await row.locator('h2 a').click();
  await page.waitForLoadState('load');
  await switchLanguage(page,'ja');
  await page.waitForLoadState('load');
  await page.locator('.crumb').click();
  await expect(row).toBeVisible();
  await expect(page.locator('[data-until]')).toHaveValue('2024-02-29');
  await expect(page.locator('[name=yearBasis][value=event]')).toBeChecked();
  await page.locator('[data-until]').fill('2024-02-28');
  await expect(row).toHaveCount(0);
  await expect(page.locator('#entry-omitted-openlane2-preview')).toHaveCount(1);
});

test('invalid date links stay invalid across languages and missing dates remain inspectable',async({page})=>{
  await page.goto('zh/news/?'+week+'&until=2026-12-23');
  await expect(rows(page)).toHaveCount(0);
  await switchLanguage(page,'en');
  await expect(page.locator('[data-until]')).toHaveAttribute('aria-invalid','true');
  await expect(rows(page)).toHaveCount(0);
  await page.locator('[data-latest-week]').click();
  await expect(rows(page)).toHaveCount(13);
  await page.locator('[data-omitted] summary').click();
  await expect(page.locator('[data-omitted] li')).toHaveCount(2);
  const item=page.locator('#entry-omitted-yanqihu-silicon');
  await item.click();
  await page.waitForLoadState('load');
  await page.locator('.crumb').click();
  await expect(item).toBeFocused();
  await expect(rows(page)).toHaveCount(13);
  await page.locator('[data-news-period=""]').click();
  await expect(rows(page)).toHaveCount(198);
});

test('shared cutoff retains subject, topic, region and grouped count across a language change',async({page})=>{
  const params='project=tiny-tapeout&topic=fabrication&region=us&view=events&period=day&until=2022-09-04';
  await page.goto('en/news/?'+params);
  await expect(page.locator('[data-coverage=tt01-opens]')).toBeVisible();
  await expect(page.locator('[data-coverage=tt01-closes]')).toBeVisible();
  await expect(page.locator('[data-tally]')).toContainText('1 report · 2 linked events');
  await switchLanguage(page,'zh-tw');
  for(const [key,value] of new URLSearchParams(params))expect(query(page).get(key)).toBe(value);
  await expect(page.locator('[data-tally]')).toContainText('1 篇報導 · 2 個關聯事件');
  await page.locator('[name=yearBasis][value=event]').check();
  await expect(page.locator('[data-coverage]')).toHaveCount(0);
  await page.locator('[data-earlier]').click();
  await expect(page.locator('[data-until]')).toHaveValue('2022-09-01');
  await expect(page.locator('[data-coverage]')).toHaveCount(1);
  await expect(page.locator('[data-coverage=tt01-closes]')).toBeVisible();
});

test('clearing a date retains search by event title and clearing a year restores all dates',async({page})=>{
  const all=page.locator('[data-news-period=""]');
  await page.goto('en/news/?q=closes&period=day&until=2022-09-04');
  const tt01=page.locator('#entry-tt01-on-mpw7');
  await expect(tt01).toBeVisible();
  await all.click();
  await expect(tt01).toBeVisible();
  expect(query(page).toString()).toBe('q=closes');
  await page.goto('en/news/?year=2024');
  await expect(all).toHaveAttribute('aria-pressed','false');
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed','true');
  expect(query(page).has('year')).toBe(false);
  await expect(rows(page)).toHaveCount(198);
  await page.locator('[data-latest-week]').click();
  await expect(page.locator('#entry-omitted-yanqihu-silicon')).toContainText('Undated · ');
});
