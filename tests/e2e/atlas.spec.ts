import { navigate } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

const data = loadArchive();
const places=new Map(data.geography.map(g=>[g.id,g]));
function regions(e: typeof data.events[number]) {
  const refs=[e.location,...(e.placeLinks??[]).filter(l=>l.status==='documented').map(l=>l.place)];
  return new Set(refs.flatMap(id=>id && places.get(id)?.region ? [places.get(id)!.region!] : []));
}
const located = data.events.filter(e=>regions(e).size);
const codes=[...new Set(located.flatMap(e=>[...regions(e)]))].sort();

test('the map and country controls reconcile to the evidence list in both languages', async ({page})=>{
  await page.goto('zh/');
  await navigate(page, 'atlas');
  await expect(page.locator('[data-coverage-count]')).toHaveText(located.length+' / '+data.events.length);
  const visible = page.locator('[data-atlas-row]:visible');
  await expect(visible).toHaveCount(located.length);
  const countries = page.locator('.atlas-list button:visible');
  await expect(countries).toHaveCount(codes.length);
  const counts = await countries.locator('b').allTextContents();
  expect(counts.reduce((sum,n)=>sum+Number(n),0)).toBe(located.reduce((sum,e)=>sum+regions(e).size,0));
  await page.locator('[data-cluster]').click();
  await expect(visible).toHaveCount(located.length);
  await page.locator('.map-pin[data-region=pt]').press('Enter');
  await expect(visible).toHaveCount(2);
  await expect(page.locator('#atlas-porto-workshop')).toBeVisible();
  await page.locator('[name=role]').selectOption('venue');
  await page.locator('[name=year]').selectOption('2026');
  await page.locator('#atlas-porto-workshop').click();
  await expect(page.locator('.aliases')).toContainText('活动地点');
  await page.locator('.language').click();
  await expect(page.locator('.aliases')).toContainText('Venue');
  await page.locator('.crumb').click();
  await expect(page.locator('#atlas-porto-workshop')).toBeFocused();
  await expect(page.locator('[name=region]')).toHaveValue('pt');
  await expect(page.locator('[name=role]')).toHaveValue('venue');
  await expect(page.locator('[name=year]')).toHaveValue('2026');
  await expect(page.locator('[data-view=europe]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.atlas-evidence a:visible').first()).toHaveAttribute('href',/^https:/);
  await page.locator('[name=role]').selectOption('institution');
  await expect(visible).toHaveCount(0);
  await expect(page.locator('.atlas-empty')).toBeVisible();
  await page.locator('.atlas-empty button').click();
  await expect(page).toHaveURL(/en\/atlas\/$/);
  await expect(visible).toHaveCount(located.length);
});

test('filters persist on reload and unknown records stay off the map', async ({page})=>{
  await page.goto('en/atlas/?year=1983');
  await expect(page.locator('#atlas-magic-start')).toBeVisible();
  await page.goto('en/atlas/?year=9999');
  await expect(page.locator('.atlas-empty')).toBeVisible();
  await expect(page.locator('.atlas-land:not([data-level="0"])')).toHaveCount(0);
  await page.locator('.atlas-filters button').click();
  await page.locator('.atlas-list [data-region=us]').click();
  await page.locator('[name=role]').selectOption('institution');
  await page.locator('[name=topic]').selectOption('architecture');
  await page.reload();
  await expect(page.locator('#atlas-riscv-start')).toBeVisible();
  await expect(page.locator('#atlas-supercon-workshop')).toBeHidden();
  await page.locator('.language').click();
  await expect(page.locator('[name=topic]')).toHaveValue('architecture');
  await expect(page.locator('[name=region]')).toHaveValue('us');
  await page.locator('.atlas-overview a').click();
  await expect(page.locator('[name=topic]')).toHaveValue('architecture');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(
    data.events.filter(e=>!regions(e).size && e.topics?.includes('architecture')).length);
});

test('an unrepresented country never falls back to all matching records', async ({page})=>{
  for (const query of ['region=zz','region=xx','year=9999']) {
    const [field,value] = query.split('=');
    await page.goto('en/atlas/?'+query);
    await expect(page.locator('.atlas-empty')).toContainText('Insufficient data');
    await expect(page.locator('[data-atlas-row]:visible')).toHaveCount(0);
    await expect(page.locator('[name='+field+']')).toHaveValue(value);
    await page.locator('.language').click();
    await expect(page.locator('[name='+field+']')).toHaveValue(value);
    await expect(page.locator('.atlas-empty')).toContainText('数据不足');
    await expect(page.locator('[data-atlas-row]:visible')).toHaveCount(0);
  }
  await page.goto('en/events/uoft-two-designs/');
  await page.locator('.aliases a[href*="/atlas/"]').click();
  await expect(page.locator('[name=region]')).toHaveValue('ca');
  await expect(page.locator('[name=role]')).toHaveValue('institution');
  await expect(page.locator('#atlas-uoft-two-designs')).toBeVisible();
});

test('all regions have a keyboard control, with one row per international event',async({page})=>{
  await page.goto('zh/atlas/');
  await expect(page.locator('.map-pin[data-region=bo]')).toHaveAttribute('aria-label',/玻利维亚/);
  const pins=page.locator('.map-pin[data-region]');
  expect((await pins.evaluateAll(ns=>ns.map(n=>(n as HTMLElement).dataset.region))).sort()).toEqual(codes);
  await page.locator('.map-pin[data-region=bo]').press('Enter');
  await expect(page.locator('#atlas-umsa-sessions')).toBeVisible();
  await page.locator('.map-pin[data-region=sg]').press('Enter');
  await expect(page.locator('#atlas-singapore-museum')).toBeVisible();
  await page.locator('[data-cluster]').click();
  for(const code of ['ch','it']){
    await page.locator('.map-pin[data-region='+code+']').press('Enter');
    for(const id of ['basilisk-release','croc-release']){
      const row=page.locator('[data-atlas-row]:visible').filter({has:page.locator('#atlas-'+id)});
      await expect(row).toHaveCount(1);
      await expect(row.locator('.atlas-where strong:visible')).toHaveCount(1);
    }
  }
  await page.locator('#atlas-basilisk-release').click();
  await expect(page.locator('.aliases a[href*="/atlas/"]')).toHaveCount(2);
  await page.locator('.language').click();
  await page.locator('.crumb').click();
  await expect(page.locator('#atlas-basilisk-release')).toBeFocused();
  await expect(page.locator('[name=region]')).toHaveValue('it');
  await page.goto('en/atlas/?region=bo&region=sg');
  await expect(page.locator('.atlas-empty')).toBeVisible();
  await expect(page.locator('[data-atlas-row]:visible')).toHaveCount(0);
});

test('year and topic scope coverage independently of region and role', async({page})=>{
  const scope=data.events.filter(e=>e.on.startsWith('2026'));
  await page.goto('en/atlas/?year=2026&region=sg&role=venue');
  await expect(page.locator('[data-coverage-count]')).toHaveText(scope.filter(e=>regions(e).size).length+' / '+scope.length);
  await expect(page.locator('.atlas-overview a')).toHaveAttribute('href',/region=unknown&year=2026$/);
  await page.locator('.atlas-overview a').click();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(scope.filter(e=>!regions(e).size).length);
  await page.goto('zh/events/efcl-bari-call/');
  await expect(page.locator('[data-place-note]')).toContainText('计划');
  await expect(page.locator('.aliases a[href*="/atlas/"]')).toHaveCount(0);
  await page.goto('en/events/pico-workshop/');
  await expect(page.locator('[data-place-note]')).toContainText('online');
});

test('both news views filter by the same event even when the first event spans countries',async({page})=>{
  for (const lang of ['zh','en']) for(const region of ['it','ch','unknown']){
    const refs=data.news.flatMap(n=>n.events.flatMap(id=>{
      const codes=regions(data.events.find(e=>e.id===id)!);
      return (region==='unknown'?!codes.size:codes.has(region)) ? [id+'/'+n.id] : [];
    }));
    await page.goto(lang+'/news/?region='+region);
    const stories=[...new Set(refs.map(key=>key.split('/')[1]))].sort();
    const listed=page.locator('[data-entry]:visible');
    await expect(listed).toHaveCount(stories.length);
    expect((await listed.evaluateAll(ns=>ns.map(n=>n.getAttribute('data-entry')))).sort()).toEqual(stories);
    await page.goto(lang+'/news/?region='+region+'&view=events');
    const links=page.locator('.coverage [data-coverage] li a');
    await expect(links).toHaveCount(refs.length);
    expect((await links.evaluateAll(ns=>ns.map(n=>n.closest('[data-coverage]')!.getAttribute('data-coverage')+
      '/'+n.getAttribute('href')!.split('/').at(-2)))).sort()).toEqual(refs.sort());
  }
});
