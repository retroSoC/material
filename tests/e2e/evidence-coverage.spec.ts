import { switchLanguage } from './navigation';
import { test, expect } from '@playwright/test';

test('venue and institution evidence survives a language switch without conflating fabrication', async ({page})=>{
  await page.goto('zh/timeline/?region=pt');
  await expect(page.locator('#entry-lisbon-workshop')).toBeVisible();
  await expect(page.locator('#entry-porto-workshop')).toBeVisible();
  await page.locator('#entry-porto-workshop').click();
  await expect(page.locator('.aliases')).toContainText('活动地点');
  await switchLanguage(page);
  await expect(page.locator('.aliases')).toContainText('Venue');
  await expect(page.locator('.aliases')).toContainText('Portugal');
  await page.goto('en/events/uoft-two-designs/');
  await expect(page.locator('.aliases')).toContainText('Institution');
  await expect(page.locator('.aliases')).toContainText('Canada');
  await expect(page.locator('#toronto-contacts .source-link')).toHaveAttribute('href','https://www.utoronto.ca/contacts');
});

test('a layout claim can be traced from statistics to the exact files', async ({page})=>{
  await page.goto('en/statistics/');
  await page.locator('[data-stat-layer=gds] th a[href$="?layer=gds"]').click();
  await page.locator('#project-tinywhisper').click();
  await expect(page.locator('.disclosure')).toContainText('TinyWhisper IHP130');
  await page.locator('.disclosure a[href="#tinywhisper-snapshot"]').click();
  await expect(page.locator('li:target .source-link')).toHaveAttribute('href',/\/tree\/[0-9a-f]{40}\/ihp130\/layout$/);
  await switchLanguage(page);
  await expect(page.locator('.disclosure')).toContainText('版图 GDS');
});
