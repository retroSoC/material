import { languageTags } from '../../site/src/lib/i18n';
import { languages } from '../../schemas/archive';
import { switchLanguage } from './navigation';
import { test, expect, type Page } from '@playwright/test';
import { evidencePin, type Issue } from '../../site/src/lib/insights';
import { parseCorrection, triage } from '../../site/src/lib/correction';
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fixture } from '../editorial-fixture';
import { candidates } from '../../tools/editorial/review';
import { materialize } from '../../tools/editorial/output';
import { siteAddress } from '../../tools/editorial/distribution';
import { verifyLanguageEntry } from '../../tools/release/language-entry';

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

async function serve(page: Page, out: string) {
  // Serve a disposable output tree only, under the same base as CI.
  await page.route('https://edition.test/**', async (route) => {
    const url = new URL(route.request().url());
    let path = url.pathname.slice(base.length + 1);
    if (!path || path.endsWith('/')) path += 'index.html';
    const target = resolve(out, path);
    if (!url.pathname.startsWith(base + '/') || relative(out, target).startsWith('..') || !existsSync(target)) {
      await route.fulfill({ status: 404, body: 'Not found' });
      return;
    }
    await route.fulfill({ path: target, headers: { 'Cache-Control': 'no-store' } });
  });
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
    await serve(page, out);
    // Use a unique, searchable word in both translations of a withheld draft.
    const sentinel = 'unlistedquartzfixture';
    f.change('data/news.yaml', '开发者谈 retroSoC', '开发者谈 ' + sentinel + ' retroSoC');
    f.change('data/news.yaml', 'Developer outlines', 'Developer ' + sentinel + ' outlines');
    // A source consultation alone publishes nothing.
    await materialize(f.root);
    expect(manifest().records).toEqual([]);
    expect(existsSync(file('zh/index.html'))).toBe(false);
    expect(existsSync(file('pagefind'))).toBe(false);
    f.decide('tt01');
    f.decide('yanqihu');
    const first = candidates(f.root, f.state(), ['tt01', 'yanqihu'], 'Fixture release');
    await materialize(f.root, first);
    expect(manifest().pages.length).toBe(20 * languages.length);
    expect(manifest().records).not.toContain('retrosoc');
    expect(existsSync(file('illustrations/retrosoc.svg'))).toBe(false);
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' });
    const visible = files
      .filter((s) => /\.(jsonl?|csv|html|xml|js|svg)$/.test(s))
      .map((s) => read(file(s)))
      .join('\n');
    for (const marker of [
      sentinel,
      'Fixture editor',
      'Fixture approval note',
      '1889856202001273007',
      'retrosoc-plan',
      'Local four-language preview','本地四语预览','本地双语预览','本地三语预览','本地三語預覽','Local trilingual preview',
      'Local bilingual preview',
    ]) {
      expect(visible.includes(marker), marker).toBe(false);
    }
    for (const lang of ['zh', 'en']) {
      expect(read(file(lang + '/feed.xml'))).toContain('tt01-on-mpw7');
      expect(read(file(lang + '/tapeouts/tt01/index.html'))).toContain('152');
      const landscape = read(file(lang + '/landscape/index.html'));
      expect(landscape).toContain('data-project-id="tiny-tapeout"');
      expect(landscape).not.toContain('data-project-id="retrosoc"');
      expect(existsSync(file(lang + '/tapeouts/tt10/index.html'))).toBe(false);
      expect(read(file(lang + '/search.json'))).toContain('/tapeouts/tt01/');
      expect(await browserSearch(page, lang, 'retroSoC')).toEqual([]);
      expect(await browserSearch(page, lang, sentinel)).toEqual([]);
      await page.locator('.launch-search').click();
      await page.locator('#lookup-query').fill('1889856202001273007');
      await expect(page.locator('#lookup [role=status]')).toHaveAttribute('data-engine', 'pagefind');
      await expect(page.locator('#lookup li')).toHaveCount(0);
      await expect(page.locator('#lookup a')).toHaveCount(1);
      await expect(page.locator('#lookup a')).toHaveAttribute('href',base+'/'+lang+'/wiki/');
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
    // Work exclusively against the disposable reviewed edition. No issue is sent.
    await page.goto(host + '/zh/resources/');
    await page.locator('#watch-project').selectOption('tiny-tapeout');
    await page.locator('#watch-form button').click();
    await expect(page.locator('#watch-items a')).toHaveCount(1);
    await page.locator('#watch-topic').selectOption('pdk');
    await page.locator('#watch-form button').click();
    await expect(page.locator('#watch-rules button')).toHaveCount(2);
    await expect(page.locator('#watch-items a')).toHaveCount(1);
    const exportFile = page.waitForEvent('download');
    await page.locator('#watch-export').click();
    const saved = JSON.parse(read(await (await exportFile).path()));
    expect(Object.keys(saved)).toEqual(['version', 'rules']);
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#watch-clear').click();
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    await page.locator('#watch-file').setInputFiles({
      name: 'subscriptions.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)),
    });
    await expect(page.locator('#watch-rules button')).toHaveCount(2);
    await page.goto(host + '/en/resources/');
    await expect(page.locator('#watch-items a')).toHaveCount(1);
    await expect(page.locator('#watch-summary')).toContainText('0 changes');
    const endpoint = host + '/api/v1/editions.json';
    await page.route(endpoint, (route) => route.abort());
    await page.reload();
    await expect(page.locator('#watch-sync')).toContainText('last sync v1');
    await expect(page.locator('#watch-items a')).toHaveCount(0);
    await page.unroute(endpoint);
    await page.goto(host + '/en/events/tt01-opens/');
    const trail = page.locator('details[data-trace]');
    await trail.locator('summary').press('Enter');
    await expect(trail.locator('[data-trace-record="tt01-opens"]')).toContainText('2022-08-17');
    await expect(trail.locator('[data-trace-source="tt01-report"]')).toContainText('2022-09-04');
    // The submission report and register are joined by independent evidence
    // of the shuttle operator's address. No manufacturing site is inferred.
    await expect(trail.locator('[data-trace-source]')).toHaveCount(3);
    await expect(trail.locator('[data-trace-source="shuttle-list"]')).toHaveCount(1);
    await expect(trail.locator('[data-trace-source="ev81-ef"]')).toHaveCount(1);
    await expect(page.locator('.aliases a[href*="role=institution"]')).toHaveCount(1);
    await expect(page.locator('.aliases a[href*="role=foundry"]')).toHaveCount(0);
    await trail.locator('summary').press('Space');
    await page.locator('#correction summary').click();
    await page.locator('#correct-note').fill('Please check the date.');
    await page.locator('#correct-url').fill('https://example.org/updated');
    await page.locator('#correction form button').click();
    await expect(page.locator('#correct-result textarea')).toHaveValue(/tt01-opens · v1/);
    await expect(page.locator('#correct-result textarea')).toHaveValue(/tt01-launch/);
    await expect(page.locator('#correct-result a')).toHaveAttribute('href', 'https://github.com/retroSoC/material/issues/new');
    await page.locator('#correct-note').fill('Revised note');
    await expect(page.locator('#correct-result')).toBeHidden();
    const old = read(file('en/wiki/tiny-tapeout/index.html'));
    unlinkSync(f.path('content/wiki/tiny-tapeout/en.md'));
    f.change('data/metrics.yaml', 'value: 152', 'value: 9876');
    expect(() => candidates(f.root, f.state(), ['tt01'], 'stale')).toThrow('en.md');
    // This is the only batch reviewed against the updated interface. Its
    // withdrawal must still rebuild the remaining older content on that UI.
    f.change('site/src/lib/illustration.ts', "'TT10'", "'TT10 proposal'");
    f.decide('retrosoc');
    await materialize(f.root, candidates(f.root, f.state(), ['retrosoc'], 'Independent release'));
    // Search Q&A, the trace and the correction form each pin this edition.
    expect(old).toContain('data-edition="1"');
    expect(old).toContain('tiny-tapeout · v1</small>');
    expect(old).toContain('data-lookup="'+base+'/en/program-index/lookup-1.json"');
    const updated = old.replace('data-edition="1"', 'data-edition="2"')
      .replace('/en/program-index/lookup-1.json"', '/en/program-index/lookup-2.json"')
      .replace('tiny-tapeout · v1</small>', 'tiny-tapeout · v2</small>')
      .replace('data-query-revision="1"', 'data-query-revision="2"')
      .replace('data-revision="1"', 'data-revision="2"')
      .replaceAll('<small>v1</small>', '<small>v2</small>');
    const latest = read(file('en/wiki/tiny-tapeout/index.html'));
    // A newly approved TT10 also enables its prompt in the site-wide dialog.
    // Astro adds its scoped style marker. Exclude only this optional prompt block.
    const stripPrompts=(html:string)=>html.replace(/<div class="ask-samples"(?: data-astro-cid-[a-z0-9]+)?>[\s\S]*?<\/div>/,'');
    expect(old).not.toContain('When will TT10 reopen?');
    expect(latest).toContain('When will TT10 reopen?');
    expect(stripPrompts(latest)).toBe(stripPrompts(updated));
    await page.keyboard.press('Escape');
    await trail.locator('summary').click();
    await expect(trail).toContainText('Cannot verify');
    await expect(trail.locator('[data-trace-source]')).toHaveCount(0);
    await page.locator('#correction summary').click();
    await expect(page.locator('#correct-note')).toHaveValue('Revised note');
    // The open v1 page may not label a suggestion as v2, even when IDs and URLs still match.
    await page.locator('#correction form button').click();
    await expect(page.locator('#correct-status')).toContainText('Refresh');
    await expect(page.locator('#correct-result')).toBeHidden();
    await page.goto(host + '/en/events/tt01-opens/');
    await page.locator('#correction summary').click();
    await page.locator('#correct-note').fill('Checked on the new page.');
    await page.locator('#correct-url').fill('https://example.org/updated');
    await page.locator('#correction form button').click();
    await expect(page.locator('#correct-result textarea')).toHaveValue(/tt01-opens · v2/);
    expect(read(file('zh/wiki/tiny-tapeout/index.html'))).toContain('>152</dd>');
    expect(manifest().pages.length).toBe(24 * languages.length);
    for (const lang of ['zh', 'en']) {
      expect(
        (await browserSearch(page, lang, sentinel)).some((path) => path.endsWith('/news/retrosoc-tt10/')),
      ).toBe(true);
    }
    expect(manifest().records.filter((id: string) => id === 'shuttle-list')).toHaveLength(1);

    await page.goto(host + '/zh/tapeouts/tt01/');
    await trail.locator('summary').click();
    await expect(trail).toContainText('v1 → v2');
    await expect(trail.locator('[data-trace-record="tt01-projects"]')).toContainText('签核批次 v1');
    await expect(trail.locator('[data-trace-record="tt01-projects"]')).toContainText('152');
    await expect(trail.locator('[data-trace-source="tt01-report"]')).toHaveCount(1);
    await page.keyboard.press('/');
    await page.locator('#ask-mode').click();
    const askInput=page.locator('#ask-query');
    await askInput.fill('TT01 有多少个投稿项目？');
    await askInput.press('Enter');
    await expect(page.locator('[data-claim="tt01-projects"]')).toContainText('152');
    // Withdrawal of shared evidence must rebuild every derived surface.
    await materialize(f.root, {
      kind: 'withdraw',
      target: 'shuttle-list',
      editor: 'Fixture editor',
      reason: 'Source retracted',
    });
    expect(manifest().pages.length).toBe(14 * languages.length);
    expect(manifest().revision).toBe(3);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await expect(page.locator('.ask-feedback')).toContainText('无法核实');
    await expect(page.locator('#answer-body a')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(trail).toContainText('无法核实');
    await expect(trail.locator('a')).toHaveCount(0);
    expect(read(file('api/v1/editions/3/relations.json'))).not.toContain('tt01');
    await page.goto(host + '/en/resources/');
    await expect(page.locator('#watch-items')).toContainText('Withdrawn');
    await expect(page.locator('#watch-items a')).toHaveCount(0);
    await page.goto(host + '/zh/resources/');
    await expect(page.locator('#watch-items')).toContainText('已撤回');
    await page.locator('#watch-read').click();
    await expect(page.locator('#watch-items')).toBeEmpty();
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({
      rules: [{project:'tiny-tapeout',topic:''}], baseline: {revision:3,seen:{},updates:{}},
    })), 'material:' + base + ':following:1');
    await page.reload();
    await expect(page.locator('#watch-form button')).toBeEnabled();
    await expect(page.locator('#watch-sync')).toContainText('v3');
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    expect(existsSync(file('api/v1/editions/2/archive.json'))).toBe(false);
    expect(existsSync(file('api/v1/records/events/tt01-opens.json'))).toBe(false);
    expect(JSON.parse(read(file('api/v1/changes/2-3.json'))).removed).toContain('events/tt01-opens');
    expect(read(file('api/v1/editions/3/archive.json'))).not.toContain(sentinel);
    expect(read(file('api/v1/archive.json'))).not.toMatch(/tt01|retrosoc|9876/i);
    expect(read(file('en/wiki/xiangshan/index.html'))).not.toContain('When will TT10 reopen?');
    expect(read(file('sitemap.xml')).replaceAll(siteAddress().origin, '')).not.toMatch(/tiny-tapeout|retrosoc/i);
    for (const filename of ['entities.csv', 'events.jsonl', 'projects.json', 'news.json']) {
      expect(read(file('api/v1/' + filename))).not.toMatch(/tt01|retrosoc|9876/i);
    }
    for (const lang of ['zh', 'en']) {
      const index = read(file(lang + '/search.json'));
      expect(index).not.toMatch(/tiny-tapeout|retrosoc|9876/i);
      expect(index).toContain('xiangshan');
      expect(index).not.toContain('/tapeouts/tt01/');
      // The canonical host and repository URL always contain the organization name.
      // Check the published directory itself, including hidden metadata and links.
      const directory = await page.evaluate(html => {
        const root = new DOMParser().parseFromString(html, 'text/html').querySelector('main')!;
        return {
          ids: Array.from(root.querySelectorAll('[data-project-id]'), el => el.getAttribute('data-project-id')),
          markup: root.innerHTML,
        };
      }, read(file(lang + '/landscape/index.html')));
      const atlas = read(file(lang + '/atlas/index.html'));
      // The surviving tapeout has a documented partner. Neither the return
      // nor any of the withdrawn events may inherit that affiliation.
      expect(atlas).toContain('data-coverage-count>1 / 2<');
      expect(atlas.match(/data-atlas-row=/g)).toHaveLength(1);
      expect(atlas.match(/class="map-pin"/g)).toHaveLength(1);
      expect(atlas).toContain('id="atlas-yanqihu-tapeout"');
      expect(atlas).toContain('data-region="cn"');
      // The all-events view keeps the unlocated return in its own row.
      const missing = await page.evaluate(html => {
        const doc = new DOMParser().parseFromString(html,'text/html');
        return [...doc.querySelectorAll('[data-unplaced]')].map(row=>({
          id:row.querySelector('.atlas-event')?.id, hidden:row.hasAttribute('hidden'),
          kind:JSON.parse(row.getAttribute('data-unplaced')!).geo,
        }));
      },atlas);
      expect(missing).toEqual([{id:'atlas-yanqihu-return',hidden:true,kind:'insufficient'}]);
      expect(atlas).not.toMatch(/tt01-opens|retrosoc-plan/);
      const stats = read(file(lang + '/statistics/index.html'));
      expect(stats).toContain('data-stat="events">2<');
      expect(stats).not.toContain('/tapeouts/tt01/');
      const zeroTopics = await page.evaluate(html =>
        [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('[data-stat-topic]')]
          .filter(row => row.querySelector('b')?.textContent === '0').map(row=>row.hasAttribute('href')),stats);
      expect(zeroTopics.length).toBeGreaterThan(0);
      expect(zeroTopics.some(Boolean)).toBe(false);
      expect(directory.ids).toEqual(['xiangshan']);
      expect(directory.markup).not.toMatch(/tiny-tapeout|retrosoc|9876/i);
      expect(directory.markup).toContain('/wiki/xiangshan/');
      expect(existsSync(file(lang + '/tapeouts/tt01/index.html'))).toBe(false);
      expect(read(file(lang + '/tapeouts/index.html'))).not.toContain('TT01');
    }
    for (const lang of ['zh', 'en']) {
      expect(await browserSearch(page, lang, sentinel)).toEqual([]);
      expect(existsSync(file(lang + '/wiki/tiny-tapeout/index.html'))).toBe(false);
      expect(existsSync(file(lang + '/news/retrosoc-tt10/index.html'))).toBe(false);
      expect(read(file(lang + '/feed.xml')).replaceAll(siteAddress().origin, '')).not.toMatch(/tt01|retrosoc/i);
      expect(read(file(lang + '/atom.xml')).replaceAll(siteAddress().origin, '')).not.toMatch(/tt01|retrosoc/i);
      expect(read(file(lang + '/feed.json')).replaceAll(siteAddress().origin, '')).not.toMatch(/tt01|retrosoc/i);
      expect(existsSync(file(lang + '/feeds/project/tiny-tapeout/'))).toBe(false);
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
    expect(existsSync(file('zh/feed.xml'))).toBe(false);
  } finally {
    f.cleanup();
  }
});

test('published search, subscription scopes and language links agree on the project base', async ({ page }) => {
  test.setTimeout(90000);
  const f = fixture();
  try {
    const names = ['tt01', 'yanqihu', 'isa', 'education'];
    for (const name of names) f.decide(name);
    const { out } = await materialize(f.root, candidates(f.root, f.state(), names, 'Bilingual search fixture'));
    await serve(page, out);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'languages', { value: ['ja', 'zh-TW', 'en'] });
    });
    await verifyLanguageEntry(page, host + '/', 'ja');
    const { site } = siteAddress();
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' });
    const documents = files
      .filter((name) => name.endsWith('.xml'))
      .map((name) => [name, read(join(out, name))]);
    const errors = await page.evaluate((documents) => {
      const parser = new DOMParser();
      return documents.flatMap(([name, text]) => {
        const doc = parser.parseFromString(text, 'application/xml');
        const expected = name.endsWith('sitemap.xml') ? 'urlset' : name.endsWith('atom.xml') ? 'feed' : 'rss';
        return doc.querySelector('parsererror') || doc.documentElement.localName !== expected ? [name] : [];
      });
    }, documents);
    expect(errors).toEqual([]);
    for (const lang of languages) {
      for (const [query, id] of [
        ['香山', 'xiangshan'],
        ['XiangShan', 'xiangshan'],
        ['一生一芯', 'ysyx'],
        ['YSYX', 'ysyx'],
        ['TT01', 'tiny-tapeout'],
        ['RISC-V', 'risc-v'],
      ]) {
        const hits = await browserSearch(page, lang, query);
        expect(
          hits.filter((url) => url === base + '/' + lang + '/wiki/' + id + '/'),
          lang + query,
        ).toHaveLength(1);
      }
      await page.goto(host + '/' + lang + '/resources/');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site + lang + '/resources/');
      for (const peer of languages) {
        await expect(page.locator('link[hreflang="' + languageTags[peer] + '"]')).toHaveAttribute(
          'href',
          site + peer + '/resources/',
        );
      }
      await expect(page.locator('link[rel=alternate][type]')).toHaveCount(3);
      const prefix = base + '/' + lang + '/feeds/project/tiny-tapeout/';
      await page.locator('#channel').selectOption(prefix);
      await expect(page.locator('#feed-count')).toHaveText('1');
      for (const file of ['feed.xml', 'atom.xml', 'feed.json']) {
        await expect(page.locator('[data-format="' + file + '"] a')).toHaveAttribute('href', prefix + file);
        expect(read(join(out, lang, 'feeds/project/tiny-tapeout', file))).toContain(
          site + lang + '/news/tt01-on-mpw7/',
        );
      }
      await page.locator('.launch-search').click();
      if(lang==='ja'){
        const search=async(value:string)=>{
          await page.locator('#lookup-query').fill(value);
          await expect(page.locator('#lookup [role=status]')).toHaveAttribute('data-engine','pagefind');
          return page.locator('#lookup li a').evaluateAll(rows=>rows.map(a=>a.getAttribute('href')));
        };
        const tt=await search('TT01');
        expect(tt).toContain(base+'/ja/wiki/tiny-tapeout/');
        expect(await search('ＴＴ０１')).toEqual(tt);
        const kana=await search('テープアウト');
        expect(kana.length).toBeGreaterThan(0);
        expect(await search('てーぷあうと')).toEqual(kana);
        expect(await search('ﾃｰﾌﾟｱｳﾄ')).toEqual(kana);
      }
      await page.locator('#lookup-query').fill('152');
      await expect(page.locator('#lookup [role=status]')).toHaveAttribute('data-engine', 'pagefind');
      await expect(page.locator('#lookup a[href$="/wiki/tiny-tapeout/"]')).toHaveCount(1);
      await page.locator('#lookup-query').fill('TT01');
      await expect(page.locator('#lookup [role=status]')).toHaveAttribute('data-engine', 'pagefind');
      await expect(page.locator('#lookup a[href$="/wiki/tiny-tapeout/"]')).toHaveCount(1);
      await expect(page.locator('#lookup a[href$="/news/tt01-on-mpw7/"]')).toHaveCount(1);
      const requests:string[]=[];
      page.on('request',r=>requests.push(r.url()));
      await page.locator('#ask-mode').press('Enter');
      const prompt=page.locator('#ask-query');
      await expect(prompt).toBeFocused();
      expect(requests.some(u=>u.includes('/api/v1/'))).toBe(false);
      await prompt.fill(lang==='ja'?'TT01 の応募件数は何件ですか？':lang==='zh-tw'?'TT01 有多少件投稿？':lang==='zh'?'TT01 有多少个投稿项目？':'How many projects were submitted to TT01?');
      await prompt.press('Enter');
      const answer=page.locator('[data-claim=tt01-projects]');
      await expect(answer).toContainText('152');
      await expect(answer.locator('.answer-target')).toHaveAttribute('href',base+'/'+lang+'/tapeouts/tt01/');
      await expect(answer.locator('[data-evidence=tt01-report] a')).toHaveAttribute('href',/tt01-launch/);
      const subscription=page.locator('#answer-body [data-action=preview][href*="topic=fabrication"]');
      const target='/resources/?project=tiny-tapeout&topic=fabrication#following';
      await expect(subscription).toHaveAttribute('href',base+'/'+lang+target);
      await page.locator('#answer-language').selectOption(lang==='zh'?'en':'zh');
      await expect(answer.locator('.answer-target')).toHaveAttribute('href',base+'/'+(lang==='zh'?'en':'zh')+'/tapeouts/tt01/');
      await expect(subscription).toHaveAttribute('href',base+'/'+(lang==='zh'?'en':'zh')+target);
      await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,
        value:{writeText:async(value:string)=>{document.documentElement.dataset.recordCopy=value}}}));
      await answer.locator('button').click();
      expect(await page.locator('html').getAttribute('data-record-copy')).toBe(host+'/'+(lang==='zh'?'en':'zh')+'/tapeouts/tt01/');
      await prompt.fill('secret-marker-1035');
      await prompt.press('Enter');
      await expect(page.locator('#ask-result')).toHaveAttribute('data-status','insufficient');
      await expect(page.locator('#ask-result')).toBeVisible();
      expect(requests.filter(u=>u.endsWith('archive.json'))).toHaveLength(1);
      expect(requests.every(u=>!u.includes('secret-marker'))).toBe(true);
      await page.route(host+'/api/v1/editions.json',r=>r.abort());
      await prompt.fill('When did TT01 close?');
      await prompt.press('Enter');
      await expect(page.locator('.ask-feedback')).toContainText(lang==='ja'?'現在の版を確認できません':lang==='zh-tw'?'無法確認目前版本。請連上網路後重新整理頁面，或切回搜尋。':lang==='zh'?'无法核实':'Cannot verify');
      await expect(page.locator('#answer-body a')).toHaveCount(0);
      await page.unroute(host+'/api/v1/editions.json');
      await page.locator('#search-mode').click();
      await expect(page.locator('#lookup-query')).toHaveValue('TT01');
      await page.keyboard.press('Escape');
    }
  } finally {
    f.cleanup();
  }
});

test('a submitted correction needs editorial review and yields one bilingual update', async ({page}) => {
  test.setTimeout(120000);
  const f = fixture();
  const out = f.path('.cache/editorial/public');
  try {
    const data = f.snapshot('tt01').data;
    const original = data.sources.find((s) => s.id === 'tt01-report')!;
    const pair = { zh:'示例专题', 'zh-tw':'範例專題', en:'Fixture perspective', ja:'テスト用の特集' };
    const issue: Issue = {
      id:'fixture', period:'year', until:'2022-12-31', title:pair, intro:pair,
      sections:[{event:'tt01-opens', sources:[original.id], heading:pair, body:pair}], pin:'',
    };
    issue.pin = evidencePin(data,issue)!;
    writeFileSync(f.path('data/insights.yaml'), JSON.stringify([issue]));
    f.decide('tt01');
    await materialize(f.root,candidates(f.root,f.state(),['tt01'],'Initial edition'));
    await serve(page,out);
    expect(existsSync(join(out,'en/insights/fixture/index.html'))).toBe(true);
    expect(read(join(out,'en/search.json'))).toContain('insights/fixture');
    await page.goto(host + '/en/resources/');
    await page.selectOption('#watch-project','tiny-tapeout');
    await page.click('#watch-form button');
    await page.selectOption('#watch-topic','pdk');
    await page.click('#watch-form button');
    await expect(page.locator('#watch-items li')).toHaveCount(1);
    await page.goto(host + '/en/events/tt01-opens/#correction');
    await expect(page.locator('#correct-original')).toHaveAttribute('href',original.url);
    const proposed = 'https://example.org/updated-citation';
    await page.fill('#correct-note','Please update this source.');
    await page.fill('#correct-url','https://user:password@example.org/');
    await page.click('#correction form button');
    await expect(page.locator('#correct-status')).toContainText('without credentials');
    await expect(page.locator('#correct-result')).toBeHidden();
    await page.fill('#correct-url',proposed);
    await page.click('#correction form button');
    await expect(page.locator('#correct-result')).toBeVisible();
    const draft = await page.inputValue('#correct-result textarea');
    const proposedCorrection = parseCorrection(JSON.parse(draft.split('\n').at(-1)!));
    const seen = new Set<string>();
    expect(triage(proposedCorrection,1,[original.url],seen)).toBe('needs-editor');
    expect(triage(proposedCorrection,1,[original.url],seen)).toBe('duplicate');
    f.change('data/sources.yaml',original.url,proposed);
    f.decide('tt01','changes-requested');
    expect(()=>candidates(f.root,f.state(),['tt01'],'Rejected')).toThrow();
    expect(read(join(out,'api/v1/archive.json'))).not.toContain(proposed);
    f.decide('tt01');
    await materialize(f.root,candidates(f.root,f.state(),['tt01'],'Editor checked replacement'));
    for (const lang of languages) {
      expect(existsSync(join(out,lang,'insights/fixture/index.html'))).toBe(false);
      expect(read(join(out,lang,'index.html'))).not.toContain('class="insight-launch"');
      expect(read(join(out,lang,'sitemap.xml'))).not.toContain('insights/fixture');
      expect(read(join(out,lang,'search.json'))).not.toContain('insights/fixture');
    }
    await page.goto(host + '/en/resources/');
    await expect(page.locator('#watch-summary')).toContainText('1 change');
    await page.click('#watch-changes');
    await expect(page.locator('#watch-items li')).toHaveCount(1);
    await expect(page.locator('#watch-items')).toContainText('Updated');
    await switchLanguage(page);
    await expect(page.locator('#watch-summary')).toContainText('1 条变更');
    await expect(page.locator('#watch-items li')).toHaveCount(1);
    await page.locator('.watch-review').click();
    await expect(page.locator('#correct-original')).toHaveAttribute('href',proposed);
    await page.goto(host + '/zh/resources/');
    await page.click('#watch-read');
    await switchLanguage(page);
    await expect(page.locator('#watch-summary')).toContainText('0 changes');
  } finally { f.cleanup(); }
});

test('program details link both ways and search only the current edition',async ({page})=>{
  test.setTimeout(150000);
  const {pilot,batch}=await import('../program-fixture');
  const {stringify}=await import('yaml');
  const f=fixture();
  try {
    const data=structuredClone(pilot.data);
    const rows=data.events[0].details!;
    for(const row of rows)row.title.en=row.originalTitle;
    rows[0].technical!.en='Fabric sample with FABulous';
    rows[0].resources=[{kind:'slides',url:'https://example.org/slides',evidence:rows[0].evidence}];
    const missing=structuredClone(rows[0]);
    missing.id='unresolved-name';
    missing.title.en='Unconfirmed listing';
    missing.originalTitle='Unconfirmed listing';
    delete missing.summary;delete missing.technical;
    delete missing.summaryEvidence;delete missing.technicalEvidence;
    delete missing.credits![0].actor;delete missing.credits![0].identityEvidence;
    delete missing.resources;delete missing.links;
    missing.limitations={zh:'仅有署名','zh-tw':'僅有署名',en:'Credit only',ja:'表記のみ'};
    rows.push(missing);
    for (const [group,records] of Object.entries(data))
      writeFileSync(f.path('data/'+group+'.yaml'),stringify(records,{lineWidth:0}));
    const records=Object.values(data).flat().map(row=>row.id);
    writeFileSync(f.path('editorial/batches.yaml'),stringify([{name:batch,records}]));
    f.decide(batch);
    const {out}=await materialize(f.root,candidates(f.root,f.state(),[batch],'Program fixture'));
    await serve(page,out);
    const requests:string[]=[];
    page.on('request',req=>requests.push(req.url()));
    await page.goto(host+'/en/events/fsic-2025/');
    await expect(page.locator('#program .program-link')).toHaveCount(4);
    expect(requests.some(url=>url.includes('/program-index/'))).toBe(false);
    await page.locator('#session-fsic-2025-s014').click();
    await expect(page.locator('[data-program-detail] h1')).toHaveText(rows[0].originalTitle);
    await page.reload();
    await page.locator('.program-credits a[href*="/wiki/leo-moser/"]').click();
    await expect(page.locator('a.program-link')).toHaveCount(3);
    await page.locator('a[href*="/names/"]').first().click();
    await page.locator('a[href$="/details/unresolved-name/"]').click();
    await expect(page.locator('.program-note')).toHaveText('Credit only');
    await expect(page.locator('.program-credits a[href*="/wiki/"]')).toHaveCount(0);
    await page.goto(host+'/en/program/?person=leo-moser&year=2025&edition=fsic-2025');
    await expect(page.locator('[data-results] a')).toHaveCount(3);
    await page.locator('[name=topic]').fill('FABulous');
    await expect(page.locator('[data-results] a')).toHaveCount(1);
    await page.locator('[name=person]').selectOption('mohamed-gaber');
    await expect(page.locator('[data-results] a')).toHaveCount(0);
    await page.locator('.program-filters button[type=reset]').click();
    await expect(page.locator('[data-results] a')).toHaveCount(4);
    await page.locator('[name=resource]').selectOption('slides');
    await expect(page.locator('[data-results] a')).toHaveCount(1);
    await page.locator('[data-results] a').click();
    await page.locator('.program-bar a').first().click();
    await expect(page).toHaveURL(/events\/fsic-2025\/#session-fsic-2025-s014$/);
    await page.locator('.launch-search').click();
    await page.locator('#lookup-query').fill('FABulous');
    await expect(page.locator('#lookup [role=status]').first()).toHaveAttribute('data-engine','pagefind');
    const result=page.locator('#lookup li a[href$="/details/fsic-2025-s014/"]');
    await expect(result).toHaveCount(1);
    expect(requests.filter(url=>url.includes('/program-index/lookup-'))).toHaveLength(1);
    expect(requests.filter(url=>url.includes('/pagefind/fragment/'))).toHaveLength(0);
    await page.route('**/program-index/lookup-*.json',route=>route.abort());
    await page.reload();
    await page.locator('.launch-search').click();
    await page.locator('#lookup-query').fill('FABulous');
    await expect(page.locator('#lookup [role=status]').first()).toHaveAttribute('data-engine','pagefind');
    await expect(result).toHaveCount(1);
    expect(requests.some(url=>url.includes('/pagefind/fragment/'))).toBe(true);
    expect(requests.some(url=>url.includes('/api/v1/'))).toBe(false);
    await page.route('**/pagefind/**',route=>route.abort());
    await page.reload();
    await page.locator('.launch-search').click();
    await page.locator('#lookup-query').fill('Leo Moser FABulous');
    await expect(page.locator('#lookup [role=status]').first()).toContainText('Full text unavailable');
    await expect(page.locator('#lookup li a[href*="/details/"]')).toHaveCount(1);
  }finally{f.cleanup();}
});
