import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for(const lang of languages){
  test(lang+' · open a dated review, follow an update and preview the separate insight feed',async({page})=>{
    await page.goto(lang+'/');
    await expect(page.locator('[data-week-link]')).toContainText('2026-12-18 – 2026-12-24');
    await expect(page.locator('[data-pick]')).toHaveCount(3);
    await expect(page.locator('[data-update]')).toHaveCount(2);
    await page.locator('[data-week-link]').click();
    await expect(page.locator('[data-entry]:visible')).toHaveCount(13);
    await page.goBack();
    await page.locator('[data-update]').first().click();
    await expect(page.locator('[data-report-pair]')).toHaveCount(1);
    await page.goto(lang+'/');
    await page.locator('.roundup .feed-link').click();
    await expect(page.locator('#insight-feeds')).toBeVisible();
    await expect(page.locator('[data-insight-feed]')).toHaveCount(0);
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('report correction stays on the chosen event, report and source even after translation',async({page})=>{
  await page.goto('en/insights/open-flows-july/');
  await page.locator('[data-insight-event=openlane2-preview] [data-correct-report]').click();
  await expect(page.locator('#correct-report-event')).toHaveValue('openlane2-preview');
  await expect(page.locator('#correct-original')).toHaveAttribute('href',/fossi\.foundation\/blog\/2025-08-17-librelane/);
  await page.selectOption('#correct-report-event','librelane-announcement');
  await page.locator('#correction header button').click();
  await switchLanguage(page,'zh-tw');
  await page.locator('#correction summary').click();
  await expect(page.locator('#correct-report-event')).toHaveValue('librelane-announcement');
  await page.fill('#correct-note','Check the announcement date.');
  await page.fill('#correct-url','https://example.org/update');
  await page.click('#correction form button[type=submit]');
  await expect(page.locator('#correct-result textarea')).toHaveValue(/librelane-news[\s\S]*librelane-announcement[\s\S]*fossi\.foundation/);
  await expect(page.locator('#correct-result a')).toHaveCount(0);
});

test('unknown, duplicate or mixed correction parameters stay unavailable',async({page})=>{
  for(const query of ['reportEvent=tt01-opens','reportEvent=','reportEvent=openlane2-preview&reportEvent=librelane-announcement','reportEvent=openlane2-preview&design=fake']){
    await page.goto('en/news/librelane-news/?'+query+'#correction');
    await expect(page.locator('#correct-source')).toBeDisabled();
    await expect(page.locator('#correction button[type=submit]')).toBeDisabled();
    await page.locator('#correction header button').click();
    await switchLanguage(page,'ja');
    await expect(page.locator('#correct-source')).toBeDisabled();
  }
});
