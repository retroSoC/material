import { languages } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';
import { switchLanguage } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';
import { programIndex } from '../../site/src/lib/programs';

test('bilingual preview and keyboard-accessible project switcher', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['zh-CN', 'en'] });
  });
  await page.goto('./', { waitUntil: 'commit' });
  await expect(page).toHaveURL(/\/zh\/$/);
  await expect(page.locator('h1')).toHaveText('Tiny Tapeout 01');
  const button = page.getByRole('button', { name:'下一个项目' });
  await button.focus();
  await button.press('Enter');
  await expect(page.locator('h1')).toHaveText('香山 · 雁栖湖');
  await button.click();
  await expect(page.locator('h1')).toHaveText('retroSoC');
  await button.click();
  await page.locator('.primary').click();
  await expect(page.locator('.story .prose')).toContainText('版图');
  await expect(page.locator('[data-submissions]')).toHaveText('152');
  await switchLanguage(page);
  await expect(page).toHaveURL(/\/en\/wiki\/tiny-tapeout\/$/);
  await expect(page.locator('.prose')).toContainText('tiles');
  await expect(page.locator('.facts').getByText('Google MPW7', { exact: true })).toBeVisible();
});

test('a news report leads to an event, project and original evidence', async ({page}) => {
  await page.goto('en/news/');
  await page.getByText('Tiny Tapeout sends its first designs to MPW7').click();
  await expect(page.locator('.eyebrow')).toContainText('4 September 2022');
  // The correction form also lists the covered events as options.
  await page.getByRole('link',{name:/Tiny Tapeout 01 closes for submissions/}).click();
  await expect(page.locator('time')).toHaveAttribute('datetime','2022-09-01');
  await page.locator('.projects a').click();
  await expect(page.locator('.source-link').first()).toHaveAttribute('href','https://tinytapeout.com/news/tt01-launch/');
  await expect(page.locator('[data-submissions]')).toHaveCount(1);
});

test('month precision and cancellation are preserved in both languages', async ({page}) => {
  for (const lang of ['zh','en']) {
    await page.goto(lang + '/wiki/xiangshan/');
    await expect(page.locator('.facts dd')).toHaveText(['28 nm','1.3 GHz']);
    await expect(page.locator('time')).toHaveCount(3);
    await expect(page.locator('time').first()).toHaveAttribute('datetime','2026-12-14');
    await expect(page.locator('time').nth(1)).toHaveAttribute('datetime','2022-01');
    await expect(page.locator('time').last()).toHaveAttribute('datetime','2021-07');
    await page.goto(lang + '/events/retrosoc-plan/');
    // A reviewed location limitation must not be mistaken for a pending source.
    await expect(page.locator('.notice:not([data-place-note])')).toHaveCount(0);
    await expect(page.locator('[data-place-note]')).toContainText(
      lang==='zh'?'收到 TT07 开发板不能定位该计划':'Receiving a TT07 board does not tell us where the author made the proposal',
    );
    await expect(page.locator('.aliases a[href*="/atlas/"]')).toHaveCount(0);
    await expect(page.locator('.sources .checked')).toHaveCount(2);
    await expect(page.locator('.cancelled')).toHaveText(lang === 'en' ? 'Cancelled':'已取消');
    await expect(page.locator('.grade')).toHaveText(['A','S']);
    await expect(page.locator('[data-submissions]')).toHaveCount(0);
    await expect(page.locator('.source-link').first()).toHaveAttribute('href', 'https://x.com/maksyuki/status/1889856202001273007');
  }
});

test('all linked preview pages are reachable, fit the viewport and have language peers', async ({ page, baseURL }) => {
  const archive = loadArchive();
  const { entities, events, news, tapeouts } = archive;
  // Derive the new destinations from the input, independently of the rendered links.
  const data = archive;
  const details = data.events.flatMap(event => event.details ?? []);
  const programPaths = details.length ? ['program/', ...details.map(d=>'details/'+d.id+'/'),
    ...[...programIndex(data).names.keys()].map(key=>'names/'+key+'/')] : [];
  const { parseIssues } = await import('../../site/src/lib/insights');
  const { readFileSync } = await import('node:fs');
  const issues = parseIssues(readFileSync('data/insights.yaml','utf8'));
  const expected = languages.length * (11 + issues.length + entities.length + events.length + news.length + tapeouts.length + programPaths.length);
  // Budget for every route on each device as the collection grows.
  test.setTimeout(Math.max(120_000, expected * 250));
  const visited = new Set<string>();
  const queue = new Set([new URL('zh/', baseURL).href]);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  for (const url of queue) {
    expect(queue.size).toBeLessThanOrEqual(expected);
    const response = await page.goto(url);
    expect(response?.ok(), url).toBe(true);
    visited.add(url);
    // Read the rendered DOM in one round trip, after fonts have settled.
    const view = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        headings: document.querySelectorAll('h1').length,
        lang: document.documentElement.lang,
        peers: Array.from(document.querySelectorAll<HTMLAnchorElement>('a.language'), (link) => [link.hreflang, link.href]),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        links: Array.from(document.links, (link) => link.href),
      };
    });
    const route = url.slice(baseURL!.length);
    const lang = languages.find(code => route.startsWith(code + '/'))!;
    expect(lang, url).toBeDefined();
    expect(view.headings, url).toBe(1);
    expect(view.lang, url).toBe(languageTags[lang]);
    expect(view.peers, url).toEqual(languages.filter(peer => peer !== lang)
      .map(peer => [languageTags[peer], new URL(peer + route.slice(lang.length), baseURL).href]));
    expect(view.overflow, url).toBeLessThanOrEqual(1);
    for (const link of view.links) {
      if (link.startsWith(baseURL!)) { const canonical=new URL(link);canonical.search='';canonical.hash='';queue.add(canonical.href); }
    }
  }
  expect(visited.size).toBe(expected);
  for (const lang of languages) {
    expect(visited.has(new URL(lang + '/insights/',baseURL).href)).toBe(true);
    for (const path of programPaths) expect(visited.has(new URL(lang+'/'+path,baseURL).href),path).toBe(true);
    for (const [section, rows] of [['insights',issues],['wiki', entities], ['events', events], ['news', news], ['tapeouts', tapeouts]] as const) {
      for (const row of rows) expect(visited.has(new URL(lang+'/'+section+'/'+row.id+'/',baseURL).href), row.id).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});
