import { z } from 'zod';
import { topics } from './archive';

const id = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const label = z.string().trim().min(1).max(600);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const link = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.port;
}, 'Expected a public HTTPS link without credentials or custom port');
const common = {
  id,
  name: label,
  entity: id,
  language: z.enum(['zh', 'en', 'bilingual']),
  topics: z.array(z.enum(topics)).min(1),
  interval: z.enum(['daily', 'weekly']),
  enabled: z.boolean(),
  pauseAfter: z.int().min(1).max(10),
};

// Changing a network boundary requires code review, not just a feed edit.
export const feedSchema = z.discriminatedUnion('adapter', [
  z.strictObject({
    ...common,
    adapter: z.literal('github'),
    url: z.enum([
      'https://api.github.com/repos/YosysHQ/yosys/releases',
      'https://api.github.com/repos/librelane/librelane/releases',
      'https://api.github.com/repos/siliconcompiler/siliconcompiler/releases',
    ]),
  }),
  z.strictObject({
    ...common,
    adapter: z.literal('rss'),
    url: z.enum([
      'https://lowrisc.org/feed/',
      'https://fossi-foundation.org/feed.xml',
      'https://riscv.org/feed/',
    ]),
  }),
  z.strictObject({ ...common, adapter: z.literal('ecos'), url: z.literal('https://openecos.com/news/') }),
  z.strictObject({
    ...common,
    adapter: z.literal('papers'),
    url: z.literal('https://rss.arxiv.org/atom/cs.AR'),
    entity: z.null(),
  }),
  z.strictObject({
    ...common,
    adapter: z.literal('website'),
    url: z.literal('https://tinytapeout.com/news/'),
  }),
  z.strictObject({
    ...common,
    adapter: z.literal('xiangshan'),
    url: z.literal('https://docs.xiangshan.cc/zh-cn/latest/feed_rss_created.xml'),
    updates: z.literal('https://docs.xiangshan.cc/zh-cn/latest/feed_rss_updated.xml'),
    index: z.literal('https://docs.xiangshan.cc/zh-cn/latest/blog/'),
  }),
]);

export const registrySchema = z
  .array(feedSchema)
  .min(1)
  .superRefine((feeds, ctx) => {
    for (const field of ['id', 'url'] as const) {
      const seen = new Set<string>();
      feeds.forEach((feed, i) => {
        if (seen.has(feed[field]))
          ctx.addIssue({ code: 'custom', path: [i, field], message: 'Duplicate ' + field });
        seen.add(feed[field]);
      });
    }
  });

export const windowSchema = z
  .strictObject({ since: z.iso.date(), until: z.iso.date() })
  .refine((w) => w.since <= w.until, 'Inverted date window');

// Unresolved entries stay separate, never invent an article URL from a date or title.
export const observationSchema = z
  .strictObject({
    feed: id,
    nativeId: label,
    url: link,
    title: label,
    language: z.enum(['zh', 'en']),
    published: z.iso.date().optional(),
    updated: z.iso.date().optional(),
    fingerprint: sha,
    prerelease: z.boolean().optional(),
    lead: z.strictObject({ author: label, identity: link }).optional(),
    upstreamVersion: z
      .string()
      .regex(/^v[1-9]\d*$/)
      .optional(),
  })
  .refine((o) => !!(o.published || o.updated), 'Missing source date');
export const holdSchema = z.strictObject({
  feed: id,
  title: label,
  endpoint: link,
  reason: label,
  identity: sha.optional(),
});
export const triageInput = z.strictObject({
  group: sha,
  version: sha,
  outcome: z.enum(['new-event', 'link-event', 'need-evidence', 'reject', 'correction']),
  event: id.optional(),
  reason: label,
  minutes: z.int().min(0).max(1440).nullable(),
});
export const triageReceipt = triageInput.extend({
  targetHash: sha.optional(),
  at: z.iso.datetime(),
  queuedAt: z.iso.datetime().nullable(),
  sources: z.array(z.strictObject({ id: sha, feed: id, fingerprint: sha })).min(1),
});
export type Triage = z.infer<typeof triageReceipt>;

export const candidateSchema = z
  .strictObject({
    id: sha,
    feed: id,
    firstSeen: z.iso.datetime(),
    lastSeen: z.iso.datetime(),
    status: z.enum(['pending', 'rejected', 'disputed']),
    revisions: z.array(observationSchema).min(1),
    revisionTimes: z.array(z.iso.datetime().nullable()).optional(),
  })
  .refine(
    (c) =>
      (!c.revisionTimes || c.revisionTimes.length === c.revisions.length) &&
      c.revisions.every((r) => r.feed === c.feed && r.nativeId === c.revisions[0].nativeId),
    'Inconsistent candidate identity',
  );

export const runSchema = z.strictObject({
  mode: z.enum(['manual', 'resume', 'tick', 'scheduled', 'drill']).optional(),
  plannedDate: z.iso.date().optional(),
  modelCalls: z.literal(0).optional(),
  machineCost: z.null().optional(),
  window: windowSchema,
  at: z.iso.datetime(),
  dryRun: z.boolean(),
  sources: z.array(
    z.strictObject({
      feed: id,
      result: z.enum(['ok', 'empty', 'failed', 'paused', 'unchanged']),
      elapsedMs: z.int().nonnegative().optional(),
      observed: z.int().nonnegative(),
      added: z.int().nonnegative(),
      revised: z.int().nonnegative(),
      held: z.int().nonnegative(),
      note: label.optional(),
    }),
  ),
});

export type Feed = z.infer<typeof feedSchema>;
export type Window = z.infer<typeof windowSchema>;
export type Observation = z.infer<typeof observationSchema>;
export type Candidate = z.infer<typeof candidateSchema>;
export type Hold = z.infer<typeof holdSchema>;
export type Run = z.infer<typeof runSchema>;
