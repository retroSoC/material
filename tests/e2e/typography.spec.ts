import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { languages } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';

const klee = /KleeOne/i;
const wenkai = /LXGWWenKai/i;
const latin = /Manrope/i;
const mono = /IBMPlexMono/i;

// CDP reports the fonts that supplied the glyphs, unlike getComputedStyle's list
// of candidates. Inspect visible page content after layout, not synthetic probes.
async function renderedFonts(page: Page, cdp: CDPSession, selector: string, text: RegExp) {
  const sample = page.locator(selector);
  await expect(sample).toBeVisible();
  await expect(sample).toHaveText(text);
  await sample.scrollIntoViewIfNeeded();
  await expect(sample).toBeInViewport();
  await page.evaluate(async () => { await document.fonts.ready; });
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  const used = fonts.filter(font => font.glyphCount > 0);
  expect(used, selector).not.toHaveLength(0);
  return used;
}

for (const lang of languages) {
  for (const blocked of [false, true]) {
    test(`visible typography · ${lang} · ${blocked ? 'fallback without web fonts' : 'local font selection'}`, async ({ page }) => {
      const errors: string[] = [];
      const requests: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        if (request.resourceType() === 'font') requests.push(request.url());
      });
      page.on('response', response => {
        if (response.request().resourceType() === 'font' && !response.ok()) errors.push(response.url());
      });
      if (blocked) {
        await page.route('**/*', route => route.request().resourceType() === 'font'
          ? route.abort('blockedbyclient') : route.continue());
      }

      await page.goto(lang + '/sources/');
      await expect(page.locator('html')).toHaveAttribute('lang', languageTags[lang]);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      async function check(selector: string, text: RegExp, family: RegExp) {
        const used = await renderedFonts(page, cdp, selector, text);
        for (const font of used) {
          const context = selector + ' · ' + JSON.stringify(used);
          expect(font.isCustomFont, context).toBe(!blocked);
          if (!blocked) expect((font.familyName + font.postScriptName).replace(/\s/g, ''), context).toMatch(family);
        }
      }

      const english = lang === 'en';
      const bodyFamily = lang === 'ja' ? klee : english ? latin : wenkai;
      await check('main .index-page h1', english ? /[a-z]/i : /\p{Script=Han}/u, bodyFamily);
      await check('main .index-page p.lead', english ? /[a-z]/i : lang === 'ja' ? /\p{Script=Hiragana}.*。/u : /\p{Script=Han}.*。/u, bodyFamily);
      await check('.brand', /Open Silicon/, latin);
      await check('.legend > span:first-child strong', /^\d+$/, latin);
      await check('.sources li:first-child .grade', /^[SABC]$/, mono);

      // The closest language tag must select the right CJK glyphs inside a multilingual menu.
      await page.locator('.language-toggle').click();
      if (lang !== 'zh') await check('a.language[data-lang="zh"]', /^简体中文$/, wenkai);
      if (lang !== 'zh-tw') await check('a.language[data-lang="zh-tw"]', /^繁體中文$/, wenkai);
      if (!english) await check('a.language[data-lang="en"]', /^English$/, latin);
      if (lang !== 'ja') await check('a.language[data-lang="ja"]', /^日本語$/, klee);
      else await check('.language-options [aria-current]', /^日本語$/, klee);
      await cdp.detach();
      expect(requests.length).toBeGreaterThan(0);
      for (const url of requests) expect(new URL(url).origin).toBe(new URL(page.url()).origin);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });
  }
}
