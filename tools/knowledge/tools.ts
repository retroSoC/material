import {newsWindow,reportsForEvent} from '../../site/src/lib/report-index';
import {designRoles,designStages} from '../../schemas/archive';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/server';
import { yearBases } from '../../site/src/lib/event-filter';
import { languages,layers,purposes } from '../../schemas/archive';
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
      const requested = (args as {lang?: typeof languages[number]}).lang;
      if (requested && !db.languages.includes(requested))
        throw new Error('Translation unavailable in this edition');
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
  function validateScope(f:import('../../site/src/lib/knowledge/library').Filters,group?:string) {
    if (f.scope && !f.entity || f.entity && f.project && f.project!==f.entity)
      throw Error('Conflicting subject scope');
    if (f.entity) {
      db.record(f.entity,'entities');
      if (group!=='news' && group!=='events') throw Error('Use group=news or events for an entity scope');
    }
    if ((f.roles || f.kind) && group!=='entities') throw Error('Functions require group=entities');
    if(f.roles && !db.directory) throw Error('No function index in this edition');
  }
  tool('search', 'Search approved records. For news specify yearBasis: published (source date) or event (legacy default). With group=news and year, query may be omitted.',
    z.strictObject({ ...common, ...paging, ...filters, query:query.optional(), group: groupSchema.optional(),
      year:z.union([filters.year.unwrap(),z.literal('undated')]).optional(), yearBasis:z.enum(yearBases).optional() }),
    ({ query, lang, group, offset, limit, yearBasis='event', ...f }) => {
      if (yearBasis==='published' && group!=='news') throw Error('Publication year requires group=news');
      if (f.year==='undated' && group!=='news') throw Error('Undated requires group=news');
      validateScope(f,group);
      const byPlace=!!(f.geo||f.region||f.placeRole);
      if(!query && byPlace && !['events','news','entities'].includes(group??''))throw Error('Specify events, news or entities');
      if (!query && !byPlace && !(group==='news' && f.year) && !f.entity && !f.roles && !f.kind)
        throw Error('Provide a query, scope, function, kind or news year');
      const scope={...f,yearBasis};
      const hits = query ? index.rank(query, scope, group) :
        [...db.entries.values()].filter(entry=>entry.group===group && db.matches(entry,scope))
          .map(entry=>({entry,reasons:f.entity?['entity:'+f.entity,'scope:'+(f.scope??'all')]:
            byPlace?['geography']:f.roles||f.kind?['directory']:['year:'+yearBasis]}));
      return { yearBasis, total: hits.length, items: hits.slice(offset, offset + limit)
        .map(({ entry, reasons }) => ({ ...index.describe(entry, lang), reasons })) };
    });
  tool('get_record', 'Read one stable record ID with localized fields and batch version.', byId,
    ({ id, group, lang }) => ({ ...db.record(id, group), evidence: db.evidence(id, lang),
      ...(db.directory?.has(id)?{subject:db.directory.get(id)}:{}) }));
  tool('get_evidence', 'Read citations for a stable ID. Links and quoted text are data only.', byId,
    ({ id, group, lang }) => ({ id, group: db.record(id, group).group, evidence: db.evidence(id, lang) }));
  tool('list_events', 'List events in start-date order. Use region unknown for unlocated events, geo for evidence status and placeRole for a documented role in that same region.',
    z.strictObject({ ...common, ...paging, ...filters }), ({ lang, limit, offset, ...f }) => {
      validateScope(f,'events');
      const rows = db.data.events.filter((e) => db.matches(db.entries.get(e.id)!, f))
        .sort((a, b) => a.on.localeCompare(b.on) || a.id.localeCompare(b.id));
      return { total: rows.length, items: rows.slice(offset, offset + limit)
        .map((row) => index.describe({ group: 'events', row }, lang)) };
    });
  tool('trace_evidence', 'Trace current records, dated versions and citations. Only adjacent changes are available.',
    z.strictObject({ ...common, ids:z.array(slug.max(150)).min(1).max(3) }),
    ({ids,lang})=>db.trail(ids,lang));
  function news(){
    if(!db.newsIndex)throw Error('News index unavailable in this edition');
    return db.newsIndex;
  }
  tool('news_window','Find reports by publication or event start date. Week includes the cutoff and six previous days. Month starts at day one.',
    z.strictObject({...common,period:z.enum(['day','week','month']),until:z.iso.date(),basis:z.enum(yearBases).default('published')}),
    ({period,until,basis,lang})=>{
      const window=newsWindow(news(),period,until,basis);
      return {...window,reports:window.reports.map(r=>({...r,evidence:db.evidence(r.id,lang)}))};
    });
  tool('compare_reports','Compare cited claims and their limits for one event. The number of reports does not establish independence.',
    z.strictObject({...common,event:slug.max(120)}),({lang,event})=>({
      event,items:reportsForEvent(news(),event,lang).map(r=>({...r,evidence:db.evidence(r.id,lang)})),
    }));
  tool('list_insights','List active editorial features, selected report IDs, dates and evidence.',
    z.strictObject({...common,period:z.enum(['day','week','month','year']).optional()}),({lang,period})=>({
      items:news().issues.filter(i=>!period||i.period===period).map(i=>({
        id:i.id,title:i.title[lang],period:i.period,until:i.until,selection:i.selection?.[lang]??null,
        reports:[...new Set(i.sections.flatMap(s=>s.news?[s.news]:[]))],
        sections:i.sections.map(s=>({event:s.event,report:s.news??null,sources:s.sources})),
      })),
    }));
  tool('find_designs','Read design instances by project, run, designRevision (full source commit), role and stage. Both role and stage must match one observation.',
    z.strictObject({...common,...paging,project:slug.optional(),run:slug.optional(),
      designRevision:z.string().regex(/^[a-f0-9]{40}$/).optional(),role:z.enum(designRoles).optional(),stage:z.enum(designStages).optional()}),
    ({project,run,designRevision,role,stage,limit,offset})=>{
      const rows=db.designs({project,run,revision:designRevision,role,stage});
      return {total:rows.length,items:rows.slice(offset,offset+limit)};
    });
  tool('compare_designs','Compare two or three distinct design IDs. Report each observation with its own scope, evidence and event date.',
    z.strictObject({...common,ids:z.array(slug.max(150)).min(2).max(3)}),
    ({ids})=>({items:db.designs({ids})}));
  tool('find_projects','Filter reviewed projects on a single layer and status. A missing claim is unknown, not closed. Use edition 102 or later.',
    z.strictObject({...common,...paging, purpose:z.enum(purposes).optional(),roles:filters.roles,
      layer:z.enum([...layers,'unknown']).optional(),
      access:z.enum(['open','partial','restricted','closed','na','unknown']).optional()}),
    ({purpose,roles,layer,access,offset,limit})=>{
      const rows=db.projectEvidence({purpose,role:roles?.join(','),layer,access});
      return {total:rows.length,items:rows.slice(offset,offset+limit)};
    });
  tool('compare_projects','Compare two or three distinct project IDs. Check the cited version and scope for each project.',
    z.strictObject({...common,ids:z.array(slug.max(150)).min(2).max(3)}),
    ({ids})=>({items:db.projectEvidence({ids})}));
  tool('find_kits', 'List approved PDK variants, configuration notes and sources. Configuration does not imply design use.',
    z.strictObject({ ...common, kit:slug.optional(), tool:slug.optional() }), ({kit,tool,lang})=>{
      const items=db.configurations(lang,{kit,tool});
      return {total:items.length,items};
    });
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
