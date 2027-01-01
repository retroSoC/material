import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { z } from 'zod';
import { detailKinds } from '../../schemas/archive';
import { digest, slug } from '../editorial/batch';

export const years = [2019, 2022, 2023, 2024, 2025, 2026] as const;
const text = z.string().trim().min(1);
const interval = z.string().regex(/^(?:[01]?\d|2[0-3]):[0-5]\d(?:-(?:[01]?\d|2[0-3]):[0-5]\d)?$/);
const slot = z.strictObject({
  on: z.iso.date(), time: interval.optional(), section: text.optional(),
  kind: z.enum([...detailKinds, 'logistics']), title: text, credit: text.optional(),
  moderator: text.optional(), link: z.url({protocol:/^https?$/}).optional(),
  absent: z.literal(true).optional(),
});
export const sessions = z.array(z.strictObject({
  parent: slug, url: z.url({protocol:/^https$/}), consulted:z.iso.date(), locator:text,
  items: z.array(slot.omit({on:true}).extend({id:slug,time:interval})).min(1),
}));
const program = z.strictObject({
  year: z.int(), revision: z.string().regex(/^\d+$/), consulted: z.iso.date(),
  status: z.enum(['tentative','listed','final']), url: z.url({hostname:/^wiki\.f-si\.org$/, protocol:/^https$/}),
  items: z.array(slot.extend({id:slug})).min(1),
});
export const programs = z.array(program).superRefine((rows, ctx) => {
  const ids = new Set<string>();
  if (rows.map(r=>r.year).join() !== years.join()) ctx.addIssue({code:'custom',message:'Unexpected FSiC editions'});
  for (const row of rows) {
    if (!row.url.endsWith('FSiC' + row.year)) ctx.addIssue({code:'custom',message:'Wrong edition source'});
    for (const item of row.items) {
      if (!item.on.startsWith(row.year + '-') || !item.id.startsWith('fsic-' + row.year + '-') || ids.has(item.id))
        ctx.addIssue({code:'custom',message:'Invalid or duplicate program entry ' + item.id});
      ids.add(item.id);
    }
  }
});
export type Program = z.infer<typeof program>;
type Item = z.infer<typeof slot>;
type Node = DefaultTreeAdapterMap['node'];
type Line = [string, string, [string,string][]];
function walk(node: Node): Node[] {
  return 'childNodes' in node ? node.childNodes.flatMap(child => [child, ...walk(child)]) : [];
}
function label(node: Node) {
  return [node,...walk(node)].map(n => n.nodeName === '#text' && 'value' in n ? n.value : '')
    .join('').replace(/\s+/g,' ').trim();
}

// Only extract agenda metadata. Never save the source HTML, abstracts or attachments.
export function extract(html: string, year: number) {
  const root = walk(parse(html)).find(n => 'attrs' in n && n.attrs.some(a =>
    a.name === 'class' && a.value.split(' ').includes('mw-parser-output')));
  const revision = html.match(/"wgRevisionId":(\d+)/)?.[1];
  if (!root || !revision) throw Error('Unrecognized program page');
  const lines: Line[] = [];
  for (const n of walk(root)) {
    if (!('tagName' in n) || !/^(h[2-5]|li|p|tr|dd|dt)$/.test(n.tagName)) continue;
    const links: Line[2] = [];
    for (const el of walk(n)) {
      if (!('tagName' in el) || el.tagName !== 'a') continue;
      const href = el.attrs.find(a => a.name === 'href')?.value;
      if (href) links.push([label(el),href]);
    }
    lines.push([n.tagName,label(n),links]);
  }
  return {revision, ...parseAgenda(lines,year)};
}

const logistics = /^(?:registration|early bird|lunch|coffee|afternoon break|drinks|dinner|end of the day|gathering at|shuttle to|city tour|cleanroom and labs tour|walk to meeting|guided city tour|daily announcements)\b/i;
function classify(section: string, body: string): Item['kind'] {
  if (logistics.test(body)) return 'logistics';
  if (/\bPanel:/.test(body)) return 'panel';
  if (/lightning talk/i.test(body)) return 'lightning';
  if (/^keynote/i.test(section)) return 'keynote';
  if (/^conclusions/i.test(body)) return 'closing';
  if (/^(?:final |open |technical )?discussions?/i.test(body)) return 'discussion';
  if (/welcome/i.test(body)) return 'opening';
  if (/^tutorial/i.test(section) || /hands-on|\(tutorial\)/i.test(body)) return 'tutorial';
  return 'talk';
}

export function parseAgenda(lines: Line[], year: number) {
  const first = lines.findIndex(([t,s]) => t==='h2' && /\bprogram\b/i.test(s));
  const last = lines.findIndex(([t,s],i) => i>first && t==='h2' && /^Practical information/.test(s));
  if (first<0 || last<0) throw Error('Missing agenda boundaries');
  const status: Program['status'] = /^Tentative/.test(lines[first][1]) ? 'tentative'
    : /^Final/.test(lines[first][1]) ? 'final' : 'listed';
  const items: Item[] = [];
  let on = '', section = '';
  for (const [tag,s,links] of lines.slice(first+1,last)) {
    if (tag==='h3') {
      if (year===2024 && s.startsWith('Before FSiC:')) {
        items.push({on:'2024-06-18',kind:'workshop',title:s.slice(13).trim()});
        continue;
      }
      const day = s.match(/^(March|June|July) (\d+),/);
      if (!day) throw Error('Unknown program day ' + s);
      const month = day[1]==='March'?'03':day[1]==='June'?'06':'07';
      on = year + '-' + month + '-' + day[2].padStart(2,'0');
      section = '';
      continue;
    }
    if (tag==='h4') { section=s; continue; }
    const clock = s.match(/^(\d{1,2}:\d\d(?:-\d{1,2}:\d\d)?)(?: \(not present\))?[:,]?\s+/);
    if (tag==='p' && !clock) continue;
    if (!clock || !on) throw Error('Unrecognized agenda item ' + s);
    const time = clock[1];
    const body = s.slice(clock[0].length);
    const kind = classify(section,body);
    if (kind==='logistics') {
      items.push({on,time,kind,title:body.split(/[.(]/)[0].trim()});
      continue;
    }
    if (tag==='p' && section==='Sustainability session') {
      items.push({on,time,section,kind:'workshop',title:section,credit:'Sorbonne Université'});
      continue;
    }
    const link = year===2019 ? links.find(([name]) => name.length>0 && body.includes(', '+name))
      ?? links.at(-1) : links.find(([name])=>name.startsWith('Panel:')) ?? links.at(-1);
    let title = link?.[0] ?? body;
    if (year===2026 && section==='Opening') title = body.split(', ').at(-1)!;
    if (body.includes('NGI Assure and NGI0 Entrust')) title = 'NGI Assure and NGI0 Entrust grant programmes';
    const at = body.lastIndexOf(title);
    if (at<0) throw Error('Missing title ' + title);
    let credit = body.slice(0,at).replace(/,\s*$/,'').trim();
    if (credit==='Welcome from the (LIP6)') credit='LIP6';
    if (year===2019) credit += body.slice(at+title.length).replace(/,\s*\(Tutorial\)$/i,'');
    const moderator = body.split('Moderator: ')[1];
    const href = link && title===link[0] && !link[1].includes('redlink=1') ? new URL(link[1],'https://wiki.f-si.org').href : undefined;
    items.push(slot.parse({on,time,kind,title,...(section?{section}:{}),...(credit?{credit}:{}),
      ...(moderator?{moderator}:{}),...(href?{link:href}:{}),...(/not present/.test(clock[0])?{absent:true}:{})}));
  }
  if (!items.length) throw Error('Empty agenda');
  return {status,items};
}

// A title, time or URL is not an identity. Only identical items are auto-matched.
// Revisions and removals require editorial reconciliation before IDs can be reused.
export function reconcile(previous: Program, incoming: Item[]) {
  const pending = new Map<string,string[]>();
  for (const {id,...item} of previous.items) {
    const key = digest(item);
    pending.set(key,[...pending.get(key)??[],id]);
  }
  const unchanged: string[] = [], review: Item[] = [];
  for (const item of incoming) {
    const id = pending.get(digest(item))?.shift();
    if (id) unchanged.push(id);
    else review.push(item);
  }
  return {unchanged, review, unmatched:[...pending.values()].flat()};
}
