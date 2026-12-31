import { expect, test, type Page } from '@playwright/test';
import { languages } from '../../schemas/archive';

declare global {
  interface Window {
    headerFrames: number[][];
  }
}

async function expectStableHeader(page: Page) {
  const frames = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return window.headerFrames;
  });
  expect(frames.length).toBeGreaterThan(1);
  const tops = frames.map(([top]) => top);
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
  expect(frames.every(([, visible]) => visible === 0)).toBe(true);
}

function holdRequests(page: Page, pattern: RegExp) {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let held = 0;
  const ready = page.route(pattern, async route => {
    held++;
    await gate;
    await route.continue();
  });
  return { ready, release, count: () => held };
}

async function titleFonts(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const {root} = await cdp.send('DOM.getDocument');
    const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: 'main h1'});
    const {fonts} = await cdp.send('CSS.getPlatformFontsForNode', {nodeId});
    return fonts.filter(font => font.glyphCount > 0);
  } finally {
    await cdp.detach();
  }
}

for (const lang of languages) {
  test('first paint and reload keep navigation collapsed · ' + lang, async ({page, isMobile}) => {
    const route = lang + '/news/';
    const region = page.locator(isMobile ? '#navigation' : '#explore');
    const button = page.locator(isMobile ? '.menu-toggle' : '.explore-toggle');
    await page.addInitScript(() => {
      const frames: number[][] = [];
      window.headerFrames = frames;
      function record() {
        const main = document.querySelector('main');
        const explore = document.querySelector('#explore');
        if (main && explore) {
          frames.push([main.getBoundingClientRect().top, explore.getClientRects().length]);
        }
        if (frames.length < 120) requestAnimationFrame(record);
      }
      requestAnimationFrame(record);
    });
    await page.goto(route);
    await expectStableHeader(page);
    // A fast response can put the heading in the very first recorded frame.
    // Also measure the empty main box at exactly the same insertion point.
    const [top,emptyTop] = await page.locator('main').evaluate(node => {
      const populated=node.getBoundingClientRect().top;
      const empty=node.cloneNode(false) as HTMLElement;
      empty.removeAttribute('id');
      node.before(empty);
      try { return [populated,empty.getBoundingClientRect().top]; }
      finally { empty.remove(); }
    });
    expect(Math.abs(top-emptyTop)).toBeLessThanOrEqual(1);
    const pending = holdRequests(page, /\/Frame\.[^/]+\.js$/);
    await pending.ready;
    try {
      await page.reload({waitUntil:'commit'});
      await expect(page.locator('main h1')).toBeVisible();
      await expect.poll(pending.count).toBeGreaterThan(0);
      await expect(region).toBeHidden();
      await expect(button).toHaveAttribute('aria-expanded','false');
      await expect(page.locator('[data-count]').first()).not.toBeEmpty();
      await page.evaluate(() => document.fonts.ready);
      await expectStableHeader(page);
      // The first interaction can happen before the deferred module runs.
      await button.click();
      await expect(region).toBeVisible();
      await button.click();
      await expect(region).toBeHidden();
    } finally {
      pending.release();
    }
    await page.waitForLoadState('load');
    expect(await page.locator('main').evaluate(node => node.getBoundingClientRect().top)).toBeCloseTo(top, 0);
    await expect(region).toBeHidden();
    await button.click();
    await expect(region).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(region).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('late fonts never replace readable fallback on refresh · ' + lang, async ({page}) => {
    const pending = holdRequests(page, /\.woff2?$/);
    await pending.ready;
    const errors:string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    let initial;
    try {
      await page.goto(lang + '/news/', {waitUntil:'domcontentloaded'});
      await expect.poll(pending.count).toBeGreaterThan(0);
      const preloads = await page.locator('link[as=font][rel=preload][crossorigin=anonymous]')
        .evaluateAll(links => links.map(link => (link as HTMLLinkElement).href));
      expect(preloads.filter(url => url.includes('wenkai-'))).toHaveLength(lang.startsWith('zh') ? 2 : 0);
      expect(preloads.filter(url => url.includes('klee-'))).toHaveLength(lang === 'ja' ? 2 : 0);
      expect(preloads.filter(url => url.includes('manrope-latin-'))).toHaveLength(1);
      // Hold the response past the first-paint budget; fonts.ready itself waits for the network.
      await page.waitForTimeout(1000);
      initial = await titleFonts(page);
      expect(initial.length).toBeGreaterThan(0);
      expect(initial.every(font => !font.isCustomFont)).toBe(true);
    } finally {
      pending.release();
    }
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('main h1')).toBeVisible();
    expect(await titleFonts(page)).toEqual(initial);
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });

  test('all navigation links work without scripting · ' + lang, async ({ browser, baseURL, viewport }) => {
    const page = await browser.newPage({baseURL,viewport,javaScriptEnabled:false});
    try {
      await page.goto(lang + '/news/');
      const links = page.locator('nav a');
      expect(await links.count()).toBeGreaterThanOrEqual(11);
      for (const link of await links.all()) await expect(link).toBeVisible();
      await expect(page.locator('.head[data-ready]')).toHaveCount(0);
      await page.locator('#explore a[href$="/statistics/"]').click();
      await expect(page).toHaveURL(baseURL + lang + '/statistics/');
      await expect(page.locator('main h1')).toBeVisible();
    } finally {
      await page.close();
    }
  });
}
