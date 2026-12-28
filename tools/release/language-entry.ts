import assert from 'node:assert/strict';
import type { Page } from '@playwright/test';

// The root is outside manifest.pages. Exercise it separately from the bilingual crawl.
export async function verifyLanguageEntry(page: Page, root: string, lang: 'zh' | 'en') {
  await page.goto(root, { waitUntil: 'commit' });
  await page.waitForURL(root + lang + '/');
  const other = lang === 'zh' ? 'en' : 'zh';
  await page.locator('.language').click();
  assert.equal(page.url(), root + other + '/');
  await page.goto(root, { waitUntil: 'commit' });
  await page.waitForURL(root + other + '/');
}
