import { navigate } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

const data = loadArchive();
const located = data.events.filter(e=>e.location && data.geography.find(g=>g.id===e.location)?.region);

test('the map and country controls reconcile to the evidence list in both languages', async ({page})=>{
  await page.goto('zh/');
  await navigate(page, 'atlas');
  await expect(page.locator('[data-coverage-count]')).toHaveText(located.length+' / '+data.events.length);
  const visible = page.locator('[data-atlas-row]:visible');
  await expect(visible).toHaveCount(located.length);
  const countries = page.locator('.atlas-list button:visible');
  await expect(countries).toHaveCount(new Set(data.geography.map(g=>g.region)).size);
  const counts = await countries.locator('b').allTextContents();
  expect(counts.reduce((sum,n)=>sum+Number(n),0)).toBe(located.length);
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
  await page.goto('en/atlas/?year=1994');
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
  await expect(page.locator('[data-entry]:visible')).toHaveCount(data.events.length-located.length);
});

test('an unrepresented country never falls back to all matching records', async ({page})=>{
  for (const query of ['region=jp','region=sg','region=hk','region=mt','year=9999']) {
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
