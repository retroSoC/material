import { expect, test } from '@playwright/test';

test('English copy distinguishes submissions, chip delivery and tests', async ({ page }) => {
  await page.goto('en/tapeouts/');
  await expect(page.locator('.count-note')).toContainText('recorded submission counts');
  await expect(page.locator('.count-note')).not.toContainText('measured runs');
  await page.goto('en/tapeouts/tt02/');
  await expect(page.locator('[data-stage=submitted]')).toContainText('164 designs in the layout');
  await expect(page.locator('[data-stage=submitted]')).toContainText('165 submissions');
  await expect(page.locator('[data-stage=returned]')).toContainText('no exact delivery date');
  await expect(page.locator('[data-stage=tested]')).toContainText('scan chain');
  await page.goto('en/tapeouts/tt10/');
  await expect(page.locator('[data-stage=planned]')).toContainText('did not confirm a submission');
  await expect(page.locator('[data-stage=submitted]')).toHaveCount(0);
});

test('English articles retain technical scope and the distinction between old and new designs', async ({ page }) => {
  await page.goto('en/news/yanqihu-silicon/');
  await expect(page.locator('main')).toContainText('whether the physical design toolchain was open source');
  await page.goto('en/events/venn-radio/');
  await expect(page.locator('[data-place-note]')).toContainText('433.92 MHz');
  await page.goto('en/news/tt03-selection-news/');
  await expect(page.locator('h1')).toContainText('100 new submissions became 249 designs');
  await page.goto('en/wiki/npu-array/');
  await expect(page.locator('main')).toContainText('Top-level hold checks still failed');
  await expect(page.locator('main')).toContainText('nominal process corners');
  await page.goto('en/wiki/openrisc/');
  await expect(page.locator('main')).toContainText('OR1200 was an early implementation');
});
