import { languages } from '../schemas/archive';
import { languageTags } from '../site/src/lib/i18n';
import { describe, expect, it } from 'vitest';
import { summarizePreview, verifyPreview } from '../tools/workflow/replay';

const robots = '<meta name="robots" content="noindex,nofollow">';
function preview(base = '/') {
  const links = (current?: string) => languages.filter(lang => lang !== current).map(lang =>
    '<a href="' + base + lang + '/" hreflang="' + languageTags[lang] + '">').join('');
  const files = new Map([
    ['index.html', Buffer.from(robots + links())],
    ['404.html', Buffer.from(robots + links())],
    ['_astro/style.css', Buffer.from('example')],
  ]);
  for (const lang of languages) {
    files.set(lang + '/index.html', Buffer.from('<html lang="' + languageTags[lang] + '">' + robots + links(lang)));
    files.set(lang + '/search.json', Buffer.from(JSON.stringify([{
      name: 'test', kind: 'wiki', url: base + lang + '/', terms: 'test', aliases: [], info: 'test',
    }])));
  }
  return files;
}

const original = {
  format: 1, commit: 'a'.repeat(40), clean: true, node: '26.14.0', pnpm: '12.25.1',
  lockSha256: 'b'.repeat(64), skillsTree: 'c'.repeat(40), siteBase: '/',
  browser: { channel: 'chromium', playwright: '1.58.2', tests: 'not-run' },
  dist: summarizePreview(preview(), '/'),
};

describe('preview replay', () => {
  it('counts all four languages and hashes sorted relative paths and exact bytes without listing contents', () => {
    const files = preview();
    const summary = summarizePreview(new Map([...files].reverse()), '/');
    expect(summary).toEqual(original.dist);
    expect(summary).toMatchObject({ files: 11, zh: 1, 'zh-tw': 1, en: 1, ja: 1 });
    expect(JSON.stringify(summary)).not.toMatch(/style\.css|example|index\.html/);
    files.set('_astro/style.css', Buffer.from('example\n'));
    const changed = summarizePreview(files, '/');
    expect(changed.pathsSha256).toBe(summary.pathsSha256);
    expect(changed.sha256).not.toBe(summary.sha256);
    files.delete('_astro/style.css');
    files.set('_astro/other.css', Buffer.from('example'));
    const renamed = summarizePreview(files, '/');
    expect(renamed.pathsSha256).not.toBe(summary.pathsSha256);
    expect(renamed.sha256).not.toBe(summary.sha256);
  });

  it('requires a preview root, matching routes, expected languages and the actual base', () => {
    expect(summarizePreview(preview('/material/'), '/material/').zh).toBe(1);
    expect(() => summarizePreview(preview('/material/'), '/')).toThrow();
    for (const name of ['index.html', '404.html', ...languages.flatMap(lang => [lang + '/index.html', lang + '/search.json'])]) {
      const files = preview();
      files.delete(name);
      expect(() => summarizePreview(files, '/')).toThrow();
    }
    const files = preview();
    files.set('zh/events/index.html', files.get('zh/index.html')!);
    expect(() => summarizePreview(files, '/')).toThrow();
    expect(() => summarizePreview(preview().set('en/index.html', files.get('zh/index.html')!), '/')).toThrow();
  });

  it('requires three distinct alternate language targets and rejects a mixed-script label', () => {
    const files = preview('/material/');
    const html = files.get('en/index.html')!.toString();
    for (const bad of [
      html.replace('zh-Hant-TW', 'zh-Hans'),
      html.replace('/material/zh-tw/', '/material/zh/'),
      html.replace(/<a [^>]+zh-Hant-TW[^>]*>/, ''),
    ]) {
      files.set('en/index.html', Buffer.from(bad));
      expect(() => summarizePreview(files, '/material/')).toThrow();
    }
  });

  it('refuses missing preview safeguards, empty files and unexpected intake without echoing paths', () => {
    expect(() => summarizePreview(preview().set('index.html', Buffer.from('public')), '/')).toThrow();
    expect(() => summarizePreview(preview().set('mark.svg', Buffer.alloc(0)), '/')).toThrow();
    for (const path of ['data/library/record.jsonl', 'info.md', '.env', '_astro/debug.js.map']) {
      expect(() => summarizePreview(preview().set(path, Buffer.from('private')), '/'))
        .toThrow(/^Unexpected file in preview output\.$/);
    }
  });

  it('requires explicit output comparison for a different revision or environment', () => {
    expect(() => verifyPreview(original, original, '--verify')).not.toThrow();
    for (const change of [
      { commit: 'd'.repeat(40) }, { lockSha256: 'a'.repeat(64) }, { skillsTree: 'b'.repeat(40) },
      { node: '26.14.1' }, { pnpm: '12.25.2' }, { browser: { ...original.browser, channel: 'chrome' } },
    ]) {
      const current = { ...original, ...change };
      expect(() => verifyPreview(current, original, '--verify')).toThrow(/Revision or environment/);
      expect(() => verifyPreview(current, original, '--compare-output')).not.toThrow();
    }
  });

  it('rejects drift, malformed evidence, dirty inputs and claims of browser coverage in either mode', () => {
    for (const mode of ['--verify', '--compare-output'] as const) {
      for (const change of [
        { siteBase: '/material/' }, { dist: { ...original.dist, sha256: 'd'.repeat(64) } },
        { commit: 'short' }, { clean: false }, { format: 2 }, { unknown: true },
        { browser: { ...original.browser, tests: 'passed' } },
      ]) expect(() => verifyPreview(original, { ...original, ...change }, mode)).toThrow();
    }
  });
});

it('accepts a localized recovery page and only search entries that target emitted locale pages',()=>{
  const files=preview('/material/');
  files.set('404.html',files.get('index.html')!);
  const index=(url:string)=>Buffer.from(JSON.stringify([{name:'entry',kind:'wiki',url,terms:'entry',aliases:[],info:'details'}]));
  files.set('zh-tw/search.json',index('/material/zh/'));
  expect(()=>summarizePreview(files,'/material/')).toThrow();
  files.set('zh-tw/search.json',index('/material/zh-tw/'));
  files.set('zh/search.json',index('/material/zh/'));
  expect(summarizePreview(files,'/material/')).toMatchObject({zh:1,en:1});
  files.set('zh/search.json',index('/material/en/'));
  expect(()=>summarizePreview(files,'/material/')).toThrow();
  files.set('zh/search.json',index('/material/zh/news/missing/'));
  expect(()=>summarizePreview(files,'/material/')).toThrow();
});
