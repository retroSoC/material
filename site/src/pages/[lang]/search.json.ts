import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { languages, type Language } from '../../../../schemas/archive';
import { insights, shuttles } from '../../lib/catalog';
import { nav, href, displayAlias } from '../../lib/i18n';
import { listing } from '../../lib/records';
import { fold } from '../../lib/browse';
import { program,programChunks } from '../../lib/program-catalog';
import { labels } from '../../lib/program-labels';

export function getStaticPaths() {
  return languages.map((lang) => ({ params: { lang }, props: { lang } }));
}

// A language-specific, on-demand quick lookup. The publication renderer's
// isolated inputs keep the same boundary as the corresponding static pages.
export const GET: APIRoute<{ lang: Language }> = async ({ props: { lang } }) => {
  const bodies = new Map((await getCollection('wiki')).map((doc) => [doc.id, doc.body]));
  const items = (['wiki', 'news', 'timeline'] as const).flatMap((section) =>
    listing(section, lang).map((row) => ({
      url: row.url,
      name: row.title,
      kind: row.section,
      info: 'on' in row.item ? [row.label, [row.date,row.item.end].filter(Boolean).join(' – ')].join(' · ') : row.label,
      terms: fold(row.meta.text + ' ' + (section === 'wiki' ? languages.map(code => bodies.get(row.id + '/' + code) ?? '').join(' ') : '')),
      aliases: 'name' in row.item ? row.item.aliases.flatMap(alias=>[fold(alias),fold(displayAlias(alias, 'ja'))]) : [],
    })),
  );
  const records = shuttles.map(({run,host}) => ({
    url: href(lang,'tapeouts/'+run.id),
    name: run.name,
    kind: nav.tapeouts[lang],
    info: [host?.name,run.process].filter(Boolean).join(' · '),
    terms: fold([run.id,run.name,host?.name,run.process].join(' ')),
    aliases: [fold(run.id)],
  }));
  // Include only active issues from the same reviewed input as the routes.
  const features = insights.map((issue) => ({
    url: href(lang,'insights/'+issue.id),
    name: issue.title[lang],
    kind: ({ zh: '专题与精选', 'zh-tw': '專題與精選', en: 'Insights', ja: '特集・おすすめ' })[lang],
    info: issue.until,
    aliases: [fold(issue.id), ...Object.values(issue.title).map(fold)],
    terms: fold([issue.id, 'Insights 專題與精選 专题与精选 特集', ...Object.values(issue.title), ...Object.values(issue.intro),
      ...issue.sections.flatMap((section) => [section.event, ...Object.values(section.heading), ...Object.values(section.body)])].join(' ')),
  }));
  const sessions = programChunks(lang).flatMap(chunk=>chunk.rows.map(row=>({
    url:href(lang,'details/'+row.id),name:row.title,kind:row.kind,info:row.caption,
    terms:fold(row.id+' '+row.caption+' '+row.title),aliases:[fold(row.id)],
    // Keep longer texts in their edition shard until a query needs them.
    program:{id:row.id,key:chunk.key,event:chunk.event,year:chunk.year,url:chunk.url},
  })));
  const names = [...program.names].map(([id,row])=>({
    url:href(lang,'names/'+id), name:row.name, kind:labels.names[lang],
    info:labels.names[lang], terms:fold(row.name),aliases:[],
  }));
  return Response.json([...items,...records,...features,...sessions,...names]);
};
