import { languageTags } from '../../site/src/lib/i18n';
import { navigate, switchLanguage } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

test('the statistics tables reconcile to the archive and lead to their records', async ({page}) => {
  const archive = loadArchive();
  await page.goto('zh/');
  await navigate(page, 'statistics');
  for (const lang of ['zh','zh-tw','en','ja'] as const) {
    await expect(page.locator('html')).toHaveAttribute('lang', languageTags[lang]);
    await expect(page.locator('[data-stat=events]')).toHaveText(String(archive.events.length));
    const years = await page.locator('[data-stat-year]').evaluateAll(rows =>
      rows.map(row=>[...row.querySelectorAll('td')].map(td=>Number(td.textContent))));
    expect(years.reduce((n,row)=>n+row[0],0)).toBe(archive.events.length);
    expect(years.reduce((n,row)=>n+row[1],0)).toBe(archive.news.length);
    await expect(page.locator('[data-stat-grade] .stat-item')).toHaveCount(archive.sources.length);
    await expect(page.locator('.stat-scroll a[href$="/tapeouts/tt01/"]')).toContainText('152');
    await expect(page.locator('.stat-scroll a[href$="/tapeouts/tt10/"]')).toHaveCount(0);
    const calls = page.locator('[data-stat-run=open]');
    await calls.locator('summary').click();
    await expect(calls.locator('a')).toHaveCount(archive.tapeouts.filter(t=>t.status==='open').length);
    await expect(calls.locator('a').first()).toHaveAttribute('href',/ttihp27a\/$/);
    const coded=new Set(archive.geography.filter(p=>p.region).map(p=>p.id));
    const expected=archive.events.filter(e=>(e.location && coded.has(e.location)) ||
      e.placeLinks?.some(link=>link.status==='documented' && coded.has(link.place)));
    const links=page.locator('[data-coverage]').first().locator('a');
    await expect(links).toHaveCount(expected.length);
    const paths=await links.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')!.split('/').at(-2)));
    expect(paths.sort()).toEqual(expected.map(e=>e.id).sort());
    const topic=page.locator('[data-stat-topic=eda]');
    const count=Number(await topic.locator('b').textContent());
    await topic.click();
    await expect(page.locator('[data-entry]:visible')).toHaveCount(count);
    await page.goBack();
    await page.locator('[data-stat-grade=S] summary').click();
    await page.locator('[data-stat-grade=S] .stat-item').first().click();
    await expect(page.locator('li:target .source-link')).toBeVisible();
    await page.goto(lang+'/statistics/');
    await switchLanguage(page,lang==='zh'?'zh-tw':lang==='zh-tw'?'en':lang==='en'?'ja':'zh');
  }
});
