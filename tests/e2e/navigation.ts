import { expect, type Page } from '@playwright/test';

export async function navigate(page: Page, section: string) {
  const menu = page.locator('.menu-toggle');
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click();
  const target = page.locator('nav a[href$="/' + section + '/"]');
  if (!(await target.isVisible())) await page.locator('.explore-toggle').click();
  await expect(target).toBeVisible();
  await target.click();
}
