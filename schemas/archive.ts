import { z } from 'zod';

export const languages = ['zh', 'en'] as const;
export type Language = typeof languages[number];
const text = z.string().trim().min(1);
const localized = z.strictObject({ zh: text, en: text });
const id = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const links = z.array(id).min(1);
const date = z.union([
  z.string().regex(/^[1-9]\d{3}$/, 'Expected a year'),
  z.string().regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM'),
  z.iso.date(),
]);

const source = z.strictObject({
  id,
  name: localized,
  author: text,
  authorUrl: z.url({ protocol: /^https$/ }).optional(),
  url: z.url({ protocol: /^https$/ }),
  grade: z.enum(['S', 'A', 'B', 'C']),
  verification: z.enum(['checked', 'pending']),
  published: date.optional(),
  // Origin in the fixed source snapshot, separate from the external citation.
  lines: z.array(z.string().regex(/^[1-9]\d*(?:-[1-9]\d*)?$/)).min(1),
});

const entity = z.strictObject({
  id, name: localized, intro: localized, aliases: z.array(text),
  kind: z.enum(['project', 'organization', 'person', 'technology']),
  silicon: z.strictObject({
    processNm: z.number().positive(),
    frequencyGHz: z.number().positive(),
    source: id,
  }).optional(),
  sources: links,
});

const event = z.strictObject({
  id, title: localized, summary: localized,
  kind: z.enum(['opening', 'deadline', 'tapeout', 'return', 'plan']),
  on: date, end: date.optional(),
  entity: id, shuttle: id.optional(), sources: links,
  location: id.optional(),
});

const news = z.strictObject({
  id, title: localized, summary: localized,
  source: id, events: links,
});

const tapeout = z.strictObject({
  id, name: text, parent: id.optional(),
  status: z.enum(['host', 'submitted', 'cancelled']),
  process: text.optional(), sources: links,
});

const metric = z.strictObject({
  id, shuttle: id, measure: z.literal('submitted-projects'),
  value: z.int().nonnegative(), sources: links,
});

const geography = z.strictObject({
  id, name: localized,
  role: z.enum(['venue', 'institution', 'author', 'foundry']),
  sources: links,
});

export const archiveSchema = z.strictObject({
  sources: z.array(source),
  entities: z.array(entity),
  events: z.array(event),
  news: z.array(news),
  tapeouts: z.array(tapeout),
  metrics: z.array(metric),
  geography: z.array(geography),
});

export type Archive = z.infer<typeof archiveSchema>;
export type Project = Archive['entities'][number];
export type Milestone = Archive['events'][number];
export type Report = Archive['news'][number];
export type Source = Archive['sources'][number];

export function schemaText() {
  return JSON.stringify(z.toJSONSchema(archiveSchema, {
    target: 'draft-2020-12', reused: 'ref', io: 'input',
  }), null, 2) + '\n';
}
