import { Server } from 'node:http';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

// Each test run serves a static directory and starts fresh browser contexts.
// Never cache navigations, API files, search indexes, or unversioned URLs here.
export function cacheBuildAssets(preview: object, root: string, prefix: string) {
  const assets = join(root, '_astro');
  function snapshot() {
    return readdirSync(assets, { withFileTypes: true })
      .filter(file => file.isFile() && /\.[\w-]{8}\.(js|css|woff2?|webp)$/.test(file.name))
      .map(file => [prefix + '_astro/' + file.name,
        createHash('sha256').update(readFileSync(join(assets, file.name))).digest('hex')] as const);
  }

  // Only Astro's static preview exposes the HTTP server. Other adapters
  // retain their original HTTP behavior and still run the complete suite.
  if (!('server' in preview) || !(preview.server instanceof Server)) return () => {};
  const before = new Map(snapshot());
  preview.server.prependListener('request', (req, res) => {
    if (req.method === 'GET' && req.url && before.has(req.url))
      res.setHeader('Cache-Control', 'private, max-age=3600, immutable');
  });
  return () => assert.deepEqual(new Map(snapshot()), before, 'Preview assets changed during browser checks');
}
