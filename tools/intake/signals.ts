import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { read, slug } from '../editorial/batch';
import { history, replay } from '../editorial/history';
import { sourceKey } from '../migration/parse';
import { observation } from './collect';
import { applyBatch, withState, readState, type State } from './state';
import type { Archive } from '../../schemas/archive';

const https = z.url({ protocol: /^https$/ }).refine((s) => {
  const url = new URL(s);
  return !url.port && !url.username && !url.password && !url.search && !url.hash;
});
const lead = z.strictObject({
  channel: z.enum(['social', 'conference']),
  url: https,
  identity: https,
  author: z.string().trim().min(1).max(150),
  title: z.string().trim().min(1).max(350),
  published: z.iso.date(),
  language: z.enum(['zh', 'en']),
});
export function leads(input: unknown) {
  return z
    .array(lead)
    .min(1)
    .max(20)
    .parse(input)
    .map((item) => {
      const u = new URL(item.url);
      if (sourceKey(item.url) === sourceKey(item.identity))
        throw Error('Provide a separate identity reference');
      if (item.channel === 'social') {
        const post = sourceKey(item.url);
        if (!/^(x|linkedin):\d+$/.test(post)) throw Error('Unsupported post URL');
        if (
          post.startsWith('x:') &&
          item.author.replace(/^@/, '').toLowerCase() !== u.pathname.split('/')[1].toLowerCase()
        )
          throw Error('Handle and post disagree');
      }
      // Manual lead URLs are never fetched or promoted by the collector.
      return observation(
        {
          feed: 'manual-' + item.channel,
          nativeId: sourceKey(item.url),
          language: item.language,
          title: item.title,
          url: item.url,
          published: item.published,
          lead: { author: item.author, identity: item.identity },
        },
        item.author + ' ' + item.identity,
      );
    });
}
export async function recordLeads(dir: string, batch: string, apply: boolean) {
  const rows = leads(parse(read(join(dir, slug.parse(batch) + '.leads.yaml'))));
  return withState(dir, !apply, async (state, save) => {
    const result = [];
    for (const [feed, items] of Object.entries(Object.groupBy(rows, (r) => r.feed))) {
      result.push({
        feed,
        ...applyBatch(state, feed, { rows: items!, holds: [] }, new Date().toISOString()),
      });
    }
    save();
    return { preview: !apply, result, requiresOriginalAndIdentity: true };
  });
}

export function watch(data: Archive, state: State, today: string) {
  z.iso.date().parse(today);
  return data.tapeouts.map((run) => {
    const stage = data.events
      .filter((e) => e.shuttle === run.id)
      .map((e) => ({ id: e.id, on: e.on, kind: e.kind, sources: e.sources }));
    const signals = Object.values(state.candidates)
      .filter((c) => c.status === 'pending')
      .flatMap((c) => {
        const o = c.revisions.at(-1)!;
        const text = (o.title + ' ' + new URL(o.url).pathname).toLowerCase();
        const words = (value: string) =>
          value
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter(Boolean)
            .join(' ');
        const haystack = ' ' + words(text) + ' ';
        if (![run.id, run.name].some((key) => words(key) && haystack.includes(' ' + words(key) + ' ')))
          return [];
        const action = /cancel|取消/i.test(o.title)
          ? 'check-cancellation'
          : /return|received|回片/i.test(o.title)
            ? 'check-delivery'
            : /open|call|开放/i.test(o.title)
              ? 'check-opening'
              : /closed|deadline|截止/i.test(o.title)
                ? 'check-deadline'
                : 'review';
        return [{ candidate: c.id, url: o.url, action }];
      });
    const count = run.status === 'submitted' ? data.metrics.find((m) => m.shuttle === run.id)?.value : null;
    return {
      id: run.id,
      status: run.status,
      submittedProjects: count ?? null,
      stage,
      signals,
      window: run.call
        ? today < run.call.opens
          ? 'upcoming'
          : today > run.call.deadline
            ? 'expired'
            : 'within-window'
        : null,
      deadline: run.call?.deadline ?? null,
      reviewNeeded: signals.length > 0 || (!!run.call && today > run.call.deadline),
    };
  });
}

export function watchReport(dir: string, today: string) {
  const edition = replay(history('.'));
  return { revision: edition.last!.sequence, today, records: watch(edition.data, readState(dir), today) };
}
