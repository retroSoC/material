import { expect, it } from 'vitest';
import { measure } from '../../tools/intake/audit';
import { observation } from '../../tools/intake/collect';
import { emptyState, applyBatch } from '../../tools/intake/state';
it('uses unique URL samples, keeps misses visible and refuses to overstate small runs', () => {
  const urls = Array.from({ length: 40 }, (_, i) => 'https://example.org/article/' + i);
  const sample = { since: '2026-10-01', until: '2026-11-01', indices: ['https://example.org/'], urls };
  const state = emptyState();
  const rows = urls
    .slice(0, 38)
    .map((url) =>
      observation(
        { url, feed: 'sample', nativeId: url, title: 'Example', language: 'en', published: '2026-10-21' },
        'body',
      ),
    );
  applyBatch(state, 'sample', { rows, holds: [] }, new Date().toISOString());
  const partial = emptyState();
  applyBatch(partial, 'sample', { rows: rows.slice(0, 37), holds: [] }, new Date().toISOString());
  applyBatch(
    partial,
    'manual-social',
    { rows: [{ ...rows[37], feed: 'manual-social' }], holds: [] },
    new Date().toISOString(),
  );
  expect(measure(partial, sample)).toMatchObject({ detected: 37, discoveryGate: 'below-target' });
  expect(measure(state, sample)).toMatchObject({
    detected: 38,
    expected: 40,
    sampleFraction: 0.95,
    discoveryGate: 'met',
    missing: urls.slice(38),
  });
  expect(measure(state, { ...sample, until: '2026-10-10' }).discoveryGate).toBe('below-target');
  expect(measure(state, { ...sample, urls: urls.slice(0, 10) }).discoveryGate).toBe('insufficient');
  expect(() => measure(state, { ...sample, urls: [urls[0], urls[0] + '?utm_source=x'] })).toThrow(
    'Duplicate',
  );
});
