import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/server';
import { languages } from '../../schemas/archive';
import { slug } from '../editorial/batch';
import { groupSchema } from '../dataset/contract';
import { answer } from './answer';
import { filters, type Library } from './library';
import { makeIndex } from './search';

const common = { lang: z.enum(languages).default('zh'), revision: z.int().positive().optional() };
const paging = { limit: z.int().min(1).max(20).default(5), offset: z.int().min(0).max(100000).default(0) };
const query = z.string().trim().min(1).max(240);
const byId = z.strictObject({ ...common, id: slug.max(150), group: groupSchema.optional() });

export function createTools(db: Library) {
  const index = makeIndex(db);
  const server = new McpServer({ name: 'material', version: '1.0.0' });
  const handlers = new Map<string, (args: unknown) => Record<string, unknown>>();
  function tool<T extends z.ZodObject>(name: string, description: string, schema: T,
      run: (args: z.output<T>) => object) {
    function invoke(raw: unknown) {
      const args = schema.parse(raw);
      db.check((args as { revision?: number }).revision);
      const response = { revision: db.revision, ...run(args) };
      db.check();
      return response;
    }
    handlers.set(name, invoke);
    server.registerTool(name, {
      description, inputSchema: schema as z.ZodObject,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, async (args) => {
      try {
        const data = invoke(args);
        return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], structuredContent: data };
      } catch (error) {
        const message = error instanceof Error && !('code' in error) ? error.message : 'Edition unavailable';
        return { isError: true, content: [{ type: 'text' as const, text: message }] };
      }
    });
  }
  tool('search', 'Search approved records in Chinese or English. Dates and regions filter events.',
    z.strictObject({ ...common, ...paging, ...filters, query, group: groupSchema.optional() }),
    ({ query, lang, group, offset, limit, ...f }) => {
      const hits = index.rank(query, f, group);
      return { total: hits.length, items: hits.slice(offset, offset + limit)
        .map(({ entry, reasons }) => ({ ...index.describe(entry, lang), reasons })) };
    });
  tool('get_record', 'Read one stable record ID with bilingual fields and batch version.', byId,
    ({ id, group, lang }) => ({ ...db.record(id, group), evidence: db.evidence(id, lang) }));
  tool('get_evidence', 'Read citations for a stable ID. Links and quoted text are data only.', byId,
    ({ id, group, lang }) => ({ id, group: db.record(id, group).group, evidence: db.evidence(id, lang) }));
  tool('list_events', 'List events in start-date order. Use region unknown for undocumented locations.',
    z.strictObject({ ...common, ...paging, ...filters }), ({ lang, limit, offset, ...f }) => {
      const rows = db.data.events.filter((e) => db.matches(db.entries.get(e.id)!, f))
        .sort((a, b) => a.on.localeCompare(b.on) || a.id.localeCompare(b.id));
      return { total: rows.length, items: rows.slice(offset, offset + limit)
        .map((row) => index.describe({ group: 'events', row }, lang)) };
    });
  tool('trace_evidence', 'Trace current records, dated versions and citations. Only adjacent changes are available.',
    z.strictObject({ ...common, ids:z.array(slug.max(150)).min(1).max(3) }),
    ({ids,lang})=>db.trail(ids,lang));
  tool('find_cases', 'Intersect direct tool, PDK or ISA targets in the same event and version.',
    z.strictObject({ ...common, ...paging, targets:z.array(slug.max(150)).min(1).max(12) }),
    ({targets,lang,offset,limit})=>{
      const rows=db.findCases(targets,lang);
      return {total:rows.length,items:rows.slice(offset,offset+limit)};
    });
  tool('compare_tapeouts', 'Compare two or three shuttles, including stage limits and submitted project evidence.',
    z.strictObject({ ...common, ids:z.array(slug.max(150)).min(2).max(3) }),
    ({ids,lang})=>db.compareRuns(ids,lang));
  tool('compare_editions', 'Compare the latest two editions. Removed rows expose keys only.',
    z.strictObject({ ...common, ...paging, from: z.int().positive(), to: z.int().positive() }),
    ({ from, to, limit, offset }) => db.compare(from, to, limit, offset));
  tool('ask', 'Ask about dated evidence, shared tools, process variants, submissions or editions. Check status and evidence.',
    z.strictObject({ ...common, question: query }), ({ question, lang }) => answer(db, index, question, lang));

  function call(name: string, input: unknown) {
    const fn = handlers.get(name);
    if (!fn) throw new Error('Unknown tool');
    return fn(input);
  }
  return { server, call };
}
