import type { Language } from '../../schemas/archive';
import { expect, type Page } from '@playwright/test';

export async function navigate(page: Page, section: string) {
  const menu = page.locator('.menu-toggle');
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click();
  const target = page.locator('nav a[href$="/' + section + '/"]');
  if (!(await target.isVisible())) await page.locator('.explore-toggle').click();
  await expect(target).toBeVisible();
  await target.click();
}

export function languageLink(page: Page, target?: Language) {
  if (target) return page.locator('a.language[data-lang="' + target + '"]');
  // Existing bilingual journeys switch between the Simplified Chinese and English peers.
  return page.locator('html[lang="en"] a.language[data-lang="zh"], html:not([lang="en"]) a.language[data-lang="en"]');
}

export async function switchLanguage(page: Page, target?: Language) {
  const link = languageLink(page, target);
  if (!await link.isVisible()) await page.locator('.language-toggle').click();
  await link.click();
}
