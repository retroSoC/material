import { expect, it } from 'vitest';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cacheBuildAssets } from '../tools/release/preview-assets';
import { planViews, verifyViews } from '../tools/release/views';

const widths = [1320, 390];

it('assigns every URL exactly once per viewport, including the tail of odd inventories', () => {
  for (const [size, cpus, count] of [[1, 8, 2], [3836, 2, 2], [3836, 4, 4], [3837, 64, 4]]) {
    const paths = Array.from({length:size}, (_, i) => '/path/' + i);
    const plan = planViews(paths, widths, cpus);
    expect(plan).toHaveLength(count);
    for (const width of widths) {
      const urls = plan.filter(item => item.width === width).flatMap(item => item.routes);
      expect(urls.sort()).toEqual([...paths].sort());
    }
  }
});

it('requires the full page and fragment inventory at each width, even across shards', () => {
  const pages = ['/a/', '/b/'];
  const target = new Set(['/b/#%E5%9B%BE']);
  const shards = widths.flatMap(width => pages.map(url => ({
    width, anchors: new Map([[url, url === '/b/' ? ['图'] : []]]),
  })));
  const check = (rows: typeof shards) => verifyViews(pages, widths, rows, target);
  check(shards);
  expect(() => check(shards.slice(1))).toThrow('Incomplete');
  expect(() => check([...shards, shards[0]])).toThrow('Duplicate');
  expect(() => check([...shards.slice(1), {width:1320, anchors:new Map([['/c/', []]])}])).toThrow('Unexpected page');
  expect(() => check([...shards, {width:320, anchors:new Map()}])).toThrow('Unexpected viewport');
  expect(() => verifyViews([...pages, '/b/'], widths, shards, target)).toThrow('Duplicate manifest');
  for (const width of widths) {
    expect(() => check(shards.map(s => s.width === width && s.anchors.has('/b/')
      ? {width, anchors:new Map([['/b/', []]])} : s))).toThrow('Unknown fragment /b/#%E5%9B%BE at ' + width);
  }
});

it('limits HTTP cache reuse to existing hashed build assets and detects mutations', async () => {
  const root = mkdtempSync(join(tmpdir(),'preview-cache-'));
  const server = createServer((_req, res) => res.end('ok'));
  try {
    mkdirSync(join(root, '_astro'));
    const asset = join(root, '_astro', 'script.abCd_012.js');
    writeFileSync(asset, 'one');
    writeFileSync(join(root,'_astro','unhashed.js'), 'two');
    const verify = cacheBuildAssets({server}, root, '/material/');
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw Error('Expected a loopback port');
    const header = async (path: string, method = 'GET') => {
      const response = await fetch('http://127.0.0.1:' + addr.port + path, {method});
      await response.text();
      return response.headers.get('cache-control');
    };
    const path = '/material/_astro/script.abCd_012.js';
    expect(await header(path)).toContain('immutable');
    expect(await header(path, 'POST')).toBeNull();
    for (const url of [path + '?other', '/_astro/script.abCd_012.js', '/material/_astro/unhashed.js',
      '/material/_astro/missing.abCd_012.js', '/material/ja/', '/material/ja/search.json',
      '/material/api/v1/editions.json', '/material/pagefind/pagefind.js'])
      expect(await header(url)).toBeNull();
    verify();
    writeFileSync(asset, 'changed');
    expect(verify).toThrow('Preview assets changed');
  } finally {
    server.close();
    rmSync(root, {recursive:true,force:true});
  }
});
