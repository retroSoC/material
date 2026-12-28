import { switchLanguage } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

test('track years count unique events and retain a keyboard selection across languages', async ({ page }) => {
  const data = loadArchive();
  await page.goto('zh/timeline/');
  await page.locator('input[value="tracks"]').check();
  const matrix = page.locator('.tracks');
  await expect(matrix).toBeVisible();
  const sums = await matrix.locator('tr:last-child [data-cell]').evaluateAll(nodes =>
    nodes.reduce((sum,node) => sum + Number(node.textContent),0));
  expect(sums).toBe(data.events.length);
  const selected = matrix.locator('[data-track="pdk"] [data-cell="2022"]');
  await matrix.locator('[data-column="2022"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(matrix.locator('[data-track="architecture"] [data-cell="2022"]')).toBeFocused();
  await selected.focus();
  await page.keyboard.press('Enter');
  const ids = data.events.filter(e=>e.on.startsWith('2022') && e.topics?.includes('pdk')).map(e=>e.id);
  await expect(selected).toHaveText(String(ids.length));
  await expect(page.locator('[data-entry]:visible')).toHaveCount(ids.length);
  await page.locator('[data-entry="tt01-opens"] a').click();
  await switchLanguage(page);
  await page.locator('.crumb').click();
  await expect(page).toHaveURL(/en\/timeline\/\?year=2022&topic=pdk&view=tracks#entry-tt01-opens$/);
  await expect(page.locator('#entry-tt01-opens')).toBeFocused();
  await expect(selected).toHaveAttribute('aria-pressed','true');
  await page.locator('.reset').click();
  await expect(page).toHaveURL(/timeline\/\?view=tracks$/);
  await expect(matrix).toBeVisible();
  await page.locator('[name=order]').selectOption('oldest');
  await expect(matrix.locator('[data-column]').first()).toHaveText('1983');
  await page.locator('input[name=view][value=""]').check();
  await expect(matrix).toBeHidden();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(data.events.length);
});

test('a shared event is counted once when searching across tracks', async ({ page }) => {
  await page.goto('en/timeline/?view=tracks&project=tiny-tapeout&milestone=1');
  const tracks = page.locator('.tracks');
  for (const topic of ['pdk','fabrication','']) {
    await expect(tracks.locator('[data-track="'+topic+'"] [data-cell="2022"]')).toHaveText('1');
  }
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await page.locator('[name=q]').fill('no-matching-event-0099');
  await expect(tracks.locator('[data-cell]:enabled')).toHaveCount(0);
  await page.locator('[data-clear]').click();
  await expect(tracks.locator('[data-cell]:enabled').first()).toBeVisible();
});
