import { expect, test } from '@playwright/test';

const base = (process.env.SITE_BASE || '/').replace(/\/$/, '');
const key = 'material:' + base + ':language:1';

test.describe('English browser preference', () => {
  test.use({ locale: 'en-GB' });
  test('automatic selection is recalculated until the reader switches manually', async ({ page, baseURL }) => {
    await page.goto('./', { waitUntil: 'commit' });
    await expect(page).toHaveURL(baseURL + 'en/');
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'languages', { value: ['zh-Hant', 'en'] });
    });
    await page.goto('./', { waitUntil: 'commit' });
    await expect(page).toHaveURL(baseURL + 'zh/');
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
  });
});

test('the entry follows browser order, preserves the URL suffix and does not trap Back', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['ja', 'zh-TW', 'en'] });
  });
  await page.goto('en/wiki/tiny-tapeout/');
  const visits: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) visits.push(frame.url());
  });
  const suffix = '?ref=home&ref=second#main';
  await page.goto('./' + suffix, { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'zh/' + suffix);
  expect(visits).toEqual([baseURL + suffix, baseURL + 'zh/' + suffix]);
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
  await page.goBack();
  await expect(page).toHaveURL(baseURL + 'en/wiki/tiny-tapeout/');
});

test('only manual switches persist across sessions, direct links and 404s', async ({ page, browser, baseURL }) => {
  await page.goto('en/sources/?grade=S&state=checked#tt01-report');
  await page.evaluate(k => {
    localStorage.setItem(k.replace(':language:', ':following:'), 'untouched');
    localStorage.setItem('material:/another:language:1', 'en');
  }, key);
  await page.locator('.language').press('Enter');
  await expect(page).toHaveURL(baseURL + 'zh/sources/?grade=S&state=checked#tt01-report');
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe('zh');

  const visit = await browser.newContext({
    storageState: await page.context().storageState(), locale: 'en-GB', baseURL, viewport: page.viewportSize(),
  });
  try {
    const next = await visit.newPage();
    await next.goto('en/wiki/tiny-tapeout/');
    await expect(next).toHaveURL(baseURL + 'en/wiki/tiny-tapeout/');
    expect((await next.goto('en/missing-entry/'))?.status()).toBe(404);
    await expect(next.locator('html')).toHaveAttribute('lang', 'en');
    await next.goto('./', { waitUntil: 'commit' });
    await expect(next).toHaveURL(baseURL + 'zh/');
    await next.locator('.language').click();
    await expect(next).toHaveURL(baseURL + 'en/');
    await next.addInitScript(() => Object.defineProperty(navigator, 'languages', { value: ['zh'] }));
    await next.goto('./', { waitUntil: 'commit' });
    await expect(next).toHaveURL(baseURL + 'en/');
    expect(await next.evaluate(k => [
      localStorage.getItem(k), localStorage.getItem(k.replace(':language:', ':following:')),
      localStorage.getItem('material:/another:language:1'),
    ], key)).toEqual(['en', 'untouched', 'en']);
  } finally {
    await visit.close();
  }
});

test('invalid preferences and unsupported languages fall back to English', async ({ page, baseURL }) => {
  await page.addInitScript(k => {
    localStorage.setItem(k, 'https://example.org/zh/');
    Object.defineProperty(navigator, 'languages', { value: ['de', 'fr'] });
  }, key);
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'en/');
});

test('blocked storage does not prevent automatic or manual navigation', async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: [] });
    Object.defineProperty(navigator, 'language', { value: 'zh-Hant' });
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'zh/');
  await page.locator('.language').click();
  await expect(page).toHaveURL(baseURL + 'en/');
  expect(errors).toEqual([]);
});

test.describe('entry without scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('both language links remain available without an automatic refresh', async ({ page, baseURL }) => {
    for (const lang of ['zh', 'en']) {
      await page.goto('./');
      await expect(page).toHaveURL(baseURL!);
      await expect(page.locator('meta[http-equiv="refresh"]')).toHaveCount(0);
      const link = page.locator('a[hreflang="' + lang + '"]');
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(baseURL + lang + '/');
    }
  });
});
