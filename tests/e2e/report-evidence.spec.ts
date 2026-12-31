import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for(const lang of languages){
  test(lang+' · compare reports with a separate attribution for each event',async({page})=>{
    await page.goto(lang+'/news/librelane-news/');
    const pairs=page.locator('[data-report-pair]');
    await expect(pairs).toHaveCount(2);
    for(const id of ['openlane2-preview','librelane-announcement']){
      const pair=page.locator('[data-report-pair="'+id+'"]');
      await expect(pair.locator('[data-report-edge]')).toHaveCount(2);
      await expect(pair.locator('.pair-limit')).toHaveCount(2);
      await expect(pair.locator('[data-report-edge=librelane-news] .pair-origin')).toHaveAttribute('href',/fossi\.foundation/);
    }
    await page.locator('[data-report-pair=openlane2-preview] .pair-subject').click();
    await expect(page.locator('[data-report-pair]')).toHaveCount(1);
    await expect(page.locator('[data-report-edge=openlane2-news]')).toContainText('Efabless');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });

  test(lang+' · reviewed selections link to matching archive periods',async({page})=>{
    for(const [id,period,until,total] of [
      ['layout-after-checks','day','2026-12-22',5],
      ['adc-evidence-week','week','2026-12-24',13],
      ['open-flows-july','month','2025-07-31',3],
    ] as const){
      await page.goto(lang+'/insights/'+id+'/');
      const link=page.locator('[data-selected="2"] a');
      await expect(link).toContainText('2 / '+total);
      await expect(page.locator('.pick-date').first()).toBeVisible();
      if(period==='month')await expect(page.locator('[data-insight-event=openlane2-preview]')).toContainText('2024-02');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await link.click();
      await expect(page.locator('[data-until]')).toHaveValue(until);
      await expect(page.locator('[data-entry]:visible')).toHaveCount(total);
      expect(new URL(page.url()).searchParams.get('period')).toEqual(period);
    }
  });
}

test('compare the six paired events and keep source roles through a locale switch',async({page})=>{
  for(const id of ['basilisk-release','efabless-closure','librelane-announcement','openlane2-preview','sg13-pll-submitted','tt-usa-2024']){
    await page.goto('en/events/'+id+'/');
    const links=page.locator('[data-report-pair] .pair-origin');
    await expect(links).toHaveCount(2);
    if(id==='tt-usa-2024')await expect(page.locator('[data-report-edge=tt09-design-news] .pair-byline')).toContainText('Retrospective');
    const urls=await links.evaluateAll(rows=>rows.map(a=>a.getAttribute('href')));
    await switchLanguage(page,'ja');
    await expect(links).toHaveCount(2);
    expect(await links.evaluateAll(rows=>rows.map(a=>a.getAttribute('href')))).toEqual(urls);
  }
});

test('a comparison reached from grouped news keeps the return window and leaves external sources alone',async({page})=>{
  await page.goto('en/news/?period=month&until=2025-07-31&view=events');
  await page.locator('[data-coverage=librelane-announcement] h2 a').click();
  await page.waitForLoadState('load');
  const edge=page.locator('[data-report-edge=librelane-news]');
  await expect(edge.locator('.pair-origin')).toHaveAttribute('href','https://fossi.foundation/blog/2025-08-17-librelane');
  await edge.locator('h3 a').click();
  await page.waitForLoadState('load');
  await page.locator('.crumb').click();
  await expect(page.locator('[data-until]')).toHaveValue('2025-07-31');
  await expect(page.locator('#entry-coverage-librelane-announcement')).toBeFocused();
});
