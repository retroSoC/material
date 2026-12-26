import { join } from 'node:path';
import { z } from 'zod';
import { parse } from 'yaml';
import { read, slug } from '../editorial/batch';
import { sourceKey } from '../migration/parse';
import { readState, type State } from './state';
import { analyze } from './match';

const sample = z
  .strictObject({
    since: z.iso.date(),
    until: z.iso.date(),
    indices: z.array(z.url()).min(1),
    urls: z.array(z.url()).min(1),
  })
  .refine((row) => row.since <= row.until, 'Invalid audit window');
export function measure(state: State, input: unknown) {
  const verified = sample.parse(input);
  const normalize = (raw: string) => {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password)
      throw Error('Expected public HTTPS reference');
    return sourceKey(raw);
  };
  const expected = new Set(verified.urls.map(normalize));
  if (expected.size !== verified.urls.length) throw Error('Duplicate reference in benchmark');
  const found = new Set<string>();
  for (const c of Object.values(state.candidates)) {
    if (c.feed.startsWith('manual-')) continue;
    for (const o of c.revisions) {
      if (!o.lead && [o.published, o.updated].some((d) => d && d >= verified.since && d <= verified.until))
        found.add(normalize(o.url));
    }
  }
  const missing = [...expected].filter((url) => !found.has(url));
  const detected = expected.size - missing.length;
  return {
    window: [verified.since, verified.until],
    indexCount: verified.indices.length,
    expected: expected.size,
    detected,
    missing,
    extra: [...found].filter((url) => !expected.has(url)),
    sampleFraction: detected / expected.size,
    discoveryGate:
      expected.size < 30 ? 'insufficient' : detected / expected.size >= 0.95 ? 'met' : 'below-target',
  };
}

export function audit(dir: string, batch: string) {
  const state = readState(dir);
  const result = measure(state, parse(read(join(dir, slug.parse(batch) + '.sample.yaml'))));
  const queue = analyze(state);
  return {
    scope: 'manual URL sample only',
    ...result,
    baseline: queue.revision,
    observations: queue.observations,
    groups: queue.summary,
    execution: 'manual',
    automaticExpansion: false,
    reminder: 'Does not establish natural uptime, precision or editorial approval.',
  };
}
