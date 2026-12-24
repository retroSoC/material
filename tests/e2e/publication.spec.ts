import { test, expect, type Page } from '@playwright/test';
import { existsSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fixture } from '../editorial-fixture';
import { candidates } from '../../tools/editorial/review';
import { materialize } from '../../tools/editorial/output';

const base = (process.env.SITE_BASE ?? '/').replace(/\/$/, '');
const host = 'https://edition.test' + base;
const read = (file: string) => readFileSync(file, 'utf8');

async function browserSearch(page: Page, lang: string, query: string) {
  await page.goto(host + '/' + lang + '/');
  return page.evaluate(
    async ({ base, query }) => {
      const module = await import(base + '/pagefind/pagefind.js');
      await module.init();
      const hits = await module.search(query);
      return Promise.all(
        hits.results.map(async (hit: { data: () => Promise<{ url: string }> }) => (await hit.data()).url),
      );
    },
    { base, query },
  );
}

test('only approved snapshots reach the bilingual release, including real Pagefind results', async ({
  page,
}) => {
  test.setTimeout(120000);
  const f = fixture();
  const out = f.path('.cache/editorial/public');
  const file = (name: string) => join(out, name);
  const manifest = () => JSON.parse(read(file('manifest.json')));
  try {
    // Serve a disposable output tree only, under the same base as CI.
    await page.route('https://edition.test/**', async (route) => {
      const url = new URL(route.request().url());
      let path = url.pathname.slice(base.length + 1);
      if (!path || path.endsWith('/')) path += 'index.html';
      const target = resolve(out, path);
      if (
        !url.pathname.startsWith(base + '/') ||
        relative(out, target).startsWith('..') ||
        !existsSync(target)
      ) {
        await route.fulfill({ status: 404, body: 'Not found' });
        return;
      }
      await route.fulfill({ path: target, headers: { 'Cache-Control': 'no-store' } });
    });
    // A source consultation alone publishes nothing.
    await materialize(f.root);
    expect(manifest().records).toEqual([]);
    expect(existsSync(file('zh/index.html'))).toBe(false);
    expect(existsSync(file('pagefind'))).toBe(false);
    f.decide('tt01');
    f.decide('yanqihu');
    const first = candidates(f.root, f.state(), ['tt01', 'yanqihu'], 'Fixture release');
    await materialize(f.root, first);
    expect(manifest().pages.length).toBe(26);
    expect(manifest().records).not.toContain('retrosoc');
    expect(existsSync(file('illustrations/retrosoc.svg'))).toBe(false);
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' });
    const visible = files
      .filter((s) => /\.(json|html|xml)$/.test(s))
      .map((s) => read(file(s)))
      .join('\n');
    for (const marker of [
      'Fixture editor',
      'Fixture approval note',
      '1889856202001273007',
      'retrosoc-plan',
      '本地双语预览',
      'Local bilingual preview',
    ]) {
      expect(visible.includes(marker), marker).toBe(false);
    }
    for (const lang of ['zh', 'en']) {
      expect(read(file(lang + '/feed.xml'))).toContain('tt01-on-mpw7');
      expect(await browserSearch(page, lang, 'retroSoC')).toEqual([]);
      const hits = await browserSearch(page, lang, 'TT01');
      expect(hits.some((url) => url.includes(lang + '/wiki/tiny-tapeout/'))).toBe(true);
      const alias = await browserSearch(page, lang, 'YQH');
      expect(alias.some((url) => url.includes(lang + '/wiki/xiangshan/'))).toBe(true);
      await page.goto(host + '/' + lang + '/wiki/tiny-tapeout/');
      await expect(page.locator('[data-submissions]')).toHaveText('152');
      await expect(page.locator('.prose')).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    }

    // Break one draft, then release an unrelated one. Its approved peer stays live.
    const old = read(file('en/wiki/tiny-tapeout/index.html'));
    unlinkSync(f.path('content/wiki/tiny-tapeout/en.md'));
    f.change('data/metrics.yaml', 'value: 152', 'value: 9876');
    expect(() => candidates(f.root, f.state(), ['tt01'], 'stale')).toThrow('en.md');
    // This is the only batch reviewed against the updated interface. Its
    // withdrawal must still rebuild the remaining older content on that UI.
    f.change('site/src/lib/illustration.ts', "'TT10'", "'TT10 proposal'");
    f.decide('retrosoc');
    await materialize(f.root, candidates(f.root, f.state(), ['retrosoc'], 'Independent release'));
    expect(read(file('en/wiki/tiny-tapeout/index.html'))).toBe(old);
    expect(read(file('zh/wiki/tiny-tapeout/index.html'))).toContain('>152</dd>');
    expect(manifest().pages.length).toBe(32);
    expect(manifest().records.filter((id: string) => id === 'shuttle-list')).toHaveLength(1);

    // Withdrawal of shared evidence must rebuild every derived surface.
    await materialize(f.root, {
      kind: 'withdraw',
      target: 'shuttle-list',
      editor: 'Fixture editor',
      reason: 'Source retracted',
    });
    expect(manifest().pages.length).toBe(18);
    expect(manifest().revision).toBe(3);
    expect(read(file('api/v1/archive.json'))).not.toMatch(/tt01|retrosoc|9876/i);
    expect(read(file('sitemap.xml'))).not.toMatch(/tiny-tapeout|retrosoc/i);
    for (const lang of ['zh', 'en']) {
      const index=read(file(lang+'/search.json'));
      expect(index).not.toMatch(/tiny-tapeout|retrosoc|9876/i);
      expect(index).toContain('xiangshan');
    }
    for (const lang of ['zh', 'en']) {
      expect(existsSync(file(lang + '/wiki/tiny-tapeout/index.html'))).toBe(false);
      expect(existsSync(file(lang + '/news/retrosoc-tt10/index.html'))).toBe(false);
      expect(read(file(lang + '/feed.xml'))).not.toMatch(/tt01|retrosoc/i);
      expect(await browserSearch(page, lang, 'TT01')).toEqual([]);
      expect(await browserSearch(page, lang, 'retroSoC')).toEqual([]);
      expect((await browserSearch(page, lang, 'XiangShan')).length).toBeGreaterThan(0);
    }
    await materialize(f.root, {
      kind: 'withdraw',
      target: 'xiangshan-docs',
      editor: 'Fixture editor',
      reason: 'Retire last batch',
    });
    expect(manifest().pages).toEqual([]);
    expect(existsSync(file('pagefind'))).toBe(false);
    expect(existsSync(file('en/index.html'))).toBe(false);
  } finally {
    f.cleanup();
  }
});
