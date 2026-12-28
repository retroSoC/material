import { switchLanguage } from './navigation';
import {expect,test} from '@playwright/test';
import {loadArchive} from '../../tools/archive';

const data=loadArchive();
const expected=(geo:string)=>data.events.filter(e=>geo==='all'||
  (geo==='located'?!!e.location||e.placeLinks?.some(l=>l.status==='documented'):
    e.placeReview?.status===geo && !e.location && !e.placeLinks?.some(l=>l.status==='documented'))).map(e=>e.id).sort();

test('all atlas events, evidence groups and corrections are reachable across languages',async({page})=>{
  await page.goto('zh/atlas/');
  await expect(page.locator('.map-pin[data-region=bo]')).toHaveAttribute('aria-label',/玻利维亚/);
  const visible=page.locator('.atlas-event:visible');
  for(const geo of ['all','online','planned','insufficient','located']){
    await page.locator('[data-geo='+geo+']').press('Enter');
    const ids=expected(geo);
    await expect(visible).toHaveCount(ids.length);
    expect((await visible.evaluateAll(links=>links.map(a=>a.id.slice(6)))).sort()).toEqual(ids);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.locator('[data-geo=online]').click();
  await page.locator('#atlas-pico-workshop').click();
  await switchLanguage(page);
  await page.locator('.crumb').click();
  await expect(page.locator('#atlas-pico-workshop')).toBeFocused();
  await expect(page.locator('[data-geo=online]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-geo=insufficient]').click();
  await page.locator('li:has(#atlas-tool-opinion) .geo-correct').click();
  await expect(page.locator('#correction')).toHaveAttribute('open','');
  await expect(page.locator('#correction')).toHaveAttribute('data-id','tool-opinion');
  await page.goto('en/atlas/?geo=planned&year=2019');
  await expect(page.locator('#atlas-openroad-vlsid')).toBeVisible();
  await expect(page.locator('.atlas-grid')).toBeHidden();
  await page.locator('[data-geo-link=timeline]').click();
  await expect(page.locator('[data-entry=openroad-vlsid]')).toBeVisible();
  await expect(page.locator('[name=geo]')).toHaveValue('planned');
  await page.goto('en/atlas/?geo=online&geo=planned');
  await expect(page.locator('.atlas-empty')).toBeVisible();
  await expect(visible).toHaveCount(0);
});

test('cross-country role filters and follow links preserve one occurrence',async({page})=>{
  await page.goto('en/atlas/?region=hu&role=institution');
  await expect(page.locator('#atlas-spasics-launch')).toBeVisible();
  await page.locator('[data-geo-follow]').click();
  await expect(page.locator('#watch-region')).toHaveValue('hu');
  await expect(page.locator('#watch-place-role')).toHaveValue('institution');
  await expect(page.locator('#watch-preview')).toContainText('Hungary');
  await page.locator('#watch-form button.save').click();
  await expect(page.locator('#watch-rules button')).toHaveCount(1);
  await page.goto('en/atlas/?region=us&role=venue');
  await expect(page.locator('#atlas-spasics-launch')).toBeVisible();
  await page.locator('[data-geo-link=timeline]').click();
  await expect(page.locator('[data-entry=spasics-launch]')).toBeVisible();
  await page.goto('en/timeline/?region=hu&placeRole=venue');
  await expect(page.locator('[data-entry=spasics-launch]')).toBeHidden();
  await page.goto('zh/news/?region=it&placeRole=institution&view=events');
  await expect(page.locator('[data-coverage=croc-release]')).toBeVisible();
  await expect(page.locator('[data-coverage=mlem-tapeout]')).toHaveCount(0);
  await page.goto('zh/wiki/?region=it&placeRole=institution');
  await expect(page.locator('[data-entry=basilisk]')).toBeVisible();
  await page.goto('zh/timeline/?region=it&region=us');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
});

test('a year with no matching report cannot widen to all years',async({page})=>{
  await page.goto('zh/atlas/?year=1994');
  await page.locator('[data-geo-link=news][href*="year=1994"]').click();
  await expect(page.locator('[name=year]')).toHaveValue('1994');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
  await switchLanguage(page);
  await expect(page.locator('[name=year]')).toHaveValue('1994');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
});

test('unknown regions list exactly the participants of unlocated events',async({page})=>{
  const linked=new Set(data.events.filter(e=>!e.location&&!e.placeLinks?.some(p=>p.status==='documented'))
    .flatMap(e=>[e.entity,...e.related??[]]));
  await page.goto('zh/wiki/?region=unknown');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(linked.size);
  // The signed CNX response now links to an event without a confirmed location.
  await expect(page.locator('[data-entry=cnx-software]')).toBeVisible();
  const ids=await page.locator('[data-entry]:visible').evaluateAll(items=>items.map(e=>e.getAttribute('data-entry')));
  expect(ids.sort()).toEqual([...linked].sort());
  await switchLanguage(page);
  await expect(page.locator('[data-entry]:visible')).toHaveCount(linked.size);
});

test('a planned poster keeps its own source beside the affiliation and stays out of venue counts',async({page})=>{
  await page.goto('en/atlas/?region=br&role=institution');
  const row=page.locator('li:has(#atlas-ufjf-pixel-semic)');
  await expect(row).toBeVisible();
  await expect(row.locator('a.note-source')).toHaveAttribute('href',data.sources.find(s=>s.id==='ev81-semic')!.url);
  await page.locator('[name=role]').selectOption('venue');
  await expect(row).toBeHidden();
});
