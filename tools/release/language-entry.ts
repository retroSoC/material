import assert from 'node:assert/strict';
import type { Page } from '@playwright/test';
import type { Language } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';

// Exercise the unprefixed entry separately from the full, per-language page inventory.
export async function verifyLanguageEntry(page: Page, root: string, lang: Language) {
  await page.goto(root, { waitUntil: 'commit' });
  await page.waitForURL(root + lang + '/');
  assert.equal(await page.locator('html').getAttribute('lang'), languageTags[lang]);
  const other = lang === 'en' ? 'zh-tw' : 'en';
  await page.locator('.language-toggle').click();
  await page.locator('a.language[data-lang="' + other + '"]').click();
  assert.equal(page.url(), root + other + '/');
  await page.goto(root, { waitUntil: 'commit' });
  await page.waitForURL(root + other + '/');
}
