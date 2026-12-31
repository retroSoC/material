import { switchLanguage } from './navigation';
import { expect, test } from '@playwright/test';

test('follow curated reading paths and inspect dated technical links', async ({page}) => {
  await page.goto('zh/timeline/');
  await expect(page.locator('.paths details[data-trail]')).toHaveCount(5);
  await page.locator('#guide-china').click();
  await page.locator('.paths a[href*="/events/ieda-chip-002-tapeout/"]').click();
  await expect(page.locator('h1')).toContainText('iEDA');
  await page.goto('en/landscape/');
  const visible = page.locator('.network:visible');
  await expect(visible.locator('[data-edge]')).toHaveCount(4);
  await expect(visible.locator('[data-edge="yosys"] .citation')).toHaveAttribute('href', /3\.0\.0\/librelane\/flows\/classic\.py/);
  await page.locator('#tech-case').selectOption('basilisk-release');
  await expect(visible.locator('[data-edge]')).toHaveCount(3);
  await visible.locator('[data-edge="yosys"] a').first().click();
  await expect(page).toHaveURL(/wiki\/yosys\//);
  await page.goto('zh/atlas/?region=se&year=2012');
  await expect(page.locator('[data-atlas-row]:visible')).toHaveCount(1);
  await page.locator('#atlas-orconf-2012').click();
  await expect(page.locator('h1')).toContainText('ORConf');
});

test('review shuttle evidence separately from known counts', async ({page}) => {
  await page.goto('en/tapeouts/tt02/');
  await expect(page.locator('[data-stage="submitted"]')).toContainText('164');
  await expect(page.locator('[data-submissions="tt02"]')).toHaveText('165');
  await expect(page.locator('[data-stage="tested"] a')).toHaveAttribute('href', /tt02-silicon-bringup/);
  await page.goto('zh/tapeouts/tt10/');
  await expect(page.locator('[data-stage="cancelled"]')).toHaveCount(1);
  await expect(page.locator('[data-stage="fabricated"]')).toHaveCount(0);
  await page.goto('zh/tapeouts/ecos-55-first/');
  await expect(page.locator('[data-stage="tested"]')).toContainText('I2C');
  await switchLanguage(page);
  await expect(page.locator('[data-stage="tested"]')).toContainText('anomalies');
});
