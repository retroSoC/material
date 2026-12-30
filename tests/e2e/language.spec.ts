import { languages } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';
import { languageLink, switchLanguage } from './navigation';
import { expect, test, type Page } from '@playwright/test';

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
    await expect(page).toHaveURL(baseURL + 'zh-tw/');
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
  });
});

test('the entry follows browser order, preserves the URL suffix and does not trap Back', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['fr', 'zh-TW', 'ja', 'en'] });
  });
  await page.goto('en/wiki/tiny-tapeout/');
  const visits: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) visits.push(frame.url());
  });
  const suffix = '?ref=home&ref=second#main';
  await page.goto('./' + suffix, { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'zh-tw/' + suffix);
  expect(visits).toEqual([baseURL + suffix, baseURL + 'zh-tw/' + suffix]);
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
  await page.locator('.language-toggle').press('Enter');
  await languageLink(page, 'zh').press('Enter');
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
    await switchLanguage(next, 'en');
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
  await expect(page).toHaveURL(baseURL + 'zh-tw/');
  await switchLanguage(page, 'en');
  await expect(page).toHaveURL(baseURL + 'en/');
  expect(errors).toEqual([]);
});

test.describe('entry without scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('all language links remain available without an automatic refresh', async ({ page, baseURL }) => {
    for (const lang of languages) {
      await page.goto('./');
      await expect(page).toHaveURL(baseURL!);
      await expect(page.locator('meta[http-equiv="refresh"]')).toHaveCount(0);
      const link = page.locator('a[hreflang="' + languageTags[lang] + '"]');
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(baseURL + lang + '/');
      await expect(page.locator('html')).toHaveAttribute('lang', languageTags[lang]);
      const target = lang === 'zh-tw' ? 'en' : 'zh-tw';
      await switchLanguage(page, target);
      await expect(page).toHaveURL(baseURL + target + '/');
    }
  });
});

test('explicit script or region determines Chinese only at the unprefixed entry', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['fr', 'zh-Hans-TW', 'en'] });
  });
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'zh/');
  await switchLanguage(page, 'zh-tw');
  await expect(page).toHaveURL(baseURL + 'zh-tw/');
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe('zh-tw');
  await page.goto('zh/wiki/tiny-tapeout/');
  await expect(page).toHaveURL(baseURL + 'zh/wiki/tiny-tapeout/');
  expect((await page.goto('en/unknown/zh-tw/'))?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'zh-tw/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant-TW');
});

// Keep the original uninterrupted session, but give keyboard handling and
// each short leg its own test deadline and a useful failure location.
test.describe.serial('native language menu', () => {
  const suffix = '/sources/?grade=S&state=checked#tt01-report';
  const legs = [
    ['en', 'zh-tw', 'zh', 'en'],
    ['en', 'zh', 'zh-tw', 'en'],
    ['en', 'ja', 'zh', 'ja'],
    ['ja', 'zh-tw', 'ja', 'en'],
  ] as const;
  let page: Page;

  test.beforeAll(async ({ browser, baseURL }, info) => {
    const expected = languages.flatMap(from => languages.filter(to => to !== from).map(to => from + '/' + to));
    const actual = legs.flatMap(leg => leg.slice(1).map((to, i) => leg[i] + '/' + to));
    expect(actual.sort()).toEqual(expected.sort());
    page = await browser.newPage({ baseURL });
    expect(page.viewportSize()).toEqual(info.project.use.viewport);
  });
  test.afterAll(async () => { await page?.close(); });

  test('keyboard, outside dismissal and a clean preference', async () => {
    await page.goto('en' + suffix);
    const toggle = page.locator('.language-toggle');
    const options = page.locator('.language-options');
    await expect(toggle).toHaveCount(1);
    await expect(options).toBeHidden();
    await toggle.press('Enter');
    await expect(options.locator('[aria-current]')).toHaveText('English');
    await expect(options.locator('a.language')).toHaveText(['简体中文', '繁體中文', '日本語']);
    await page.keyboard.press('ArrowDown');
    await expect(languageLink(page, 'zh')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(languageLink(page, 'zh-tw')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(languageLink(page, 'ja')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(options).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await expect(options).toBeVisible();
    // The expanded menu overlaps the heading on narrow screens. Tap the clear masthead margin.
    await page.locator('.mast').click({ position: { x: 3, y: 5 } });
    await expect(options).toBeHidden();
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
  });

  for (const [start, ...targets] of legs) {
    test([start, ...targets].join(' → '), async ({ baseURL }) => {
      // A focused run of one leg starts from its own source page.
      if (page.url() === 'about:blank') await page.goto(start + suffix);
      await expect(page).toHaveURL(baseURL + start + suffix);
      for (const lang of targets) {
        await switchLanguage(page, lang);
        await expect(page).toHaveURL(baseURL + lang + suffix);
        await expect(page.locator('html')).toHaveAttribute('lang', languageTags[lang]);
        await expect(page.locator('#tt01-report')).toBeVisible();
        expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(lang);
      }
    });
  }
});

test('all three peers retain malformed filters and editable URL state', async ({ page, baseURL }) => {
  const suffix = '?grade=S&grade=C&state=unknown#tt01-report';
  await page.goto('zh/sources/' + suffix);
  for (const lang of ['zh-tw', 'en', 'ja'] as const) {
    await expect(languageLink(page, lang)).toHaveAttribute('href', baseURL + lang + '/sources/' + suffix);
  }
  await switchLanguage(page, 'zh-tw');
  await expect(page.locator('.source-filters [aria-invalid=true]')).toHaveCount(2);
  await expect(page.locator('.sources li:visible')).toHaveCount(0);
  await page.locator('[name=state]').selectOption('checked');
  await switchLanguage(page, 'en');
  await expect(page.locator('.source-filters [aria-invalid=true]')).toHaveCount(1);
  await expect(page.locator('.sources li:visible')).toHaveCount(0);
});

test('Japanese browser order, explicit links, recovery and saved choices agree', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: location.search.includes('ref=home') ? ['fr', 'ja-JP', 'zh-TW', 'en'] : ['en-US'] });
  });
  await page.goto('./?ref=home#main', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'ja/?ref=home#main');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('.language-name')).toHaveText('日本語');
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();

  await page.goto('zh-tw/wiki/tiny-tapeout/');
  await expect(page).toHaveURL(baseURL + 'zh-tw/wiki/tiny-tapeout/');
  await switchLanguage(page, 'ja');
  await expect(page).toHaveURL(baseURL + 'ja/wiki/tiny-tapeout/');
  await expect(page.locator('a.language')).toHaveCount(3);
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe('ja');

  expect((await page.goto('ja/unknown/en/'))?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-copy=ja]').first()).toBeVisible();
  await expect(page.locator('[data-copy]:not([data-copy=ja]):visible')).toHaveCount(0);
  await page.goto('en/');
  await expect(page).toHaveURL(baseURL + 'en/');
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(baseURL + 'ja/');
});

test('Japanese quick search accepts half-width katakana and keeps Japanese routes', async ({ page }) => {
  await page.goto('ja/');
  await page.locator('.launch-search').click();
  const query = page.locator('#lookup-query');
  for (const text of ['テープアウト', 'てーぷあうと', 'ﾃｰﾌﾟｱｳﾄ']) {
    await query.fill(text);
    await expect(page.locator('#lookup li a').first()).toHaveAttribute('href', /^.*\/ja\//);
    await expect(page.locator('#lookup li a:not([href*="/ja/"])')).toHaveCount(0);
  }
  await query.fill('YQH');
  await expect(page.locator('#lookup a[href$="/ja/wiki/xiangshan/"]')).toHaveCount(1);
});
