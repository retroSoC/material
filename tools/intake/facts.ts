import { z } from 'zod';
import { topics, archiveSchema } from '../../schemas/archive';
import { hash, slug } from '../editorial/batch';
import type { Group } from './match';

const note = z.string().trim().min(1).max(800);
const date = archiveSchema.shape.events.element.shape.on;
const topic = z.enum(topics);
const locationRole = archiveSchema.shape.geography.element.shape.role;

// Evidence locators are local work orders, never approval receipts.
export const claimSchema = z
  .strictObject({
    statement: note,
    source: hash,
    locator: note,
    attribution: note,
    confidence: z.enum(['unverified', 'supported', 'conflict']),
    kind: z.enum(['announcement', 'plan', 'tapeout', 'return', 'result', 'context']),
    negated: z.boolean(),
    on: date.optional(),
    end: date.optional(),
    quantity: z.strictObject({ value: z.number(), unit: note }).optional(),
    place: z.strictObject({ name: note, role: locationRole }).optional(),
    note: note.optional(),
  })
  .refine(
    (c) => !c.end || (!!c.on && c.end.length === c.on.length && c.end >= c.on),
    'Check interval and precision',
  );

export const factSchema = z.strictObject({
  group: hash,
  version: hash,
  entities: z.array(slug),
  proposed: z.array(note),
  topics: z.array(topic),
  sourceDates: z
    .array(
      z.strictObject({
        fingerprint: hash,
        url: z.url(),
        published: z.iso.date().optional(),
        updated: z.iso.date().optional(),
      }),
    )
    .min(1),
  claims: z.array(claimSchema).max(10),
  flags: z.array(note),
});
export type Facts = z.infer<typeof factSchema>;

const rules: Array<[(typeof topics)[number], RegExp]> = [
  ['architecture', /risc[- ]?v|处理器架构|指令集/i],
  ['processor', /xiangshan|香山|processor|处理器|microarchitecture|\bsoc\b/i],
  ['eda', /yosys|synthesis|rtl|verilog|\beda\b|综合|版图|验证/i],
  ['pdk', /\bpdk\b|工艺|sky130|sg13g2|gf180/i],
  ['fabrication', /submitted|tape[- ]?out|shuttle|流片|回片|制造/i],
  ['education', /workshop|school|tutorial|培训|工作坊|课程/i],
  ['community', /coalition|community|biweekly|双周报|fork|conference|社区/i],
];

export function releaseTag(row: Group['entries'][number]) {
  const registry = [
    { feed: 'yosys-releases', repo: 'YosysHQ/yosys', entity: 'yosys', name: 'Yosys', author: 'YosysHQ' },
    {
      feed: 'librelane-releases',
      repo: 'librelane/librelane',
      entity: 'librelane',
      name: 'LibreLane',
      author: 'librelane',
    },
    {
      feed: 'siliconcompiler-releases',
      repo: 'siliconcompiler/siliconcompiler',
      entity: 'siliconcompiler',
      name: 'SiliconCompiler',
      author: 'siliconcompiler',
    },
  ];
  const project = registry.find((p) => p.feed === row.feed);
  if (!project) return;
  const prefix = 'https://github.com/' + project.repo + '/releases/tag/';
  const tag = row.url.slice(prefix.length);
  if (
    !row.url.startsWith(prefix) ||
    !/^v?\d+(?:\.\d+)+$/.test(tag) ||
    (project.entity === 'yosys' && !tag.startsWith('v'))
  )
    return;
  return { ...project, tag };
}

export function extract(group: Group): Facts {
  const titles = group.entries.map((e) => e.title).join(' ');
  const flags: string[] = [];
  if (group.entries.some((e) => e.lead)) flags.push('check-original-and-identity');
  if (group.entries.some((e) => e.upstreamVersion)) flags.push('verify-preprint-version');
  if (group.entries.some((e) => e.feed === 'fossi-bulletin')) flags.push('confirm-canonical-article');
  if (group.route !== 'unmatched') flags.push(group.route);
  if (group.entities.length !== 1) flags.push('resolve-entity');
  if (group.entries.some((e) => e.prerelease)) flags.push('pre-release');
  if (/first|fastest|largest|breakthrough|首次|第一|领先|突破|性能/i.test(titles))
    flags.push('check-comparison');
  if (/tape.?out|shuttle|流片|回片/i.test(titles)) flags.push('verify-shuttle-stage');
  const claims: Facts['claims'] = [];
  for (const row of group.entries) {
    const rel = releaseTag(row);
    if (rel && row.published)
      claims.push({
        statement: rel.name + ' ' + rel.tag + (row.prerelease ? ' (pre-release)' : ''),
        source: row.fingerprint,
        locator: 'release id ' + row.nativeId + ' / tag_name + published_at',
        attribution: rel.author,
        kind: 'announcement',
        confidence: 'unverified',
        negated: false,
        on: row.published,
      });
    else
      claims.push({
        statement: row.title,
        source: row.fingerprint,
        locator: 'title',
        attribution: row.feed,
        kind: 'context',
        confidence: 'unverified',
        negated: false,
      });
  }
  const dates = group.entries.map(({ fingerprint, url, published, updated }) => ({
    fingerprint,
    url,
    published,
    updated,
  }));
  const labels = rules.filter(([, pattern]) => pattern.test(titles)).map(([name]) => name);
  if (!labels.length && group.entries.every((row) => releaseTag(row))) labels.push('eda');
  if (!labels.length) flags.push('classify');
  return factSchema.parse({
    group: group.id,
    version: group.version,
    entities: group.entities,
    proposed: [],
    topics: labels,
    sourceDates: dates,
    claims,
    flags,
  });
}

export function validateFacts(input: unknown, group: Group, known: Set<string>) {
  const facts = factSchema.parse(input);
  const current = extract(group);
  if (
    facts.group !== current.group ||
    facts.version !== current.version ||
    group.status !== 'pending' ||
    JSON.stringify(facts.sourceDates) !== JSON.stringify(current.sourceDates)
  )
    throw Error('Candidate or source version changed');
  if (facts.entities.some((id) => !known.has(id))) throw Error('Unknown entities must stay proposals');
  if (facts.claims.some((c) => !facts.sourceDates.some((s) => s.fingerprint === c.source)))
    throw Error('Claim lacks a linked original');
  return facts;
}
// A model can produce a suggested file, but this file cannot sign a release.
// Editors must fill locators and review the result against the linked public original.
export const factBatch = z.strictObject({
  revision: z.int().positive(),
  history: hash,
  glossary: hash,
  records: z.array(factSchema).min(1).max(10),
});

export function batchFacts(groups: Group[], revision: number, history: string, glossary: string) {
  return factBatch.parse({ revision, history, glossary, records: groups.map(extract) });
}

export function verifyFacts(
  input: unknown,
  groups: Group[],
  known: Set<string>,
  revision: number,
  history: string,
  glossary: string,
) {
  const batch = factBatch.parse(input);
  if (batch.revision !== revision || batch.history !== history || batch.glossary !== glossary)
    throw Error('Refresh archive and glossary');
  const ids = new Set<string>();
  for (const item of batch.records) {
    const group = groups.find((g) => g.id === item.group);
    if (!group || ids.has(item.group)) throw Error('Unknown or duplicate group');
    ids.add(item.group);
    validateFacts(item, group, known);
  }
  return batch;
}
